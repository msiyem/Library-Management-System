const pool = require("../config/db");
const fs = require("fs");
const path = require("path");
const ApiError = require("../utils/ApiError");
const { sendResponse } = require("../utils/ApiResponse");
const { getPagination, buildMeta } = require("../utils/pagination");
const { coverImagePath } = require("../middlewares/upload.middleware");

const BOOK_SELECT = `
  b.id, b.isbn, b.title, b.edition, b.language,
  b.shelf_number AS shelfNumber,
  b.total_copies AS totalCopies,
  b.available_copies AS availableCopies,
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

async function createBook(req, res, next) {
  try {
    const {
      isbn,
      title,
      author_id,
      publisher_id,
      category_id,
      edition,
      language,
      shelf_number,
      total_copies,
      description,
    } = req.body;

    const coverImage = req.file ? coverImagePath(req.file.filename) : null;

    const [result] = await pool.query(
      `INSERT INTO books
        (isbn, title, author_id, publisher_id, category_id, edition, language, shelf_number,
         total_copies, available_copies, description, cover_image)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        isbn,
        title,
        author_id || null,
        publisher_id || null,
        category_id || null,
        edition || null,
        language || "English",
        shelf_number || null,
        total_copies,
        total_copies, // available_copies starts equal to total_copies
        description || null,
        coverImage,
      ],
    );

    const [rows] = await pool.query(`SELECT ${BOOK_SELECT} ${BOOK_JOINS} WHERE b.id = ?`, [result.insertId]);
    sendResponse(res, 201, rows[0], "Book created successfully");
  } catch (error) {
    next(error);
  }
}

async function updateBook(req, res, next) {
  try {
    const { id } = req.params;
    const [existingRows] = await pool.query(`SELECT * FROM books WHERE id = ?`, [id]);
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
    };

    for (const [bodyKey, column] of Object.entries(fieldMap)) {
      if (req.body[bodyKey] !== undefined) {
        fields.push(`${column} = ?`);
        values.push(req.body[bodyKey] || null);
      }
    }

    // If total_copies changes, keep available_copies consistent with however many are
    // currently checked out (never let it go negative or exceed the new total).
    if (req.body.total_copies !== undefined) {
      const newTotal = Number(req.body.total_copies);
      const currentlyBorrowed = existing.total_copies - existing.available_copies;
      const newAvailable = Math.max(0, newTotal - currentlyBorrowed);
      fields.push("total_copies = ?", "available_copies = ?");
      values.push(newTotal, newAvailable);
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
      await pool.query(`UPDATE books SET ${fields.join(", ")} WHERE id = ?`, values);
    }

    const [rows] = await pool.query(`SELECT ${BOOK_SELECT} ${BOOK_JOINS} WHERE b.id = ?`, [id]);
    sendResponse(res, 200, rows[0], "Book updated successfully");
  } catch (error) {
    next(error);
  }
}

async function deleteBook(req, res, next) {
  try {
    const { id } = req.params;

    const [activeBorrows] = await pool.query(
      `SELECT COUNT(*) AS count FROM borrow_transactions WHERE book_id = ? AND status = 'borrowed'`,
      [id],
    );
    if (activeBorrows[0].count > 0) {
      throw ApiError.conflict("This book has copies currently borrowed and cannot be deleted.");
    }

    const [existingRows] = await pool.query(`SELECT cover_image FROM books WHERE id = ?`, [id]);
    if (existingRows.length === 0) throw ApiError.notFound("Book not found.");

    await pool.query(`DELETE FROM books WHERE id = ?`, [id]);

    if (existingRows[0].cover_image) {
      const oldPath = path.join(__dirname, "..", "..", existingRows[0].cover_image);
      fs.unlink(oldPath, () => {});
    }

    sendResponse(res, 200, null, "Book deleted successfully");
  } catch (error) {
    next(error);
  }
}

async function listBooks(req, res, next) {
  try {
    const { q, isbn, author, publisher, category, availability } = req.query;
    const { page, limit, offset } = getPagination(req.query, 12);

    const conditions = [];
    const values = [];

    if (q) {
      conditions.push("(b.title LIKE ? OR b.isbn LIKE ? OR a.name LIKE ?)");
      values.push(`%${q}%`, `%${q}%`, `%${q}%`);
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
      conditions.push("b.available_copies > 0");
    } else if (availability === "borrowed") {
      conditions.push("b.available_copies = 0");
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
    const [rows] = await pool.query(`SELECT ${BOOK_SELECT} ${BOOK_JOINS} WHERE b.id = ?`, [id]);
    if (rows.length === 0) throw ApiError.notFound("Book not found.");
    sendResponse(res, 200, rows[0], "Book fetched successfully");
  } catch (error) {
    next(error);
  }
}

module.exports = { createBook, updateBook, deleteBook, listBooks, getBook };
