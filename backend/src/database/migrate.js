const fs = require("fs");
const path = require("path");
const mysql = require("mysql2/promise");
const env = require("../config/env");
const logger = require("../config/logger");

async function migrate() {
  // A dedicated connection with multipleStatements enabled, used only for this offline
  // migration script - the main app pool (config/db.js) intentionally does NOT enable this,
  // since allowing multiple statements per query is unnecessary risk surface at runtime.
  const connection = await mysql.createConnection({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    multipleStatements: true,
  });

  try {
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${env.db.database}\``);
    await connection.changeUser({ database: env.db.database });

    const schemaPath = path.join(__dirname, "schema.sql");
    const schemaSql = fs.readFileSync(schemaPath, "utf8");

    await connection.query(schemaSql);

    // CREATE TABLE IF NOT EXISTS does not update databases created from older schemas.
    // Add the book metadata and bulk student fields to existing installations.
    const bookColumns = [
      ["volume", "VARCHAR(50) NULL"],
      ["publication_place", "VARCHAR(150) NULL"],
      ["publication_year", "SMALLINT NULL"],
      ["binding", "VARCHAR(100) NULL"],
      ["pages", "VARCHAR(50) NULL"],
      ["price", "DECIMAL(12,2) NULL"],
      ["bill_details", "TEXT NULL"],
      ["source", "VARCHAR(150) NULL"],
      ["call_number", "VARCHAR(100) NULL"],
      ["acc_no", "VARCHAR(30) NULL"],
      ["remark", "TEXT NULL"],
    ];
    for (const [column, definition] of bookColumns) {
      const [rows] = await connection.query(
        "SELECT COUNT(*) AS count FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'books' AND COLUMN_NAME = ?",
        [env.db.database, column],
      );
      if (!rows[0].count) await connection.query(`ALTER TABLE books ADD COLUMN ${column} ${definition}`);
    }
    await connection.query("ALTER TABLE books MODIFY COLUMN acc_no VARCHAR(30) NULL");
    const [isbnColumns] = await connection.query(
      "SELECT IS_NULLABLE FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'books' AND COLUMN_NAME = 'isbn'",
      [env.db.database],
    );
    if (isbnColumns[0]?.IS_NULLABLE === "NO") await connection.query("ALTER TABLE books MODIFY COLUMN isbn VARCHAR(30) NULL");
    const [indexes] = await connection.query(
      "SELECT COUNT(*) AS count FROM INFORMATION_SCHEMA.STATISTICS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'books' AND INDEX_NAME = 'uq_books_acc_no'",
      [env.db.database],
    );
    if (!indexes[0].count) await connection.query("ALTER TABLE books ADD UNIQUE INDEX uq_books_acc_no (acc_no)");

    const userColumns = [
      ["registration_no", "VARCHAR(100) NULL"],
      ["session", "VARCHAR(100) NULL"],
      ["department", "VARCHAR(100) NULL"],
    ];
    for (const [column, definition] of userColumns) {
      const [rows] = await connection.query(
        "SELECT COUNT(*) AS count FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'users' AND COLUMN_NAME = ?",
        [env.db.database, column],
      );
      if (!rows[0].count) await connection.query(`ALTER TABLE users ADD COLUMN ${column} ${definition}`);
    }
    const [registrationIndex] = await connection.query(
      "SELECT COUNT(*) AS count FROM INFORMATION_SCHEMA.STATISTICS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'users' AND INDEX_NAME = 'users_registration_no_unique'",
      [env.db.database],
    );
    if (!registrationIndex[0].count) {
      const [existingRegistrationIndexes] = await connection.query(
        "SELECT COUNT(*) AS count FROM INFORMATION_SCHEMA.STATISTICS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'users' AND COLUMN_NAME = 'registration_no' AND NON_UNIQUE = 0",
        [env.db.database],
      );
      if (!existingRegistrationIndexes[0].count) {
        await connection.query("ALTER TABLE users ADD UNIQUE INDEX users_registration_no_unique (registration_no)");
      }
    }

    logger.info("Migration completed successfully. All tables are ready.");
  } catch (error) {
    logger.error("Migration failed:", error.message);
    process.exitCode = 1;
  } finally {
    await connection.end();
  }
}

migrate();
