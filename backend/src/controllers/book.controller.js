const pool = require("../config/db");
const fs = require("fs");
const path = require("path");
const ApiError = require("../utils/ApiError");
const { sendResponse } = require("../utils/ApiResponse");
const { getPagination, buildMeta } = require("../utils/pagination");
const { coverImagePath } = require("../middlewares/upload.middleware");
const XLSX = require("xlsx");
const { createHash } = require("crypto");
const { insertBookCopies, syncBookInventory } = require("../utils/book-copy-inventory");

const BOOK_SELECT = `
  b.id, b.isbn, b.title, b.edition, b.language,
  b.volume, b.publication_place AS publicationPlace, b.publication_year AS publicationYear,
  b.binding, b.pages, b.price, b.bill_details AS billDetails, b.source,
  b.call_number AS callNumber, b.acc_no AS accNo, b.remark,
  b.shelf_number AS shelfNumber,
  (b.total_copies + b.legacy_untracked_copies) AS totalCopies,
  (b.available_copies + b.legacy_untracked_available_copies) AS availableCopies,
  b.legacy_untracked_copies AS legacyUntrackedCopies,
  b.legacy_untracked_available_copies AS legacyUntrackedAvailableCopies,
  COALESCE((SELECT SUM(bc.status = 'borrowed') FROM book_copies bc WHERE bc.book_id = b.id), 0) AS borrowedCopies,
  b.is_active AS isActive,
  b.description,
  b.cover_image AS coverImage,
  b.created_at AS createdAt,
  b.updated_at AS updatedAt,
  a.id AS authorId, a.name AS authorName,
  p.id AS publisherId, p.name AS publisherName,
  c.id AS categoryId, c.name AS categoryName
`;

const BOOK_JOINS = `
  FROM books b
  LEFT JOIN authors a ON a.id = b.author_id
  LEFT JOIN publishers p ON p.id = b.publisher_id
  LEFT JOIN categories c ON c.id = b.category_id
`;

function bookIdentityLockName(title, authorName, edition, isbn) {
  const identity = [title, authorName, edition || "", isbn || ""]
    .map((value) => String(value).trim().toLowerCase());
  // The prefix is 12 characters; 52 hex characters keeps MySQL's lock name at 64.
  return `book-import:${createHash("sha256").update(JSON.stringify(identity)).digest("hex").slice(0, 52)}`;
}

async function findBookByIdentity(connection, { title, authorName, edition, isbn }) {
  const [matches] = await connection.query(
    `SELECT b.id FROM books b
     LEFT JOIN authors a ON a.id = b.author_id
     WHERE LOWER(TRIM(b.title)) = LOWER(TRIM(?))
       AND (LOWER(TRIM(COALESCE(a.name, ''))) = LOWER(TRIM(?))
         OR (b.author_id IS NULL AND ? <> ''))
       AND LOWER(TRIM(COALESCE(b.edition, ''))) = LOWER(TRIM(?))
       AND LOWER(TRIM(COALESCE(b.isbn, ''))) = LOWER(TRIM(?))
     ORDER BY b.id ASC LIMIT 1 FOR UPDATE`,
    [title, authorName, authorName, edition || "", isbn || ""],
  );
  return matches[0] || null;
}

