const pool = require("../config/db");
const ApiError = require("../utils/ApiError");
const { sendResponse } = require("../utils/ApiResponse");
const { getPagination, buildMeta } = require("../utils/pagination");
const { currentAppDate, addDaysToDate } = require("../utils/date");

const MAX_ACTIVE_BORROWS = 5;

const BORROW_SELECT = `
  bt.id,
  bt.issue_date AS issueDate,
  bt.due_date AS dueDate,
  bt.return_date AS returnDate,
  bt.status,
  bt.created_at AS createdAt,
  b.id AS bookId, b.title AS bookTitle, b.isbn AS bookIsbn, b.acc_no AS bookAccNo, b.cover_image AS bookCover,
  s.id AS studentId, s.name AS studentName, s.email AS studentEmail,
  l.id AS librarianId, l.name AS librarianName
`;

const BORROW_JOINS = `
  FROM borrow_transactions bt
  JOIN books b ON b.id = bt.book_id
  JOIN users s ON s.id = bt.student_id
  LEFT JOIN users l ON l.id = bt.librarian_id
`;

const REQUEST_SELECT = `
  br.id,
  br.status,
  br.created_at AS requestedAt,
  br.approved_at AS approvedAt,
  br.borrow_transaction_id AS borrowTransactionId,
  b.id AS bookId, b.title AS bookTitle, b.isbn AS bookIsbn, b.cover_image AS bookCover,
  s.id AS studentId, s.name AS studentName, s.email AS studentEmail,
  l.id AS librarianId, l.name AS librarianName,
  bt.issue_date AS issueDate, bt.return_date AS returnDate, bt.status AS borrowStatus
  , bt.due_date AS dueDate, br.rejection_reason AS rejectionReason
`;

const REQUEST_JOINS = `
  FROM borrow_requests br
  JOIN books b ON b.id = br.book_id
  JOIN users s ON s.id = br.student_id
  LEFT JOIN users l ON l.id = br.approved_by
  LEFT JOIN borrow_transactions bt ON bt.id = br.borrow_transaction_id
`;

async function ensureStudentCanBorrow(connection, studentId) {
  // Lock the student row to serialize simultaneous borrowing attempts by that student.
  const [studentRows] = await connection.query(`SELECT id, role, is_active AS isActive FROM users WHERE id = ? FOR UPDATE`, [studentId]);
  if (studentRows.length === 0 || studentRows[0].role !== "student") {
    throw ApiError.badRequest("The selected user is not a valid student.");
  }
  if (!studentRows[0].isActive) throw ApiError.conflict("This student account is inactive and cannot borrow books.");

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
    if (issue_date > currentAppDate()) throw ApiError.badRequest("Issue date cannot be in the future.");

    await connection.beginTransaction();

    await ensureStudentCanBorrow(connection, student_id);

    const [bookRows] = await connection.query(
      `SELECT id, available_copies, is_active FROM books WHERE id = ? FOR UPDATE`,
      [book_id],
    );
    const book = bookRows[0];
    if (!book) {
      await connection.rollback();
      throw ApiError.notFound("Book not found.");
    }
    if (!book.is_active) throw ApiError.conflict("This book is archived and cannot be issued.");
    if (book.available_copies <= 0) {
      await connection.rollback();
      throw ApiError.conflict("No copies of this book are currently available.");
    }

    const [duplicateRows] = await connection.query(`SELECT id FROM borrow_transactions WHERE book_id = ? AND student_id = ? AND status = 'borrowed' LIMIT 1`, [book_id, student_id]);
    if (duplicateRows.length) throw ApiError.conflict("The student already has this book borrowed.");
    const [periodRows] = await connection.query("SELECT borrowing_period_days FROM library_settings WHERE id = 1");
    const period = periodRows[0]?.borrowing_period_days || 15;
    const [result] = await connection.query(
      `INSERT INTO borrow_transactions (book_id, student_id, librarian_id, issue_date, due_date, status)
       VALUES (?, ?, ?, ?, ?, 'borrowed')`,
      [book_id, student_id, req.user.id, issue_date, addDaysToDate(issue_date, period)],
    );

    const [availabilityUpdate] = await connection.query(`UPDATE books SET available_copies = available_copies - 1 WHERE id = ? AND available_copies > 0 AND is_active = 1`, [book_id]);
    if (!availabilityUpdate.affectedRows) throw ApiError.conflict("No available copies remain for this book.");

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
      `SELECT id, available_copies, is_active FROM books WHERE id = ? FOR UPDATE`,
      [book_id],
    );
    const book = bookRows[0];
    if (!book) {
      await connection.rollback();
      throw ApiError.notFound("Book not found.");
    }
    if (!book.is_active) throw ApiError.conflict("This book is archived and cannot be borrowed.");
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

    const issueDate = currentAppDate();
    const [periodRows] = await connection.query("SELECT borrowing_period_days FROM library_settings WHERE id = 1");
    const period = periodRows[0]?.borrowing_period_days || 15;
    const [result] = await connection.query(
      `INSERT INTO borrow_transactions (book_id, student_id, issue_date, due_date, status) VALUES (?, ?, ?, ?, 'borrowed')`,
      [book_id, req.user.id, issueDate, addDaysToDate(issueDate, period)],
    );
    const [availabilityUpdate] = await connection.query(`UPDATE books SET available_copies = available_copies - 1 WHERE id = ? AND available_copies > 0 AND is_active = 1`, [book_id]);
    if (!availabilityUpdate.affectedRows) throw ApiError.conflict("No available copies remain for this book.");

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

