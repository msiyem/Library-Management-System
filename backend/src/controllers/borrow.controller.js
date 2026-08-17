const pool = require("../config/db");
const ApiError = require("../utils/ApiError");
const { sendResponse } = require("../utils/ApiResponse");
const { getPagination, buildMeta } = require("../utils/pagination");

const MAX_ACTIVE_BORROWS = 5;

const BORROW_SELECT = `
  bt.id,
  bt.issue_date AS issueDate,
  bt.return_date AS returnDate,
  bt.status,
  bt.created_at AS createdAt,
  b.id AS bookId, b.title AS bookTitle, b.isbn AS bookIsbn, b.cover_image AS bookCover,
  s.id AS studentId, s.name AS studentName, s.email AS studentEmail,
  l.id AS librarianId, l.name AS librarianName
`;

const BORROW_JOINS = `
  FROM borrow_transactions bt
  JOIN books b ON b.id = bt.book_id
  JOIN users s ON s.id = bt.student_id
  LEFT JOIN users l ON l.id = bt.librarian_id
`;

async function ensureStudentCanBorrow(connection, studentId) {
  // Lock the student row to serialize simultaneous borrowing attempts by that student.
  const [studentRows] = await connection.query(`SELECT id, role FROM users WHERE id = ? FOR UPDATE`, [studentId]);
  if (studentRows.length === 0 || studentRows[0].role !== "student") {
    throw ApiError.badRequest("The selected user is not a valid student.");
  }

  const [countRows] = await connection.query(
    `SELECT COUNT(*) AS activeBorrows FROM borrow_transactions WHERE student_id = ? AND status = 'borrowed'`,
    [studentId],
  );
  if (countRows[0].activeBorrows >= MAX_ACTIVE_BORROWS) {
    throw ApiError.conflict(`A student can borrow at most ${MAX_ACTIVE_BORROWS} books at a time.`);
  }
}

async function issueBook(req, res, next) {
  const connection = await pool.getConnection();
  try {
    const { book_id, student_id, issue_date } = req.body;

    await connection.beginTransaction();

    await ensureStudentCanBorrow(connection, student_id);

    const [bookRows] = await connection.query(
      `SELECT id, available_copies FROM books WHERE id = ? FOR UPDATE`,
      [book_id],
    );
    const book = bookRows[0];
    if (!book) {
      await connection.rollback();
      throw ApiError.notFound("Book not found.");
    }
    if (book.available_copies <= 0) {
      await connection.rollback();
      throw ApiError.conflict("No copies of this book are currently available.");
    }

    const [result] = await connection.query(
      `INSERT INTO borrow_transactions (book_id, student_id, librarian_id, issue_date, status)
       VALUES (?, ?, ?, ?, 'borrowed')`,
      [book_id, student_id, req.user.id, issue_date],
    );

    await connection.query(`UPDATE books SET available_copies = available_copies - 1 WHERE id = ?`, [book_id]);

    await connection.commit();

    const [rows] = await pool.query(`SELECT ${BORROW_SELECT} ${BORROW_JOINS} WHERE bt.id = ?`, [result.insertId]);
    sendResponse(res, 201, rows[0], "Book issued successfully");
  } catch (error) {
    try {
      await connection.rollback();
    } catch (_) {
      /* connection may already be rolled back above */
    }
    next(error);
  } finally {
    connection.release();
  }
}

async function borrowBook(req, res, next) {
  const connection = await pool.getConnection();
  try {
    const { book_id } = req.body;

    await connection.beginTransaction();

    await ensureStudentCanBorrow(connection, req.user.id);

    // Lock the book row so simultaneous requests cannot over-issue its copies.
    const [bookRows] = await connection.query(
      `SELECT id, available_copies FROM books WHERE id = ? FOR UPDATE`,
      [book_id],
    );
    const book = bookRows[0];
    if (!book) {
      await connection.rollback();
      throw ApiError.notFound("Book not found.");
    }
    if (book.available_copies <= 0) {
      await connection.rollback();
      throw ApiError.conflict("No copies of this book are currently available.");
    }

    const [activeBorrowRows] = await connection.query(
      `SELECT id FROM borrow_transactions WHERE book_id = ? AND student_id = ? AND status = 'borrowed' LIMIT 1`,
      [book_id, req.user.id],
    );
    if (activeBorrowRows.length > 0) {
      await connection.rollback();
      throw ApiError.conflict("You have already borrowed this book. Please return it before borrowing it again.");
    }

    const [result] = await connection.query(
      `INSERT INTO borrow_transactions (book_id, student_id, issue_date, status)
       VALUES (?, ?, CURDATE(), 'borrowed')`,
      [book_id, req.user.id],
    );
    await connection.query(`UPDATE books SET available_copies = available_copies - 1 WHERE id = ?`, [book_id]);

    await connection.commit();

    const [rows] = await pool.query(`SELECT ${BORROW_SELECT} ${BORROW_JOINS} WHERE bt.id = ?`, [result.insertId]);
    sendResponse(res, 201, rows[0], "Book borrowed successfully");
  } catch (error) {
    try {
      await connection.rollback();
    } catch (_) {
      /* transaction may already be rolled back above */
    }
    next(error);
  } finally {
    connection.release();
  }
}

