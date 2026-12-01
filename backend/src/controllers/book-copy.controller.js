const pool = require("../config/db");
const ApiError = require("../utils/ApiError");
const { sendResponse } = require("../utils/ApiResponse");
const { getPagination, buildMeta } = require("../utils/pagination");
const { assertAccessionNotReserved, insertBookCopies, syncBookInventory } = require("../utils/book-copy-inventory");

const COPY_SELECT = `
  bc.id, bc.book_id AS bookId, bc.accession_number AS accessionNumber, bc.status,
  bc.shelf_number AS shelfNumber, bc.acquisition_date AS acquisitionDate, bc.remarks,
  bc.created_at AS createdAt, bc.updated_at AS updatedAt,
  u.id AS currentBorrowerId, u.name AS currentBorrowerName,
  bt.due_date AS dueDate, bt.id AS activeTransactionId
`;
const COPY_JOINS = `
  FROM book_copies bc
  LEFT JOIN borrow_transactions bt ON bt.book_copy_id = bc.id AND bt.status = 'borrowed'
  LEFT JOIN users u ON u.id = bt.student_id
`;

async function listBookCopies(req, res, next) {
  try {
    const bookId = Number(req.params.id);
    const [books] = await pool.query("SELECT id FROM books WHERE id = ?", [bookId]);
    if (!books.length) throw ApiError.notFound("Book not found.");
    const { page, limit, offset } = getPagination(req.query, 100);
    const values = [bookId];
    let where = "WHERE bc.book_id = ?";
    if (req.user.role === "student") where += " AND bc.accession_number IS NOT NULL AND TRIM(bc.accession_number) <> ''";
    if (req.query.status) { where += " AND bc.status = ?"; values.push(req.query.status); }
    const [[count]] = await pool.query(`SELECT COUNT(*) AS total ${COPY_JOINS} ${where}`, values);
    const [copies] = await pool.query(
      `SELECT ${COPY_SELECT} ${COPY_JOINS} ${where} ORDER BY bc.accession_number ASC LIMIT ? OFFSET ?`,
      [...values, limit, offset],
    );
    if (req.user.role === "student") {
      for (const copy of copies) {
        delete copy.bookId;
        delete copy.currentBorrowerId;
        delete copy.currentBorrowerName;
        delete copy.activeTransactionId;
        delete copy.dueDate;
        delete copy.remarks;
      }
    }
    sendResponse(res, 200, { copies, meta: buildMeta(page, limit, count.total) }, "Physical copies fetched successfully.");
  } catch (error) { next(error); }
}

async function searchBookCopies(req, res, next) {
  try {
    const { page, limit, offset } = getPagination(req.query, 15);
    const term = `%${req.query.q}%`;
    const where = "WHERE bc.accession_number LIKE ? OR b.title LIKE ?";
    const values = [term, term];
    const joins = `FROM book_copies bc JOIN books b ON b.id = bc.book_id
      LEFT JOIN authors a ON a.id = b.author_id
      LEFT JOIN borrow_transactions bt ON bt.book_copy_id = bc.id AND bt.status = 'borrowed'
      LEFT JOIN users u ON u.id = bt.student_id`;
    const [[count]] = await pool.query(`SELECT COUNT(*) AS total ${joins} ${where}`, values);
    const [copies] = await pool.query(
      `SELECT bc.id, bc.book_id AS bookId, b.title AS bookTitle, b.isbn, a.name AS authorName,
              bc.accession_number AS accessionNumber, bc.status, bc.shelf_number AS shelfNumber,
              u.id AS currentBorrowerId, u.name AS currentBorrowerName, bt.due_date AS dueDate
       ${joins} ${where} ORDER BY bc.accession_number ASC LIMIT ? OFFSET ?`,
      [...values, limit, offset],
    );
    sendResponse(res, 200, { copies, meta: buildMeta(page, limit, count.total) }, "Physical copies searched successfully.");
  } catch (error) { next(error); }
}