async function createBorrowRequest(req, res, next) {
  const connection = await pool.getConnection();
  try {
    const { book_id } = req.body;
    await connection.beginTransaction();
    await ensureStudentCanBorrowForRequest(connection, req.user.id);

    const [bookRows] = await connection.query(
      `SELECT id, available_copies, is_active FROM books WHERE id = ? FOR UPDATE`,
      [book_id],
    );
    if (bookRows.length === 0) throw ApiError.notFound("Book not found.");
    if (!bookRows[0].is_active) throw ApiError.conflict("This book is archived and cannot be requested.");
    if (bookRows[0].available_copies <= 0) {
      throw ApiError.conflict("No copies of this book are currently available.");
    }

    const [activeBorrowRows] = await connection.query(
      `SELECT id FROM borrow_transactions WHERE book_id = ? AND student_id = ? AND status = 'borrowed' LIMIT 1`,
      [book_id, req.user.id],
    );
    if (activeBorrowRows.length > 0) {
      throw ApiError.conflict("You have already borrowed this book. Please return it before requesting it again.");
    }

    const [pendingRows] = await connection.query(
      `SELECT id FROM borrow_requests WHERE book_id = ? AND student_id = ? AND status = 'pending' LIMIT 1 FOR UPDATE`,
      [book_id, req.user.id],
    );
    if (pendingRows.length > 0) {
      throw ApiError.conflict("You already have a pending request for this book.");
    }

    const [result] = await connection.query(
      `INSERT INTO borrow_requests (book_id, student_id, status) VALUES (?, ?, 'pending')`,
      [book_id, req.user.id],
    );
    await connection.commit();

    const [rows] = await pool.query(`SELECT ${REQUEST_SELECT} ${REQUEST_JOINS} WHERE br.id = ?`, [result.insertId]);
    sendResponse(res, 201, rows[0], "Borrow request sent successfully. Waiting for librarian approval.");
  } catch (error) {
    try { await connection.rollback(); } catch (_) { /* transaction may not have started */ }
    next(error);
  } finally {
    connection.release();
  }
}

async function ensureStudentCanBorrowForRequest(connection, studentId) {
  const [rows] = await connection.query("SELECT id, role, is_active FROM users WHERE id = ? FOR UPDATE", [studentId]);
  if (!rows.length || rows[0].role !== "student") throw ApiError.badRequest("A valid student account is required.");
  if (!rows[0].is_active) throw ApiError.conflict("This student account is inactive and cannot request books.");
}

async function getBorrowRequests(req, res, next, studentId) {
  try {
    const { status, search } = req.query;
    const { page, limit, offset } = getPagination(req.query, 15);
    const conditions = [];
    const values = [];
    if (studentId) {
      conditions.push("br.student_id = ?");
      values.push(studentId);
    }
    if (status) {
      conditions.push("br.status = ?");
      values.push(status);
    } else if (!studentId) {
      conditions.push("br.status = 'pending'");
    }
    if (search && !studentId) {
      conditions.push("(b.title LIKE ? OR s.name LIKE ?)");
      values.push(`%${search}%`, `%${search}%`);
    }
    const whereClause = `WHERE ${conditions.join(" AND ")}`;
    const [countRows] = await pool.query(`SELECT COUNT(*) AS total ${REQUEST_JOINS} ${whereClause}`, values);
    const [rows] = await pool.query(
      `SELECT ${REQUEST_SELECT} ${REQUEST_JOINS} ${whereClause} ORDER BY br.created_at DESC, br.id DESC LIMIT ? OFFSET ?`,
      [...values, limit, offset],
    );
    sendResponse(res, 200, { requests: rows, meta: buildMeta(page, limit, countRows[0].total) }, "Borrow requests fetched successfully");
  } catch (error) {
    next(error);
  }
}

function listBorrowRequests(req, res, next) {
  return getBorrowRequests(req, res, next);
}

function myBorrowRequests(req, res, next) {
  return getBorrowRequests(req, res, next, req.user.id);
}

