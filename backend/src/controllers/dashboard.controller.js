const pool = require("../config/db");
const { sendResponse } = require("../utils/ApiResponse");
const { currentAppDate } = require("../utils/date");

async function librarianDashboard(req, res, next) {
  try {
    const [[booksAgg]] = await pool.query(
      `SELECT COUNT(*) AS totalBooks,
              COALESCE(SUM(total_copies), 0) AS totalCopies,
              COALESCE(SUM(available_copies), 0) AS availableBooks
       FROM books WHERE is_active = 1`,
    );

    const [[borrowedAgg]] = await pool.query(
      `SELECT COUNT(*) AS borrowedBooks FROM borrow_transactions WHERE status = 'borrowed'`,
    );

    const [[issuedTodayAgg]] = await pool.query(
      `SELECT COUNT(*) AS issuedToday FROM borrow_transactions WHERE issue_date = CURDATE()`,
    );

    const [[returnedTodayAgg]] = await pool.query(
      `SELECT COUNT(*) AS returnedToday FROM borrow_transactions WHERE return_date = CURDATE()`,
    );

    const [[pendingRequestsAgg]] = await pool.query("SELECT COUNT(*) AS pendingRequests FROM borrow_requests WHERE status = 'pending'");
    const [[overdueAgg]] = await pool.query(
      "SELECT COUNT(*) AS overdueBooks FROM borrow_transactions WHERE status = 'borrowed' AND due_date < ?",
      [currentAppDate()],
    );
    const [[settings]] = await pool.query("SELECT borrowing_period_days AS borrowingPeriodDays FROM library_settings WHERE id = 1");

    sendResponse(
      res,
      200,
      {
        totalBooks: booksAgg.totalBooks,
        totalCopies: booksAgg.totalCopies,
        availableBooks: booksAgg.availableBooks,
        borrowedBooks: borrowedAgg.borrowedBooks,
        issuedToday: issuedTodayAgg.issuedToday,
        returnedToday: returnedTodayAgg.returnedToday,
        pendingRequests: pendingRequestsAgg.pendingRequests,
        overdueBooks: overdueAgg.overdueBooks,
        borrowingPeriodDays: settings?.borrowingPeriodDays ?? 15,
      },
      "Librarian dashboard fetched successfully",
    );
  } catch (error) {
    next(error);
  }
}

async function studentDashboard(req, res, next) {
  try {
    const studentId = req.user.id;

    const [[currentAgg]] = await pool.query(
      `SELECT COUNT(*) AS currentlyBorrowed FROM borrow_transactions WHERE student_id = ? AND status = 'borrowed'`,
      [studentId],
    );

    const [[totalAgg]] = await pool.query(
      `SELECT COUNT(*) AS totalBorrowed FROM borrow_transactions WHERE student_id = ?`,
      [studentId],
    );

    const [recentlyBorrowed] = await pool.query(
      `SELECT bt.id, bt.issue_date AS issueDate, bt.due_date AS dueDate, bt.return_date AS returnDate, bt.status,
              (bt.status = 'borrowed' AND bt.due_date < ?) AS isOverdue,
              b.id AS bookId, b.title AS bookTitle, b.cover_image AS bookCover
       FROM borrow_transactions bt
       JOIN books b ON b.id = bt.book_id
       WHERE bt.student_id = ?
       ORDER BY bt.issue_date DESC, bt.id DESC
       LIMIT 5`,
      [currentAppDate(), studentId],
    );

    const [overdueBooks] = await pool.query(
      `SELECT bt.id, bt.due_date AS dueDate, DATEDIFF(?, bt.due_date) AS daysOverdue,
              b.id AS bookId, b.title AS bookTitle
       FROM borrow_transactions bt JOIN books b ON b.id = bt.book_id
       WHERE bt.student_id = ? AND bt.status = 'borrowed' AND bt.due_date < ?
       ORDER BY bt.due_date ASC, bt.id ASC`,
      [currentAppDate(), studentId, currentAppDate()],
    );

    sendResponse(
      res,
      200,
      {
        currentlyBorrowed: currentAgg.currentlyBorrowed,
        totalBorrowed: totalAgg.totalBorrowed,
        recentlyBorrowed,
        overdueBooks,
        overdueCount: overdueBooks.length,
      },
      "Student dashboard fetched successfully",
    );
  } catch (error) {
    next(error);
  }
}

module.exports = { librarianDashboard, studentDashboard };
