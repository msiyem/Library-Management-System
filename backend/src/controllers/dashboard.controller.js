const pool = require("../config/db");
const { sendResponse } = require("../utils/ApiResponse");

async function librarianDashboard(req, res, next) {
  try {
    const [[booksAgg]] = await pool.query(
      `SELECT COUNT(*) AS totalBooks,
              COALESCE(SUM(total_copies), 0) AS totalCopies,
              COALESCE(SUM(available_copies), 0) AS availableBooks
       FROM books`,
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
      `SELECT bt.id, bt.issue_date AS issueDate, bt.return_date AS returnDate, bt.status,
              b.id AS bookId, b.title AS bookTitle, b.cover_image AS bookCover
       FROM borrow_transactions bt
       JOIN books b ON b.id = bt.book_id
       WHERE bt.student_id = ?
       ORDER BY bt.issue_date DESC, bt.id DESC
       LIMIT 5`,
      [studentId],
    );

    sendResponse(
      res,
      200,
      {
        currentlyBorrowed: currentAgg.currentlyBorrowed,
        totalBorrowed: totalAgg.totalBorrowed,
        recentlyBorrowed,
      },
      "Student dashboard fetched successfully",
    );
  } catch (error) {
    next(error);
  }
}

module.exports = { librarianDashboard, studentDashboard };
