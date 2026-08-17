const pool = require("../config/db");
const ApiError = require("../utils/ApiError");
const { sendResponse } = require("../utils/ApiResponse");

const ROW_SELECT = `
  bt.id,
  bt.issue_date AS issueDate,
  bt.return_date AS returnDate,
  bt.status,
  b.title AS bookTitle, b.isbn AS bookIsbn,
  s.name AS studentName, s.email AS studentEmail,
  l.name AS librarianName
`;

const ROW_JOINS = `
  FROM borrow_transactions bt
  JOIN books b ON b.id = bt.book_id
  JOIN users s ON s.id = bt.student_id
  LEFT JOIN users l ON l.id = bt.librarian_id
`;

/** Books currently issued (not yet returned). */
async function issuedBooksReport(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT ${ROW_SELECT} ${ROW_JOINS} WHERE bt.status = 'borrowed' ORDER BY bt.issue_date DESC`,
    );
    sendResponse(res, 200, { report: "issued-books", count: rows.length, rows }, "Report generated successfully");
  } catch (error) {
    next(error);
  }
}

/** Books returned within a selected date range (inclusive). */
async function returnedBooksReport(req, res, next) {
  try {
    const { from, to } = req.query;
    if (!from || !to) {
      throw ApiError.badRequest("Both 'from' and 'to' dates are required, e.g. ?from=2026-01-01&to=2026-01-31");
    }

    const [rows] = await pool.query(
      `SELECT ${ROW_SELECT} ${ROW_JOINS}
       WHERE bt.status = 'returned' AND bt.return_date BETWEEN ? AND ?
       ORDER BY bt.return_date DESC`,
      [from, to],
    );

    sendResponse(
      res,
      200,
      { report: "returned-books", from, to, count: rows.length, rows },
      "Report generated successfully",
    );
  } catch (error) {
    next(error);
  }
}

/** Full borrowing history of a specific student. */
async function studentHistoryReport(req, res, next) {
  try {
    const { studentId } = req.params;

    const [studentRows] = await pool.query(
      `SELECT id, name, email FROM users WHERE id = ? AND role = 'student'`,
      [studentId],
    );
    if (studentRows.length === 0) throw ApiError.notFound("Student not found.");

    const [rows] = await pool.query(
      `SELECT ${ROW_SELECT} ${ROW_JOINS} WHERE bt.student_id = ? ORDER BY bt.issue_date DESC`,
      [studentId],
    );

    sendResponse(
      res,
      200,
      { report: "student-history", student: studentRows[0], count: rows.length, rows },
      "Report generated successfully",
    );
  } catch (error) {
    next(error);
  }
}

/** Books issued on a specific day (defaults to today). */
async function dailyIssuedReport(req, res, next) {
  try {
    const date = req.query.date || new Date().toISOString().slice(0, 10);

    const [rows] = await pool.query(
      `SELECT ${ROW_SELECT} ${ROW_JOINS} WHERE bt.issue_date = ? ORDER BY bt.id DESC`,
      [date],
    );

    sendResponse(res, 200, { report: "daily-issued", date, count: rows.length, rows }, "Report generated successfully");
  } catch (error) {
    next(error);
  }
}

/** Books issued in a specific month (defaults to the current month/year). */
async function monthlyIssuedReport(req, res, next) {
  try {
    const now = new Date();
    const year = Number(req.query.year) || now.getFullYear();
    const month = Number(req.query.month) || now.getMonth() + 1; // 1-12

    const [rows] = await pool.query(
      `SELECT ${ROW_SELECT} ${ROW_JOINS}
       WHERE YEAR(bt.issue_date) = ? AND MONTH(bt.issue_date) = ?
       ORDER BY bt.issue_date DESC`,
      [year, month],
    );

    sendResponse(
      res,
      200,
      { report: "monthly-issued", year, month, count: rows.length, rows },
      "Report generated successfully",
    );
  } catch (error) {
    next(error);
  }
}

module.exports = {
  issuedBooksReport,
  returnedBooksReport,
  studentHistoryReport,
  dailyIssuedReport,
  monthlyIssuedReport,
};