async function addBookCopies(req, res, next) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [books] = await connection.query("SELECT id, is_active, legacy_untracked_copies, legacy_untracked_available_copies FROM books WHERE id = ? FOR UPDATE", [req.params.id]);
    if (!books.length) throw ApiError.notFound("Book not found.");
    if (!books[0].is_active) throw ApiError.conflict("Copies cannot be added to an archived book.");
    if (req.body.register_legacy) {
      if (req.body.copies.length > books[0].legacy_untracked_available_copies) throw ApiError.conflict("You can register only the number of legacy copies currently marked available.");
      await connection.query(`UPDATE books SET legacy_untracked_copies = legacy_untracked_copies - ?, legacy_untracked_available_copies = legacy_untracked_available_copies - ? WHERE id = ?`, [req.body.copies.length, req.body.copies.length, books[0].id]);
    }
    await insertBookCopies(connection, books[0].id, req.body.copies);
    await syncBookInventory(connection, books[0].id);
    await connection.commit();
    const [copies] = await pool.query(`SELECT ${COPY_SELECT} ${COPY_JOINS} WHERE bc.book_id = ? ORDER BY bc.id DESC LIMIT ?`, [books[0].id, req.body.copies.length]);
    sendResponse(res, 201, { copies }, "Physical copies added successfully.");
  } catch (error) {
    try { await connection.rollback(); } catch (_) { /* transaction may not have started */ }
    next(error);
  } finally { connection.release(); }
}

async function updateBookCopy(req, res, next) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [copyRefs] = await connection.query("SELECT book_id FROM book_copies WHERE id = ?", [req.params.copyId]);
    if (!copyRefs.length) throw ApiError.notFound("Physical copy not found.");
    await connection.query("SELECT id FROM books WHERE id = ? FOR UPDATE", [copyRefs[0].book_id]);
    const [rows] = await connection.query("SELECT * FROM book_copies WHERE id = ? FOR UPDATE", [req.params.copyId]);
    const copy = rows[0];
    if (!copy) throw ApiError.notFound("Physical copy not found.");
    const [activeLoans] = await connection.query("SELECT id FROM borrow_transactions WHERE book_copy_id = ? AND status = 'borrowed' LIMIT 1", [copy.id]);
    const body = req.body;
    if (activeLoans.length && body.status !== undefined && body.status !== "borrowed") {
      throw ApiError.conflict("A borrowed copy's status is controlled by its active transaction.");
    }
    if (body.accessionNumber && body.accessionNumber !== copy.accession_number) {
      await assertAccessionNotReserved(connection, body.accessionNumber, copy.id, copy.book_id);
    }
    if (body.accessionNumber === copy.accession_number && Object.keys(body).length === 1) {
      await connection.commit();
      const [unchanged] = await pool.query(`SELECT ${COPY_SELECT} ${COPY_JOINS} WHERE bc.id = ?`, [copy.id]);
      return sendResponse(res, 200, unchanged[0], "Accession number is unchanged.");
    }
    const fields = [];
    const values = [];
    const fieldMap = {
      accessionNumber: ["accession_number", body.accessionNumber || null],
      status: ["status", body.status],
      shelfNumber: ["shelf_number", body.shelfNumber],
      acquisitionDate: ["acquisition_date", body.acquisitionDate || null],
      remarks: ["remarks", body.remarks],
    };
    for (const [key, [column, value]] of Object.entries(fieldMap)) {
      if (body[key] !== undefined) { fields.push(`\`${column}\` = ?`); values.push(value); }
    }
    if (fields.length) {
      values.push(copy.id);
      await connection.query(`UPDATE book_copies SET ${fields.join(", ")} WHERE id = ?`, values);
    }
    if (body.status !== undefined) await syncBookInventory(connection, copy.book_id);
    await connection.commit();
    const [updated] = await pool.query(`SELECT ${COPY_SELECT} ${COPY_JOINS} WHERE bc.id = ?`, [copy.id]);
    sendResponse(res, 200, updated[0], "Physical copy updated successfully.");
  } catch (error) {
    try { await connection.rollback(); } catch (_) { /* transaction may not have started */ }
    next(error);
  } finally { connection.release(); }
}

