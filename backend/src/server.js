const app = require("./app");
const env = require("./config/env");
const pool = require("./config/db");
const logger = require("./config/logger");
const { startBorrowRequestExpiryJob } = require("./jobs/expire-borrow-requests");

async function start() {
  try {
    // Fail fast with a clear message if MySQL isn't reachable, rather than starting the
    // server and only discovering the DB is unavailable on the first request.
    const connection = await pool.getConnection();
    connection.release();
    logger.info("Connected to MySQL database:", env.db.database);
    startBorrowRequestExpiryJob(logger);

    app.listen(env.port, () => {
      logger.info(`Server running on http://localhost:${env.port} (${env.nodeEnv})`);
    });
  } catch (error) {
    logger.error("Failed to start server - could not connect to MySQL:", error.message);
    process.exit(1);
  }
}

start();