async function createBook(req, res, next) {
  let connection;
  let identityLockName;
  let identityLockAcquired = false;
  try {
    const {
      isbn,
      title,
      author_id,
      author_name,
      publisher_id,
      category_id,
      edition,
      language,
      shelf_number,
      copies,
      description,
      volume, publication_place, publication_year, binding, pages, price,
      bill_details, source, call_number, remark,
    } = req.body;

    const coverImage = req.file ? coverImagePath(req.file.filename) : null;

    connection = await pool.getConnection();
    await connection.beginTransaction();
    const resolvedAuthorId = await resolveRelation(connection, "authors", author_id, author_name);
    const [authorRows] = resolvedAuthorId
      ? await connection.query("SELECT name FROM authors WHERE id = ?", [resolvedAuthorId])
      : [[]];
    const authorName = authorRows[0]?.name || "";
    identityLockName = bookIdentityLockName(title, authorName, edition, isbn);
    const [lockRows] = await connection.query("SELECT GET_LOCK(?, 10) AS acquired", [identityLockName]);
    if (lockRows[0]?.acquired !== 1) throw new Error("Could not safely lock this book identity. Please retry.");
    identityLockAcquired = true;

    const existingBook = await findBookByIdentity(connection, { title, authorName, edition, isbn });
    if (existingBook) {
      await connection.query("UPDATE books SET author_id = COALESCE(author_id, ?) WHERE id = ?", [resolvedAuthorId, existingBook.id]);
      await insertBookCopies(connection, existingBook.id, copies);
      await syncBookInventory(connection, existingBook.id);
      const [rows] = await connection.query(`SELECT ${BOOK_SELECT} ${BOOK_JOINS} WHERE b.id = ?`, [existingBook.id]);
      await connection.commit();
      if (req.file?.path) fs.unlink(req.file.path, () => {});
      return sendResponse(res, 200, rows[0], "Matching book found. Copies were added to the existing record.");
    }

    const [result] = await connection.query(
      `INSERT INTO books
        (isbn, title, author_id, publisher_id, category_id, edition, volume, language,
         publication_place, publication_year, binding, pages, price, bill_details, source,
         call_number, acc_no, remark, shelf_number, total_copies, available_copies, description, cover_image)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        isbn || null,
        title,
        resolvedAuthorId,
        publisher_id || null,
        category_id || null,
        edition || null,
        volume || null,
        language || "English",
        publication_place || null,
        publication_year || null,
        binding || null,
        pages || null,
        price || null,
        bill_details || null,
        source || null,
        call_number || null,
        null,
        remark || null,
        shelf_number || null,
        0,
        0,
        description || null,
        coverImage,
      ],
    );

    await insertBookCopies(connection, result.insertId, copies);
    await syncBookInventory(connection, result.insertId);

    const [rows] = await connection.query(`SELECT ${BOOK_SELECT} ${BOOK_JOINS} WHERE b.id = ?`, [result.insertId]);
    await connection.commit();
    sendResponse(res, 201, rows[0], "Book created successfully");
  } catch (error) {
    if (connection) {
      try { await connection.rollback(); } catch {}
    }
    next(error);
  } finally {
    if (connection) {
      if (identityLockAcquired) {
        try { await connection.query("SELECT RELEASE_LOCK(?)", [identityLockName]); } catch {}
      }
      connection.release();
    }
  }
}

async function updateBook(req, res, next) {
  const connection = await pool.getConnection();
  try {
    const { id } = req.params;
    await connection.beginTransaction();
    const [existingRows] = await connection.query(`SELECT * FROM books WHERE id = ? FOR UPDATE`, [id]);
    const existing = existingRows[0];
    if (!existing) throw ApiError.notFound("Book not found.");

    const fields = [];
    const values = [];
    const fieldMap = {
      isbn: "isbn",
      title: "title",
      author_id: "author_id",
      publisher_id: "publisher_id",
      category_id: "category_id",
      edition: "edition",
      language: "language",
      shelf_number: "shelf_number",
      description: "description",
      volume: "volume",
      publication_place: "publication_place",
      publication_year: "publication_year",
      binding: "binding",
      pages: "pages",
      price: "price",
      bill_details: "bill_details",
      source: "source",
      call_number: "call_number",
      remark: "remark",
    };

    for (const [bodyKey, column] of Object.entries(fieldMap)) {
      if (req.body[bodyKey] !== undefined) {
        fields.push(`${column} = ?`);
        values.push(req.body[bodyKey] || null);
      }
    }

    if (req.file) {
      // Remove the old cover file from disk if one existed, to avoid orphaned files piling up.
      if (existing.cover_image) {
        const oldPath = path.join(__dirname, "..", "..", existing.cover_image);
        fs.unlink(oldPath, () => {});
      }
      fields.push("cover_image = ?");
      values.push(coverImagePath(req.file.filename));
    }

    if (fields.length > 0) {
      values.push(id);
      await connection.query(`UPDATE books SET ${fields.join(", ")} WHERE id = ?`, values);
    }

    await connection.commit();
    const [rows] = await pool.query(`SELECT ${BOOK_SELECT} ${BOOK_JOINS} WHERE b.id = ?`, [id]);
    sendResponse(res, 200, rows[0], "Book updated successfully");
  } catch (error) {
    try { await connection.rollback(); } catch (_) { /* transaction may not have started */ }
    next(error);
  } finally {
    connection.release();
  }
}

async function deleteBook(req, res, next) {
  const connection = await pool.getConnection();
  try {
    const { id } = req.params;
    await connection.beginTransaction();
    const [bookRows] = await connection.query(`SELECT id, is_active, cover_image FROM books WHERE id = ? FOR UPDATE`, [id]);
    if (!bookRows.length) throw ApiError.notFound("Book not found.");
    const [activeBorrows] = await connection.query(
      `SELECT COUNT(*) AS count FROM borrow_transactions WHERE book_id = ? AND status = 'borrowed'`,
      [id],
    );
    if (activeBorrows[0].count > 0) {
      throw ApiError.conflict("This book has copies currently borrowed and cannot be deleted.");
    }
    const [[history]] = await connection.query(
      `SELECT (SELECT COUNT(*) FROM borrow_transactions WHERE book_id = ?) +
              (SELECT COUNT(*) FROM borrow_requests WHERE book_id = ?) +
              (SELECT COUNT(*) FROM book_copies WHERE book_id = ?) AS count`, [id, id, id],
    );
    if (history.count > 0) {
      await connection.query("UPDATE book_copies SET status = 'archived' WHERE book_id = ? AND status <> 'borrowed'", [id]);
      await syncBookInventory(connection, id);
      await connection.query(`UPDATE books SET is_active = 0 WHERE id = ?`, [id]);
      await connection.commit();
      return sendResponse(res, 200, null, "Book archived because it has borrowing history or requests.");
    }
    await connection.query(`DELETE FROM books WHERE id = ?`, [id]);
    await connection.commit();

    if (bookRows[0].cover_image) {
      const oldPath = path.join(__dirname, "..", "..", bookRows[0].cover_image);
      fs.unlink(oldPath, () => {});
    }

    sendResponse(res, 200, null, "Book deleted successfully");
  } catch (error) {
    try { await connection.rollback(); } catch (_) { /* transaction may not have started */ }
    next(error);
  } finally {
    connection.release();
  }
}

async function listBooks(req, res, next) {
  try {
    const { q, isbn, author, publisher, category, availability } = req.query;
    const { page, limit, offset } = getPagination(req.query, 12);

    const canViewArchived = req.user.role === "librarian" && req.query.include_archived === "true";
    const conditions = canViewArchived ? [] : ["b.is_active = 1"];
    const values = [];

    if (q) {
      conditions.push("(b.title LIKE ? OR b.isbn LIKE ? OR b.acc_no LIKE ? OR a.name LIKE ? OR EXISTS (SELECT 1 FROM book_copies bc WHERE bc.book_id = b.id AND bc.accession_number LIKE ?))");
      values.push(`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`);
    }
    if (isbn) {
      conditions.push("b.isbn LIKE ?");
      values.push(`%${isbn}%`);
    }
    if (author) {
      conditions.push("a.name LIKE ?");
      values.push(`%${author}%`);
    }
    if (publisher) {
      conditions.push("p.name LIKE ?");
      values.push(`%${publisher}%`);
    }
    if (category) {
      conditions.push("b.category_id = ?");
      values.push(category);
    }
    if (availability === "available") {
      conditions.push(req.user.role === "student"
        ? "(EXISTS (SELECT 1 FROM book_copies bc WHERE bc.book_id = b.id AND bc.status = 'available') OR b.legacy_untracked_available_copies > 0)"
        : "EXISTS (SELECT 1 FROM book_copies bc WHERE bc.book_id = b.id AND bc.status = 'available')");
    } else if (availability === "borrowed") {
      conditions.push("EXISTS (SELECT 1 FROM book_copies bc WHERE bc.book_id = b.id AND bc.status = 'borrowed') AND NOT EXISTS (SELECT 1 FROM book_copies bc WHERE bc.book_id = b.id AND bc.status = 'available')");
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const [countRows] = await pool.query(
      `SELECT COUNT(*) AS total ${BOOK_JOINS} ${whereClause}`,
      values,
    );
    const total = countRows[0].total;

    const [rows] = await pool.query(
      `SELECT ${BOOK_SELECT} ${BOOK_JOINS} ${whereClause} ORDER BY b.created_at DESC LIMIT ? OFFSET ?`,
      [...values, limit, offset],
    );

    sendResponse(res, 200, { books: rows, meta: buildMeta(page, limit, total) }, "Books fetched successfully");
  } catch (error) {
    next(error);
  }
}

async function getBook(req, res, next) {
  try {
    const { id } = req.params;
    const [rows] = await pool.query(`SELECT ${BOOK_SELECT} ${BOOK_JOINS} WHERE b.id = ? AND (? = 'librarian' OR b.is_active = 1)`, [id, req.user.role]);
    if (rows.length === 0) throw ApiError.notFound("Book not found.");
    sendResponse(res, 200, rows[0], "Book fetched successfully");
  } catch (error) {
    next(error);
  }
}

const IMPORT_FIELDS = {
  isbn: ["isbn"], title: ["title"], author_id: ["author_id", "authorid"], author: ["author", "author_name", "authorname", "author_editor"],
  publisher_id: ["publisher_id", "publisherid"], publisher: ["publisher", "publisher_name", "publishername"],
  category_id: ["category_id", "categoryid"], category: ["category", "category_name", "categoryname"],
  edition: ["edition"], volume: ["volume", "vol"], language: ["language"], publication_place: ["publication_place", "publicationplace"],
  publication_year: ["publication_year", "publicationyear", "pub_year"], binding: ["binding", "biending"], pages: ["pages"], price: ["price"],
  bill_details: ["bill_details", "billdetails"], source: ["source"], call_number: ["call_number", "callnumber"],
  acc_no: ["acc_no", "accno", "accession_no", "accession_number", "accessionnumber"], total_copies: ["total_copies", "totalcopies"],
  shelf_number: ["shelf_number", "shelf", "rack"], acquisition_date: ["acquisition_date", "acquisitiondate"],
  remark: ["remark"], description: ["description"],
};
const normalizeHeader = (value) => String(value ?? "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");

async function resolveRelation(connection, table, idValue, nameValue) {
  if (idValue && /^\d+$/.test(String(idValue))) return Number(idValue);
  const name = String(nameValue || idValue || "").trim();
  if (!name) return null;
  const [found] = await connection.query(`SELECT id FROM ${table} WHERE name = ? LIMIT 1`, [name]);
  if (found.length) return found[0].id;
  const [created] = await connection.query(`INSERT INTO ${table} (name) VALUES (?)`, [name]);
  return created.insertId;
}

async function importBooks(req, res, next) {
  try {
    if (!req.file) throw ApiError.badRequest("Choose a CSV or Excel file to import.");
    const ext = path.extname(req.file.originalname).toLowerCase();
    if (![".csv", ".xlsx", ".xls"].includes(ext)) throw ApiError.badRequest("Only CSV, XLSX, or XLS files are supported.");
    const workbook = XLSX.read(req.file.buffer, { type: "buffer", raw: false });
    const rows = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]], { defval: "", raw: false });
    if (!rows.length) throw ApiError.badRequest("The selected file has no book rows.");
    let imported = 0;
    let created = 0;
    let merged = 0;
    const errors = [];
    for (let i = 0; i < rows.length; i++) {
      const sourceRow = rows[i];
      const normalized = Object.fromEntries(Object.entries(sourceRow).map(([key, value]) => [normalizeHeader(key), String(value ?? "").trim()]));
      const row = {};
      for (const [field, aliases] of Object.entries(IMPORT_FIELDS)) {
        const key = Object.keys(normalized).find((candidate) => aliases.includes(candidate));
        if (key) row[field] = normalized[key];
      }
      if (!row.title) { errors.push({ row: i + 2, message: "Title is required." }); continue; }
      if (!row.acc_no || !/^[A-Za-z0-9._/-]{1,30}$/.test(row.acc_no)) { errors.push({ row: i + 2, message: "Each spreadsheet row must include one valid accession number (one row per physical copy)." }); continue; }
      const connection = await pool.getConnection();
      let identityLockAcquired = false;
      let identityLockName = null;
      try {
        await connection.beginTransaction();
        const authorId = await resolveRelation(connection, "authors", row.author_id, row.author);
        const [authorRows] = authorId
          ? await connection.query("SELECT name FROM authors WHERE id = ?", [authorId])
          : [[]];
        const authorName = authorRows[0]?.name || "";
        const publisherId = await resolveRelation(connection, "publishers", row.publisher_id, row.publisher);
        const categoryId = await resolveRelation(connection, "categories", row.category_id, row.category);
        const copies = Number(row.total_copies || 1);
        if (copies !== 1) throw new Error("Use one spreadsheet row per physical copy; total_copies must be 1 or omitted.");
        const yearText = String(row.publication_year || "").trim();
        const yearMatch = yearText.match(/\b(\d{4})\b/);
        const year = yearMatch ? Number(yearMatch[1]) : null;
        const priceValue = String(row.price || "").replace(/,/g, "").trim();
        const price = priceValue && /^\d+(\.\d{1,2})?$/.test(priceValue) ? Number(priceValue) : null;
        if (year !== null && (!Number.isInteger(year) || year < 0 || year > 9999)) throw new Error("Publication Year must be a valid year.");
        if (price !== null && (!Number.isFinite(price) || price < 0)) throw new Error("Price must be a non-negative number.");
        if (row.acquisition_date && !/^\d{4}-\d{2}-\d{2}$/.test(row.acquisition_date)) throw new Error("Acquisition date must use YYYY-MM-DD format.");
        const isbn = row.isbn || null;
        const editionText = String(row.edition || "").trim();
        const editionMatch = editionText.match(/^(\d+)(?:st|nd|rd|th)?(?:\s+edition)?$/i);
        if (editionText && !editionMatch) throw new Error("Edition must be a positive whole number, such as 5.");
        const edition = editionMatch ? Number(editionMatch[1]) : null;
        if (edition !== null && (!Number.isSafeInteger(edition) || edition < 1)) throw new Error("Edition must be a positive whole number.");
        identityLockName = bookIdentityLockName(row.title, authorName, edition, isbn);
        const [lockRows] = await connection.query("SELECT GET_LOCK(?, 10) AS acquired", [identityLockName]);
        if (lockRows[0]?.acquired !== 1) throw new Error("Could not safely lock this book identity. Please retry the row.");
        identityLockAcquired = true;
        const matches = await findBookByIdentity(connection, { title: row.title, authorName, edition, isbn });
        if (matches) {
          await connection.query(`UPDATE books SET author_id = COALESCE(author_id, ?) WHERE id = ?`, [authorId, matches.id]);
          await insertBookCopies(connection, matches.id, [{ accessionNumber: row.acc_no, shelfNumber: row.shelf_number, acquisitionDate: row.acquisition_date }]);
          await syncBookInventory(connection, matches.id);
          merged += 1;
        } else {
          await connection.query(
            `INSERT INTO books (isbn,title,author_id,publisher_id,category_id,edition,volume,language,publication_place,publication_year,binding,pages,price,bill_details,source,call_number,acc_no,remark,total_copies,available_copies,description)
             VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
            [isbn,row.title,authorId,publisherId,categoryId,edition,row.volume||null,row.language||"English",row.publication_place||null,year,row.binding||null,row.pages||null,price,row.bill_details||null,row.source||null,row.call_number||null,null,row.remark||null,0,0,row.description||null],
          );
          const [[createdBook]] = await connection.query("SELECT LAST_INSERT_ID() AS id");
          await insertBookCopies(connection, createdBook.id, [{ accessionNumber: row.acc_no, shelfNumber: row.shelf_number, acquisitionDate: row.acquisition_date }]);
          await syncBookInventory(connection, createdBook.id);
          created += 1;
        }
        await connection.commit();
        imported += 1;
      } catch (error) {
        await connection.rollback();
        errors.push({ row: i + 2, message: error.code === "ER_DUP_ENTRY" ? "Accession number already exists." : error.message });
      } finally {
        if (identityLockAcquired) {
          try { await connection.query("SELECT RELEASE_LOCK(?)", [identityLockName]); } catch {}
        }
        connection.release();
      }
    }
    sendResponse(res, errors.length ? 207 : 201, { imported, created, merged, failed: errors.length, errors }, `Processed ${imported} book row(s): ${created} created, ${merged} merged.${errors.length ? ` ${errors.length} row(s) failed.` : ""}`);
  } catch (error) { next(error); }
}

module.exports = { createBook, updateBook, deleteBook, listBooks, getBook, importBooks };
