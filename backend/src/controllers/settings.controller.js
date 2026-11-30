const pool = require("../config/db");
const ApiError = require("../utils/ApiError");
const { sendResponse } = require("../utils/ApiResponse");

async function getLibrarySettings(req, res, next) {
  try {
    const [rows] = await pool.query("SELECT borrowing_period_days AS borrowingPeriodDays FROM library_settings WHERE id = 1");
    sendResponse(res, 200, rows[0] || { borrowingPeriodDays: 15 }, "Library settings fetched successfully");
  } catch (error) { next(error); }
}

async function updateBorrowingPeriod(req, res, next) {
  try {
    const days = req.body.borrowing_period_days;
    await pool.query("UPDATE library_settings SET borrowing_period_days = ? WHERE id = 1", [days]);
    const [rows] = await pool.query("SELECT borrowing_period_days AS borrowingPeriodDays FROM library_settings WHERE id = 1");
    sendResponse(res, 200, rows[0], "Borrowing period updated successfully");
  } catch (error) { next(error); }
}

module.exports = { getLibrarySettings, updateBorrowingPeriod };
