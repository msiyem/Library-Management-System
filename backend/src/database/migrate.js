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

    logger.info("Migration completed successfully. All tables are ready.");
  } catch (error) {
    logger.error("Migration failed:", error.message);
    process.exitCode = 1;
  } finally {
    await connection.end();
  }
}

migrate();