async function archiveOrDeleteBookCopy(req, res, next) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [copyRefs] = await connection.query("SELECT book_id FROM book_copies WHERE id = ?", [req.params.copyId]);
    if (!copyRefs.length) throw ApiError.notFound("Physical copy not found.");
    await connection.query("SELECT id FROM books WHERE id = ? FOR UPDATE", [copyRefs[0].book_id]);
    const [rows] = await connection.query("SELECT id, book_id, status FROM book_copies WHERE id = ? FOR UPDATE", [req.params.copyId]);
    const copy = rows[0];
    if (!copy) throw ApiError.notFound("Physical copy not found.");
    const [active] = await connection.query("SELECT id FROM borrow_transactions WHERE book_copy_id = ? AND status = 'borrowed' LIMIT 1", [copy.id]);
    if (active.length) throw ApiError.conflict("An actively borrowed copy cannot be archived or deleted.");
    const [history] = await connection.query("SELECT id FROM borrow_transactions WHERE book_copy_id = ? LIMIT 1", [copy.id]);
    if (history.length) {
      await connection.query("UPDATE book_copies SET status = 'archived' WHERE id = ?", [copy.id]);
      await syncBookInventory(connection, copy.book_id);
      await connection.commit();
      return sendResponse(res, 200, null, "Copy archived to preserve its loan history.");
    }
    await connection.query("DELETE FROM book_copies WHERE id = ?", [copy.id]);
    await syncBookInventory(connection, copy.book_id);
    await connection.commit();
    sendResponse(res, 200, null, "Physical copy deleted successfully.");
  } catch (error) {
    try { await connection.rollback(); } catch (_) { /* transaction may not have started */ }
    next(error);
  } finally { connection.release(); }
}

async function assignAccessionNumbersToUnassignedCopies(req, res, next) {
  const connection = await pool.getConnection();
  try {
    const parse = (value, label) => {
      const match = String(value).trim().match(/^(.*?)(\d+)$/);
      if (!match) throw ApiError.badRequest(`${label} must end in digits, for example ACC-0200.`);
      return { prefix: match[1], digits: match[2], number: Number(match[2]) };
    };
    const start = parse(req.body.startAccession, "Starting accession number");
    const end = parse(req.body.endAccession, "Ending accession number");
    if (start.prefix !== end.prefix || start.digits.length !== end.digits.length) throw ApiError.badRequest("Starting and ending accession numbers must use the same prefix and numeric padding.");
    if (end.number < start.number) throw ApiError.badRequest("Ending accession number must be equal to or greater than the starting number.");
    // The requested convention is start through end+1: ACC-0010..ACC-0014 assigns six numbers.
    const sequenceCount = end.number - start.number + 2;
    if (sequenceCount > 10000 || end.number + 1 > Number.MAX_SAFE_INTEGER) throw ApiError.badRequest("Accession number range is too large.");
    const sequence = Array.from({ length: sequenceCount }, (_, index) => `${start.prefix}${String(start.number + index).padStart(start.digits.length, "0")}`);
    if (sequence.some((value) => value.length > 30)) throw ApiError.badRequest("Generated accession number exceeds 30 characters.");
    await connection.beginTransaction();
    const [bookRows] = await connection.query("SELECT id FROM books WHERE id = ? FOR UPDATE", [req.params.id]);
    if (!bookRows.length) throw ApiError.notFound("Book not found.");
    const [copies] = await connection.query("SELECT id FROM book_copies WHERE book_id = ? AND (accession_number IS NULL OR TRIM(accession_number) = '') ORDER BY id FOR UPDATE", [req.params.id]);
    if (!copies.length) throw ApiError.conflict("This book has no unassigned copies.");
    const assignCount = Math.min(copies.length, sequence.length);
    const assigned = [];
    for (let index = 0; index < assignCount; index += 1) {
      await assertAccessionNotReserved(connection, sequence[index], null, Number(req.params.id));
      assigned.push({ id: copies[index].id, accessionNumber: sequence[index] });
    }
    for (const item of assigned) await connection.query("UPDATE book_copies SET accession_number = ? WHERE id = ? AND (accession_number IS NULL OR TRIM(accession_number) = '')", [item.accessionNumber, item.id]);
    await connection.commit();
    sendResponse(res, 200, { assigned, unassignedCount: copies.length, generatedCount: sequence.length }, `Assigned ${assigned.length} accession numbers; ${copies.length - assigned.length} copies remain unassigned.`);
  } catch (error) {
    try { await connection.rollback(); } catch (_) { /* transaction may not have started */ }
    next(error);
  } finally { connection.release(); }
}

module.exports = { listBookCopies, searchBookCopies, addBookCopies, updateBookCopy, archiveOrDeleteBookCopy, assignAccessionNumbersToUnassignedCopies };
