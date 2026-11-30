const pool = require("../config/db");
const ApiError = require("../utils/ApiError");
const { sendResponse } = require("../utils/ApiResponse");
const { currentAppDate, isValidDateOnly } = require("../utils/date");

const ROW_SELECT = `
  bt.id,
  bt.issue_date AS issueDate,
  bt.return_date AS returnDate,
  bt.due_date AS dueDate,
  bt.status,
  (bt.status = 'borrowed' AND bt.due_date < ?) AS isOverdue,
  bt.book_copy_id AS bookCopyId, bc.accession_number AS accessionNumber,
  b.title AS bookTitle, b.isbn AS bookIsbn,
  s.name AS studentName, s.email AS studentEmail,
  l.name AS librarianName
`;

const ROW_JOINS = `
  FROM borrow_transactions bt
  JOIN books b ON b.id = bt.book_id
  JOIN users s ON s.id = bt.student_id
  LEFT JOIN book_copies bc ON bc.id = bt.book_copy_id
  LEFT JOIN users l ON l.id = bt.librarian_id
`;

/** Books currently issued (not yet returned). */
async function issuedBooksReport(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT ${ROW_SELECT} ${ROW_JOINS} WHERE bt.status = 'borrowed' ORDER BY bt.issue_date DESC`,
      [currentAppDate()],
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
    if (!isValidDateOnly(from) || !isValidDateOnly(to) || from > to) throw ApiError.badRequest("Enter a valid inclusive date range.");

    const [rows] = await pool.query(
      `SELECT ${ROW_SELECT} ${ROW_JOINS}
       WHERE bt.status = 'returned' AND bt.return_date BETWEEN ? AND ?
       ORDER BY bt.return_date DESC`,
      [currentAppDate(), from, to],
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
      [currentAppDate(), studentId],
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
    const date = req.query.date || currentAppDate();
    if (!isValidDateOnly(date)) throw ApiError.badRequest("Enter a valid date using YYYY-MM-DD.");

    const [rows] = await pool.query(
      `SELECT ${ROW_SELECT} ${ROW_JOINS} WHERE bt.issue_date = ? ORDER BY bt.id DESC`,
      [currentAppDate(), date],
    );

    sendResponse(res, 200, { report: "daily-issued", date, count: rows.length, rows }, "Report generated successfully");
  } catch (error) {
    next(error);
  }
}

/** Books issued in a specific month (defaults to the current month/year). */
async function monthlyIssuedReport(req, res, next) {
  try {
    const today = currentAppDate();
    const year = Number(req.query.year) || Number(today.slice(0, 4));
    const month = Number(req.query.month) || Number(today.slice(5, 7)); // 1-12
    if (!Number.isInteger(year) || year < 1000 || year > 9999 || !Number.isInteger(month) || month < 1 || month > 12) {
      throw ApiError.badRequest("Enter a valid year and month.");
    }

    const [rows] = await pool.query(
      `SELECT ${ROW_SELECT} ${ROW_JOINS}
       WHERE YEAR(bt.issue_date) = ? AND MONTH(bt.issue_date) = ?
       ORDER BY bt.issue_date DESC`,
      [currentAppDate(), year, month],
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