async function returnBook(req, res, next) {
  const connection = await pool.getConnection();
  try {
    const { id } = req.params;

    await connection.beginTransaction();

    const [rows] = await connection.query(`SELECT * FROM borrow_transactions WHERE id = ? FOR UPDATE`, [id]);
    const transaction = rows[0];
    if (!transaction) {
      await connection.rollback();
      throw ApiError.notFound("Borrow record not found.");
    }
    if (transaction.status === "returned") {
      await connection.rollback();
      throw ApiError.conflict("This book has already been returned.");
    }

    await connection.query(
      `UPDATE borrow_transactions SET status = 'returned', return_date = CURDATE() WHERE id = ?`,
      [id],
    );
    await connection.query(`UPDATE books SET available_copies = available_copies + 1 WHERE id = ?`, [
      transaction.book_id,
    ]);

    await connection.commit();

    const [updated] = await pool.query(`SELECT ${BORROW_SELECT} ${BORROW_JOINS} WHERE bt.id = ?`, [id]);
    sendResponse(res, 200, updated[0], "Book returned successfully");
  } catch (error) {
    try {
      await connection.rollback();
    } catch (_) {
      /* already rolled back above */
    }
    next(error);
  } finally {
    connection.release();
  }
}

async function listBorrows(req, res, next) {
  try {
    const { status, student_id, from, to } = req.query;
    const { page, limit, offset } = getPagination(req.query, 15);

    const conditions = [];
    const values = [];

    if (status) {
      conditions.push("bt.status = ?");
      values.push(status);
    }
    if (student_id) {
      conditions.push("bt.student_id = ?");
      values.push(student_id);
    }
    if (from) {
      conditions.push("bt.issue_date >= ?");
      values.push(from);
    }
    if (to) {
      conditions.push("bt.issue_date <= ?");
      values.push(to);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const [countRows] = await pool.query(`SELECT COUNT(*) AS total ${BORROW_JOINS} ${whereClause}`, values);
    const total = countRows[0].total;

    const [rows] = await pool.query(
      `SELECT ${BORROW_SELECT} ${BORROW_JOINS} ${whereClause} ORDER BY bt.issue_date DESC, bt.id DESC LIMIT ? OFFSET ?`,
      [...values, limit, offset],
    );

    sendResponse(res, 200, { borrows: rows, meta: buildMeta(page, limit, total) }, "Borrow records fetched successfully");
  } catch (error) {
    next(error);
  }
}

async function myBorrows(req, res, next) {
  try {
    const { status } = req.query;
    const { page, limit, offset } = getPagination(req.query, 10);

    const conditions = ["bt.student_id = ?"];
    const values = [req.user.id];

    if (status) {
      conditions.push("bt.status = ?");
      values.push(status);
    }

    const whereClause = `WHERE ${conditions.join(" AND ")}`;

    const [countRows] = await pool.query(`SELECT COUNT(*) AS total ${BORROW_JOINS} ${whereClause}`, values);
    const total = countRows[0].total;

    const [rows] = await pool.query(
      `SELECT ${BORROW_SELECT} ${BORROW_JOINS} ${whereClause} ORDER BY bt.issue_date DESC, bt.id DESC LIMIT ? OFFSET ?`,
      [...values, limit, offset],
    );

    sendResponse(res, 200, { borrows: rows, meta: buildMeta(page, limit, total) }, "Your borrow records fetched successfully");
  } catch (error) {
    next(error);
  }
}

async function getStudentHistory(req, res, next) {
  try {
    const { studentId } = req.params;
    const { page, limit, offset } = getPagination(req.query, 15);

    const [studentRows] = await pool.query(
      `SELECT id, name, email FROM users WHERE id = ? AND role = 'student'`,
      [studentId],
    );
    if (studentRows.length === 0) throw ApiError.notFound("Student not found.");

    const [countRows] = await pool.query(
      `SELECT COUNT(*) AS total ${BORROW_JOINS} WHERE bt.student_id = ?`,
      [studentId],
    );
    const total = countRows[0].total;

    const [rows] = await pool.query(
      `SELECT ${BORROW_SELECT} ${BORROW_JOINS} WHERE bt.student_id = ?
       ORDER BY bt.issue_date DESC, bt.id DESC LIMIT ? OFFSET ?`,
      [studentId, limit, offset],
    );

    sendResponse(
      res,
      200,
      { student: studentRows[0], borrows: rows, meta: buildMeta(page, limit, total) },
      "Student borrowing history fetched successfully",
    );
  } catch (error) {
    next(error);
  }
}

module.exports = { issueBook, borrowBook, returnBook, listBorrows, myBorrows, getStudentHistory };