async function processBorrowRequest(req, res, next, outcome) {
  const connection = await pool.getConnection();
  try {
    const requestId = Number(req.params.id);
    if (!Number.isInteger(requestId) || requestId <= 0) throw ApiError.badRequest("A valid request is required.");
    await connection.beginTransaction();
    const [requestRows] = await connection.query(`SELECT * FROM borrow_requests WHERE id = ? FOR UPDATE`, [requestId]);
    const request = requestRows[0];
    if (!request) throw ApiError.notFound("Borrow request not found.");
    if (request.status !== "pending") throw ApiError.conflict("This borrow request has already been processed.");

    if (outcome === "rejected") {
      const reason = req.body.reason;
      await connection.query(
        `UPDATE borrow_requests SET status = 'rejected', rejection_reason = ?, approved_by = ?, approved_at = NOW() WHERE id = ?`,
        [reason, req.user.id, requestId],
      );
      await connection.commit();
      const [rows] = await pool.query(`SELECT ${REQUEST_SELECT} ${REQUEST_JOINS} WHERE br.id = ?`, [requestId]);
      return sendResponse(res, 200, rows[0], "Borrow request rejected successfully.");
    }

    await ensureStudentCanBorrow(connection, request.student_id);
    const [bookRows] = await connection.query(`SELECT id, available_copies, is_active FROM books WHERE id = ? FOR UPDATE`, [request.book_id]);
    if (bookRows.length === 0) throw ApiError.notFound("Book not found.");
    if (!bookRows[0].is_active) throw ApiError.conflict("This book is archived and cannot be issued.");
    if (bookRows[0].available_copies <= 0) throw ApiError.conflict("This book is no longer available.");

    const [activeBorrowRows] = await connection.query(
      `SELECT id FROM borrow_transactions WHERE book_id = ? AND student_id = ? AND status = 'borrowed' LIMIT 1`,
      [request.book_id, request.student_id],
    );
    if (activeBorrowRows.length > 0) throw ApiError.conflict("The student already has this book borrowed.");

    const issueDate = currentAppDate();
    const [periodRows] = await connection.query("SELECT borrowing_period_days FROM library_settings WHERE id = 1");
    const period = periodRows[0]?.borrowing_period_days || 15;
    const [borrowResult] = await connection.query(
      `INSERT INTO borrow_transactions (book_id, student_id, librarian_id, issue_date, due_date, status)
       VALUES (?, ?, ?, ?, ?, 'borrowed')`,
      [request.book_id, request.student_id, req.user.id, issueDate, addDaysToDate(issueDate, period)],
    );
    const [availabilityUpdate] = await connection.query(`UPDATE books SET available_copies = available_copies - 1 WHERE id = ? AND available_copies > 0 AND is_active = 1`, [request.book_id]);
    if (!availabilityUpdate.affectedRows) throw ApiError.conflict("No available copies remain for this book.");
    await connection.query(
      `UPDATE borrow_requests
       SET status = 'accepted', approved_by = ?, approved_at = NOW(), borrow_transaction_id = ? WHERE id = ?`,
      [req.user.id, borrowResult.insertId, requestId],
    );
    await connection.commit();
    const [rows] = await pool.query(`SELECT ${REQUEST_SELECT} ${REQUEST_JOINS} WHERE br.id = ?`, [requestId]);
    sendResponse(res, 200, rows[0], "Borrow request accepted and book issued successfully.");
  } catch (error) {
    try { await connection.rollback(); } catch (_) { /* transaction may not have started */ }
    next(error);
  } finally {
    connection.release();
  }
}

function acceptBorrowRequest(req, res, next) {
  return processBorrowRequest(req, res, next, "accepted");
}

function rejectBorrowRequest(req, res, next) {
  return processBorrowRequest(req, res, next, "rejected");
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
      `UPDATE borrow_transactions SET status = 'returned', return_date = ? WHERE id = ?`,
      [currentAppDate(), id],
    );
    const [availabilityUpdate] = await connection.query(`UPDATE books SET available_copies = available_copies + 1 WHERE id = ? AND available_copies < total_copies`, [transaction.book_id]);
    if (!availabilityUpdate.affectedRows) throw ApiError.conflict("Book copy availability is inconsistent; contact a librarian.");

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
    const { status, student_id, from, to, search } = req.query;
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
    if (search) {
      conditions.push("(b.title LIKE ? OR s.name LIKE ?)");
      values.push(`%${search}%`, `%${search}%`);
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

module.exports = {
  issueBook,
  returnBook,
  listBorrows,
  myBorrows,
  getStudentHistory,
  createBorrowRequest,
  listBorrowRequests,
  myBorrowRequests,
  acceptBorrowRequest,
  rejectBorrowRequest,
};
