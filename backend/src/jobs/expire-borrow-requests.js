const pool = require("../config/db");

async function expirePendingBorrowRequests() {
  const [result] = await pool.query(
    `UPDATE borrow_requests
     SET status = 'cancelled', rejection_reason = 'Automatically cancelled after 7 days because the book was not borrowed.'
     WHERE status = 'pending' AND created_at <= DATE_SUB(NOW(), INTERVAL 7 DAY)`,
  );
  return result.affectedRows;
}

function startBorrowRequestExpiryJob(logger) {
  const run = async () => {
    try {
      const expiredCount = await expirePendingBorrowRequests();
      if (expiredCount > 0) logger.info(`Automatically cancelled ${expiredCount} expired borrow request(s).`);
    } catch (error) {
      logger.error("Failed to expire pending borrow requests:", error.message);
    }
  };

  void run();
  const timer = setInterval(run, 60 * 1000);
  timer.unref();
}

module.exports = { expirePendingBorrowRequests, startBorrowRequestExpiryJob };
