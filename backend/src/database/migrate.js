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

    // Earlier deployments used acc_no and a reduced copy table. Adapt that table
    // in place so existing accession numbers and copy IDs are preserved.
    const [copyColumnRows] = await connection.query(
      "SELECT COLUMN_NAME, COLUMN_TYPE FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'book_copies'",
      [env.db.database],
    );
    const copyColumns = new Set(copyColumnRows.map((row) => row.COLUMN_NAME));
    if (!copyColumns.has("accession_number")) {
      if (copyColumns.has("acc_no")) {
        await connection.query("ALTER TABLE book_copies CHANGE COLUMN acc_no accession_number VARCHAR(30) NULL");
      } else {
        await connection.query("ALTER TABLE book_copies ADD COLUMN accession_number VARCHAR(30) NULL AFTER book_id");
      }
    }
    const copyMetadataColumns = [
      ["shelf_number", "VARCHAR(50) NULL"],
      ["acquisition_date", "DATE NULL"],
      ["remarks", "TEXT NULL"],
    ];
    for (const [column, definition] of copyMetadataColumns) {
      if (!copyColumns.has(column)) await connection.query(`ALTER TABLE book_copies ADD COLUMN \`${column}\` ${definition}`);
    }
    const statusColumn = copyColumnRows.find((row) => row.COLUMN_NAME === "status");
    if (statusColumn?.COLUMN_TYPE.startsWith("enum(")) {
      const existingStatuses = [...statusColumn.COLUMN_TYPE.matchAll(/'((?:[^']|'')*)'/g)].map((match) => match[1].replace(/''/g, "'"));
      const expandedStatuses = [...new Set([...existingStatuses, "available", "issued", "borrowed", "lost", "damaged", "maintenance", "archived"])];
      const enumSql = expandedStatuses.map((value) => `'${value.replace(/'/g, "''")}'`).join(",");
      await connection.query(`ALTER TABLE book_copies MODIFY COLUMN status ENUM(${enumSql}) NOT NULL DEFAULT 'available'`);
      if (expandedStatuses.includes("issued")) {
        await connection.query("UPDATE book_copies SET status = 'borrowed' WHERE status = 'issued'");
      }
      const normalizedStatuses = expandedStatuses.filter((value) => value !== "issued");
      const normalizedEnumSql = normalizedStatuses.map((value) => `'${value.replace(/'/g, "''")}'`).join(",");
      await connection.query(`ALTER TABLE book_copies MODIFY COLUMN status ENUM(${normalizedEnumSql}) NOT NULL DEFAULT 'available'`);
    }

    // Preserve old book-level accession values, migrate each to an unnumbered
    // physical copy when possible, then remove the obsolete books column.
    await connection.query(`CREATE TABLE IF NOT EXISTS legacy_book_accessions (
      book_id INT NOT NULL PRIMARY KEY,
      accession_number VARCHAR(30) NOT NULL UNIQUE,
      migrated_copy_id INT NULL,
      preserved_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_legacy_accession_copy (migrated_copy_id)
    ) ENGINE=InnoDB`);
    const [oldAccNoColumn] = await connection.query(
      "SELECT COUNT(*) AS count FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'books' AND COLUMN_NAME = 'acc_no'",
      [env.db.database],
    );
    if (oldAccNoColumn[0].count) {
      await connection.query(`INSERT IGNORE INTO legacy_book_accessions (book_id, accession_number)
        SELECT id, acc_no FROM books WHERE acc_no IS NOT NULL AND TRIM(acc_no) <> ''`);
      const [legacyRows] = await connection.query("SELECT book_id, accession_number FROM legacy_book_accessions WHERE migrated_copy_id IS NULL ORDER BY book_id");
      for (const legacy of legacyRows) {
        const [[existing]] = await connection.query("SELECT id, book_id AS bookId FROM book_copies WHERE LOWER(accession_number) = LOWER(?) LIMIT 1", [legacy.accession_number]);
        if (existing) {
          if (Number(existing.bookId) === Number(legacy.book_id)) await connection.query("UPDATE legacy_book_accessions SET migrated_copy_id = ? WHERE book_id = ?", [existing.id, legacy.book_id]);
          continue;
        }
        const [[candidate]] = await connection.query("SELECT id FROM book_copies WHERE book_id = ? AND (accession_number IS NULL OR TRIM(accession_number) = '') ORDER BY id LIMIT 1", [legacy.book_id]);
        if (candidate) {
          await connection.query("UPDATE book_copies SET accession_number = ? WHERE id = ? AND (accession_number IS NULL OR TRIM(accession_number) = '')", [legacy.accession_number, candidate.id]);
          await connection.query("UPDATE legacy_book_accessions SET migrated_copy_id = ? WHERE book_id = ?", [candidate.id, legacy.book_id]);
        }
      }
      const [oldAccIndex] = await connection.query(
        "SELECT COUNT(*) AS count FROM INFORMATION_SCHEMA.STATISTICS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'books' AND INDEX_NAME = 'uq_books_acc_no'",
        [env.db.database],
      );
      if (oldAccIndex[0].count) await connection.query("ALTER TABLE books DROP INDEX uq_books_acc_no");
      await connection.query("ALTER TABLE books DROP COLUMN acc_no");
    }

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
      ["remark", "TEXT NULL"],
    ];
    for (const [column, definition] of bookColumns) {
      const [rows] = await connection.query(
        "SELECT COUNT(*) AS count FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'books' AND COLUMN_NAME = ?",
        [env.db.database, column],
      );
      if (!rows[0].count) await connection.query(`ALTER TABLE books ADD COLUMN ${column} ${definition}`);
    }
    const [legacyCopyColumns] = await connection.query(
      "SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'books' AND COLUMN_NAME IN ('legacy_untracked_copies', 'legacy_untracked_available_copies')",
      [env.db.database],
    );
    const existingLegacyCopyColumns = new Set(legacyCopyColumns.map((row) => row.COLUMN_NAME));
    if (!existingLegacyCopyColumns.has("legacy_untracked_copies")) {
      await connection.query("ALTER TABLE books ADD COLUMN legacy_untracked_copies INT NOT NULL DEFAULT 0");
      await connection.query("UPDATE books SET legacy_untracked_copies = total_copies");
    }
    if (!existingLegacyCopyColumns.has("legacy_untracked_available_copies")) {
      await connection.query("ALTER TABLE books ADD COLUMN legacy_untracked_available_copies INT NOT NULL DEFAULT 0");
      await connection.query("UPDATE books SET legacy_untracked_available_copies = available_copies");
    }
    const [isbnColumns] = await connection.query(
      "SELECT IS_NULLABLE FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'books' AND COLUMN_NAME = 'isbn'",
      [env.db.database],
    );
    if (isbnColumns[0]?.IS_NULLABLE === "NO") await connection.query("ALTER TABLE books MODIFY COLUMN isbn VARCHAR(30) NULL");
    // Editions are stored as ordinal numbers in the current schema. Older installs
    // may contain labels such as "2nd"; extract the numeric prefix before casting
    // so strict SQL modes do not reject the suffix as a truncated integer.
    const [editionColumns] = await connection.query(
      "SELECT DATA_TYPE FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'books' AND COLUMN_NAME = 'edition'",
      [env.db.database],
    );
    if (editionColumns[0] && editionColumns[0].DATA_TYPE !== "int") {
      await connection.query(`UPDATE books
        SET edition = CAST(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(LOWER(TRIM(edition)), ' edition', ''), 'st', ''), 'nd', ''), 'rd', ''), 'th', '') AS UNSIGNED)
        WHERE edition IS NOT NULL AND LOWER(TRIM(edition)) REGEXP '^[0-9]+(st|nd|rd|th)?( edition)?$'`);
      await connection.query("UPDATE books SET edition = NULL WHERE edition IS NOT NULL AND LOWER(TRIM(edition)) NOT REGEXP '^[0-9]+(st|nd|rd|th)?( edition)?$'");
      await connection.query("ALTER TABLE books MODIFY COLUMN edition INT UNSIGNED NULL");
    }

    // ISBN alone is not a book identity: different editions may share it.
    const [uniqueIsbnIndexes] = await connection.query(
      `SELECT INDEX_NAME
       FROM INFORMATION_SCHEMA.STATISTICS
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'books' AND NON_UNIQUE = 0
       GROUP BY INDEX_NAME
       HAVING COUNT(*) = 1 AND SUM(COLUMN_NAME = 'isbn') = 1`,
      [env.db.database],
    );
    for (const { INDEX_NAME: indexName } of uniqueIsbnIndexes) {
      const safeIndexName = String(indexName).replace(/`/g, "``");
      await connection.query(`ALTER TABLE books DROP INDEX \`${safeIndexName}\``);
    }

    const userColumns = [
      ["registration_no", "VARCHAR(100) NULL"],
      ["session", "VARCHAR(100) NULL"],
      ["department", "VARCHAR(100) NULL"],
      ["is_active", "TINYINT(1) NOT NULL DEFAULT 1"],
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

    // Additive circulation/history improvements. Existing transaction due dates use the
    // 15-day period already presented by the legacy UI, anchored to issue_date.
    const additiveColumns = [
      ["books", "is_active", "TINYINT(1) NOT NULL DEFAULT 1"],
      ["borrow_transactions", "requested_date", "DATE NULL"],
      ["borrow_transactions", "due_date", "DATE NULL"],
      ["borrow_transactions", "book_copy_id", "INT NULL"],
      ["borrow_requests", "book_copy_id", "INT NULL"],
      ["borrow_requests", "rejection_reason", "VARCHAR(1000) NULL"],
    ];
    for (const [table, column, definition] of additiveColumns) {
      const [rows] = await connection.query(
        "SELECT COUNT(*) AS count FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?",
        [env.db.database, table, column],
      );
      if (!rows[0].count) await connection.query(`ALTER TABLE \`${table}\` ADD COLUMN \`${column}\` ${definition}`);
    }

    await connection.query("UPDATE borrow_transactions SET requested_date = issue_date WHERE requested_date IS NULL");
    await connection.query("ALTER TABLE borrow_transactions MODIFY COLUMN requested_date DATE NOT NULL");

    await connection.query("UPDATE borrow_transactions SET due_date = DATE_ADD(issue_date, INTERVAL 15 DAY) WHERE due_date IS NULL");
    await connection.query(`UPDATE books b
      LEFT JOIN (
        SELECT book_id, COUNT(*) AS total_copies, SUM(status = 'available') AS available_copies
        FROM book_copies WHERE status <> 'archived' GROUP BY book_id
      ) c ON c.book_id = b.id
      SET b.total_copies = COALESCE(c.total_copies, 0),
          b.available_copies = COALESCE(c.available_copies, 0)`);
    const [dueIndex] = await connection.query(
      "SELECT COUNT(*) AS count FROM INFORMATION_SCHEMA.STATISTICS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'borrow_transactions' AND INDEX_NAME = 'idx_borrow_due_date'",
      [env.db.database],
    );
    if (!dueIndex[0].count) await connection.query("ALTER TABLE borrow_transactions ADD INDEX idx_borrow_due_date (due_date, status)");
    await connection.query("ALTER TABLE borrow_transactions MODIFY COLUMN due_date DATE NOT NULL");

    const [copyIndexes] = await connection.query(
      "SELECT COUNT(*) AS count FROM INFORMATION_SCHEMA.STATISTICS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'book_copies' AND INDEX_NAME = 'uq_book_copies_id_book'",
      [env.db.database],
    );
    if (!copyIndexes[0].count) await connection.query("ALTER TABLE book_copies ADD UNIQUE INDEX uq_book_copies_id_book (id, book_id)");
    const [copyForeignKey] = await connection.query(
      "SELECT COUNT(*) AS count FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE WHERE CONSTRAINT_SCHEMA = ? AND TABLE_NAME = 'borrow_transactions' AND CONSTRAINT_NAME = 'fk_borrow_transactions_book_copy' AND COLUMN_NAME = 'book_copy_id' AND REFERENCED_TABLE_NAME = 'book_copies'",
      [env.db.database],
    );
    if (!copyForeignKey[0].count) {
      await connection.query(`ALTER TABLE borrow_transactions
        ADD CONSTRAINT fk_borrow_transactions_book_copy
        FOREIGN KEY (book_copy_id, book_id) REFERENCES book_copies(id, book_id) ON DELETE RESTRICT ON UPDATE CASCADE`);
    }
    const [requestCopyForeignKey] = await connection.query(
      "SELECT COUNT(*) AS count FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE WHERE CONSTRAINT_SCHEMA = ? AND TABLE_NAME = 'borrow_requests' AND CONSTRAINT_NAME = 'fk_borrow_requests_book_copy' AND COLUMN_NAME = 'book_copy_id' AND REFERENCED_TABLE_NAME = 'book_copies'",
      [env.db.database],
    );
    if (!requestCopyForeignKey[0].count) {
      await connection.query(`ALTER TABLE borrow_requests
        ADD CONSTRAINT fk_borrow_requests_book_copy
        FOREIGN KEY (book_copy_id, book_id) REFERENCES book_copies(id, book_id) ON DELETE RESTRICT ON UPDATE CASCADE`);
    }
    await connection.query("ALTER TABLE book_copies MODIFY COLUMN accession_number VARCHAR(30) NULL");

    await connection.query(`CREATE TABLE IF NOT EXISTS library_settings (
      id TINYINT UNSIGNED PRIMARY KEY,
      borrowing_period_days SMALLINT UNSIGNED NOT NULL DEFAULT 15,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB`);
    await connection.query("INSERT IGNORE INTO library_settings (id, borrowing_period_days) VALUES (1, 15)");

    await connection.query(`CREATE TABLE IF NOT EXISTS database_backups (
      id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      filename VARCHAR(255) NULL UNIQUE,
      database_name VARCHAR(128) NOT NULL,
      file_size BIGINT UNSIGNED NOT NULL DEFAULT 0,
      status ENUM('running', 'success', 'failed', 'deleting') NOT NULL DEFAULT 'running',
      failure_message VARCHAR(500) NULL,
      active_downloads INT UNSIGNED NOT NULL DEFAULT 0,
      created_by INT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      finished_at DATETIME NULL,
      FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
      INDEX idx_database_backups_created (created_at),
      INDEX idx_database_backups_status (status)
    ) ENGINE=InnoDB`);

    await connection.query("ALTER TABLE borrow_requests MODIFY COLUMN status ENUM('pending', 'accepted', 'rejected', 'cancelled') NOT NULL DEFAULT 'pending'");

    // Replace destructive/relationship-erasing FK actions in older installations.
    const restrictiveForeignKeys = [
      ["borrow_transactions", "book_id", "books", "id", "fk_borrow_transactions_book_id"],
      ["borrow_transactions", "student_id", "users", "id", "fk_borrow_transactions_student_id"],
      ["borrow_requests", "book_id", "books", "id", "fk_borrow_requests_book_id"],
      ["borrow_requests", "student_id", "users", "id", "fk_borrow_requests_student_id"],
      ["books", "author_id", "authors", "id", "fk_books_author_id"],
      ["books", "publisher_id", "publishers", "id", "fk_books_publisher_id"],
      ["books", "category_id", "categories", "id", "fk_books_category_id"],
    ];
    for (const [table, column, referencedTable, referencedColumn, fallbackName] of restrictiveForeignKeys) {
      const [foreignKeys] = await connection.query(
        `SELECT k.CONSTRAINT_NAME, r.DELETE_RULE
         FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE k
         JOIN INFORMATION_SCHEMA.REFERENTIAL_CONSTRAINTS r
           ON r.CONSTRAINT_SCHEMA = k.CONSTRAINT_SCHEMA AND r.CONSTRAINT_NAME = k.CONSTRAINT_NAME
         WHERE k.CONSTRAINT_SCHEMA = ? AND k.TABLE_NAME = ? AND k.COLUMN_NAME = ?
           AND k.REFERENCED_TABLE_NAME = ? AND k.REFERENCED_COLUMN_NAME = ?`,
        [env.db.database, table, column, referencedTable, referencedColumn],
      );
      if (foreignKeys.length === 0) {
        await connection.query(`ALTER TABLE \`${table}\` ADD CONSTRAINT \`${fallbackName}\` FOREIGN KEY (\`${column}\`) REFERENCES \`${referencedTable}\`(\`${referencedColumn}\`) ON DELETE RESTRICT ON UPDATE CASCADE`);
      }
      for (const fk of foreignKeys) {
        if (fk.DELETE_RULE !== "RESTRICT" && fk.DELETE_RULE !== "NO ACTION") {
          const name = String(fk.CONSTRAINT_NAME).replace(/`/g, "``");
          await connection.query(`ALTER TABLE \`${table}\` DROP FOREIGN KEY \`${name}\``);
          await connection.query(`ALTER TABLE \`${table}\` ADD CONSTRAINT \`${name}\` FOREIGN KEY (\`${column}\`) REFERENCES \`${referencedTable}\`(\`${referencedColumn}\`) ON DELETE RESTRICT ON UPDATE CASCADE`);
        }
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
