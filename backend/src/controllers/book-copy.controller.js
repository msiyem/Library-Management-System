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
      const [history] = await connection.query("SELECT id FROM borrow_transactions WHERE book_copy_id = ? LIMIT 1", [copy.id]);
      if (history.length) throw ApiError.conflict("Accession numbers cannot be changed after a copy has appeared in loan history.");
      await assertAccessionNotReserved(connection, body.accessionNumber, copy.id, copy.book_id);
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
    await syncBookInventory(connection, copy.book_id);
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

module.exports = { listBookCopies, searchBookCopies, addBookCopies, updateBookCopy, archiveOrDeleteBookCopy };
