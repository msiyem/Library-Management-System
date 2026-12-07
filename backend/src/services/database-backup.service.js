const fs = require("fs");
const path = require("path");
const { randomBytes } = require("crypto");
const { spawn } = require("child_process");
const { createGzip } = require("zlib");
const { pipeline } = require("stream/promises");
const pool = require("../config/db");
const env = require("../config/env");
const ApiError = require("../utils/ApiError");

const BACKUP_DIR = path.resolve(__dirname, "..", "..", "storage", "database-backups");
const BACKUP_LOCK_NAME = "iict_library_database_backup";
const SAFE_BACKUP_NAME = /^iict_library_backup_\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}_\d+_[a-f0-9]{16}\.sql\.gz$/;
let localBackupInProgress = false;

function isSafeBackupFilename(filename) {
  return typeof filename === "string" && SAFE_BACKUP_NAME.test(filename) && path.basename(filename) === filename;
}

function asPublicBackup(row) {
  return {
    id: Number(row.id),
    filename: row.status === "success" ? row.filename : null,
    databaseName: row.database_name,
    fileSize: Number(row.file_size || 0),
    status: row.status,
    failureMessage: row.status === "failed" ? row.failure_message : null,
    createdAt: row.created_at,
    finishedAt: row.finished_at,
  };
}

function storagePath(filename) {
  if (!isSafeBackupFilename(filename)) {
    throw ApiError.badRequest("Invalid backup file reference.");
  }
  const fullPath = path.resolve(BACKUP_DIR, filename);
  if (path.dirname(fullPath) !== BACKUP_DIR) throw ApiError.badRequest("Invalid backup file reference.");
  return fullPath;
}

async function findDumpExecutable() {
  if (env.mysqldumpPath) return env.mysqldumpPath;
  const executableNames = process.platform === "win32" ? ["mysqldump.exe", "mysqldump"] : ["mysqldump"];
  const candidates = [];
  for (const directory of (process.env.PATH || "").split(path.delimiter).filter(Boolean)) {
    for (const name of executableNames) candidates.push(path.join(directory, name));
  }
  if (process.platform === "win32") {
    candidates.push(
      "C:\\xampp\\mysql\\bin\\mysqldump.exe",
      "C:\\Program Files\\MySQL\\MySQL Server 9.0\\bin\\mysqldump.exe",
      "C:\\Program Files\\MySQL\\MySQL Server 8.4\\bin\\mysqldump.exe",
      "C:\\Program Files\\MySQL\\MySQL Server 8.0\\bin\\mysqldump.exe",
      "C:\\Program Files\\MariaDB 11.4\\bin\\mysqldump.exe",
    );
  } else {
    candidates.push("/usr/bin/mysqldump", "/usr/local/bin/mysqldump", "/opt/homebrew/bin/mysqldump");
  }
  for (const candidate of candidates) {
    try { await fs.promises.access(candidate, process.platform === "win32" ? fs.constants.F_OK : fs.constants.X_OK); return candidate; } catch (_) { /* try next location */ }
  }
  return process.platform === "win32" ? "mysqldump.exe" : "mysqldump";
}

function buildDumpArgs(database) {
  return [
    "--host", env.db.host,
    "--port", String(env.db.port),
    "--user", env.db.user,
    "--single-transaction",
    "--routines",
    "--events",
    "--triggers",
    "--hex-blob",
    "--default-character-set=utf8mb4",
    ...(env.db.ssl ? ["--ssl"] : []),
    "--databases", database,
  ];
}

async function runDump(database, outputPath) {
  const executable = await findDumpExecutable();
  let child;
  let timedOut = false;
  let timeout;
  try {
    child = spawn(executable, buildDumpArgs(database), {
      shell: false,
      windowsHide: true,
      stdio: ["ignore", "pipe", "ignore"],
      env: (() => {
        const childEnvironment = { ...process.env, MYSQL_PWD: env.db.password };
        for (const secretName of ["DB_PASSWORD", "JWT_SECRET", "CLOUDINARY_API_SECRET", "SEED_LIBRARIAN_PASSWORD", "SEED_STUDENT_PASSWORD"]) delete childEnvironment[secretName];
        return childEnvironment;
      })(),
    });
  } catch (error) {
    if (error.code === "ENOENT") throw new Error("mysqldump was not found. Install MySQL client tools or set MYSQLDUMP_PATH to mysqldump.exe.");
    throw new Error("Could not start mysqldump. Check MYSQLDUMP_PATH and its permissions.");
  }

  const processResult = new Promise((resolve, reject) => {
    child.once("error", (error) => {
      if (error.code === "ENOENT") reject(new Error("mysqldump was not found. Install MySQL client tools or set MYSQLDUMP_PATH to mysqldump.exe."));
      else reject(new Error("Could not start mysqldump. Check MYSQLDUMP_PATH and its permissions."));
    });
    child.once("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`mysqldump failed with exit code ${code === null ? "unknown" : code}. Verify database access and MySQL client compatibility.`));
    });
  });
  const outputResult = pipeline(child.stdout, createGzip(), fs.createWriteStream(outputPath, { flags: "wx", mode: 0o600 }));
  const timeoutResult = new Promise((_, reject) => {
    timeout = setTimeout(() => {
      timedOut = true;
      child.kill();
      reject(new Error("Database backup timed out. Increase DATABASE_BACKUP_TIMEOUT_MS if your database is large."));
    }, env.databaseBackupTimeoutMs);
  });
  try {
    await Promise.race([Promise.all([processResult, outputResult]), timeoutResult]);
  } catch (error) {
    if (child && !child.killed) child.kill();
    await Promise.allSettled([processResult, outputResult]);
    if (timedOut) throw new Error("Database backup timed out. Increase DATABASE_BACKUP_TIMEOUT_MS if your database is large.");
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

async function removeStaleBackups() {
  await fs.promises.mkdir(BACKUP_DIR, { recursive: true, mode: 0o700 });
  const staleBefore = new Date(Date.now() - env.databaseBackupTimeoutMs - 5 * 60 * 1000);
  const [staleRows] = await pool.query(
    "SELECT id, filename FROM database_backups WHERE status = 'running' AND created_at < ?",
    [staleBefore],
  );
  for (const row of staleRows) {
    if (row.filename) {
      try { await fs.promises.rm(storagePath(row.filename), { force: true }); } catch (_) { /* stale metadata still needs repair */ }
    }
    await pool.query(
      "UPDATE database_backups SET status = 'failed', filename = NULL, file_size = 0, failure_message = 'Backup process did not complete.', finished_at = NOW() WHERE id = ? AND status = 'running'",
      [row.id],
    );
  }

  const [staleDeletes] = await pool.query(
    "SELECT id, filename FROM database_backups WHERE status = 'deleting' AND created_at < ? AND active_downloads = 0",
    [staleBefore],
  );
  for (const row of staleDeletes) {
    if (row.filename) {
      try { await fs.promises.rm(storagePath(row.filename), { force: true }); } catch (_) { /* deletion retry is best effort */ }
    }
    await pool.query("DELETE FROM database_backups WHERE id = ? AND status = 'deleting' AND active_downloads = 0", [row.id]);
  }

  const [successfulRows] = await pool.query("SELECT id, filename FROM database_backups WHERE status = 'success'");
  for (const row of successfulRows) {
    try {
      const stat = await fs.promises.lstat(storagePath(row.filename));
      if (stat.isFile() && stat.size > 0) continue;
    } catch (_) { /* convert missing/unreadable files to a visible failed history row */ }
    await pool.query(
      "UPDATE database_backups SET status = 'failed', filename = NULL, file_size = 0, failure_message = 'Backup file is missing from storage.', finished_at = NOW() WHERE id = ? AND status = 'success'",
      [row.id],
    );
  }

  // Files without successful metadata are intentionally ignored and never exposed or deleted.
}

async function listBackups() {
  await removeStaleBackups();
  const [[summary]] = await pool.query(
    `SELECT COUNT(*) AS totalBackups, COALESCE(SUM(file_size), 0) AS totalBytes,
            MAX(finished_at) AS latestSuccessfulAt
     FROM database_backups WHERE status = 'success'`,
  );
  const [rows] = await pool.query(
    `SELECT id, filename, database_name, file_size, status, failure_message, created_at, finished_at
     FROM database_backups ORDER BY id DESC`,
  );
  return {
    databaseName: env.db.database,
    summary: {
      totalBackups: Number(summary.totalBackups),
      totalBytes: Number(summary.totalBytes),
      latestSuccessfulAt: summary.latestSuccessfulAt,
    },
    backups: rows.map(asPublicBackup),
  };
}

async function createBackup(createdBy) {
  if (localBackupInProgress) throw ApiError.conflict("A database backup is already running.");
  localBackupInProgress = true;
  let connection;
  let backupId;
  let filename;
  let outputPath;
  let lockAcquired = false;
  try {
    await fs.promises.mkdir(BACKUP_DIR, { recursive: true, mode: 0o700 });
    connection = await pool.getConnection();
    const [[lock]] = await connection.query("SELECT GET_LOCK(?, 0) AS acquired", [BACKUP_LOCK_NAME]);
    if (Number(lock.acquired) !== 1) throw ApiError.conflict("A database backup is already running.");
    lockAcquired = true;
    const [insert] = await connection.query(
      "INSERT INTO database_backups (database_name, status, created_by) VALUES (?, 'running', ?)",
      [env.db.database, createdBy],
    );
    backupId = Number(insert.insertId);
    const stamp = new Date().toISOString().replace(/:/g, "-").replace(/\.\d{3}Z$/, "Z").replace("T", "_").replace(/Z$/, "");
    filename = `iict_library_backup_${stamp}_${backupId}_${randomBytes(8).toString("hex")}.sql.gz`;
    outputPath = storagePath(filename);
    await connection.query("UPDATE database_backups SET filename = ? WHERE id = ?", [filename, backupId]);

    await runDump(env.db.database, outputPath);
    const stat = await fs.promises.lstat(outputPath);
    if (!stat.isFile() || stat.size <= 0) throw new Error("mysqldump completed without producing a non-empty backup file.");
    await connection.query(
      "UPDATE database_backups SET status = 'success', file_size = ?, created_at = NOW(), finished_at = NOW(), failure_message = NULL WHERE id = ? AND status = 'running'",
      [stat.size, backupId],
    );
    const [rows] = await connection.query(
      "SELECT id, filename, database_name, file_size, status, failure_message, created_at, finished_at FROM database_backups WHERE id = ?",
      [backupId],
    );
    return asPublicBackup(rows[0]);
  } catch (error) {
    if (outputPath) {
      try { await fs.promises.rm(outputPath, { force: true }); } catch (_) { /* cleanup is best effort */ }
    }
    if (backupId && connection) {
      const failureMessage = error.message.startsWith("mysqldump was not found")
        ? error.message
        : error.message.startsWith("Database backup timed out")
          ? error.message
          : "Backup failed. Verify MySQL client configuration and database permissions.";
      try {
        await connection.query(
          "UPDATE database_backups SET status = 'failed', filename = NULL, file_size = 0, failure_message = ?, finished_at = NOW() WHERE id = ? AND status = 'running'",
          [failureMessage, backupId],
        );
      } catch (_) { /* preserve original sanitized failure */ }
    }
    throw error instanceof ApiError ? error : ApiError.internal(error.message.startsWith("mysqldump was not found") || error.message.startsWith("Database backup timed out") ? error.message : "Backup failed. Verify MySQL client configuration and database permissions.");
  } finally {
    if (lockAcquired && connection) {
      try { await connection.query("SELECT RELEASE_LOCK(?)", [BACKUP_LOCK_NAME]); } catch (_) { /* connection close releases named lock */ }
    }
    if (connection) connection.release();
    localBackupInProgress = false;
  }
}

async function beginDownload(id) {
  const [rows] = await pool.query("SELECT id, filename, status FROM database_backups WHERE id = ?", [id]);
  const backup = rows[0];
  if (!backup || backup.status !== "success" || !backup.filename) throw ApiError.notFound("Successful backup not found.");
  const fullPath = storagePath(backup.filename);
  const [claim] = await pool.query("UPDATE database_backups SET active_downloads = active_downloads + 1 WHERE id = ? AND status = 'success' AND filename = ?", [id, backup.filename]);
  if (!claim.affectedRows) throw ApiError.conflict("This backup is not available for download.");
  try {
    const stat = await fs.promises.lstat(fullPath);
    if (!stat.isFile() || stat.size <= 0) throw ApiError.notFound("Backup file is missing from storage.");
    return { filename: backup.filename, filePath: fullPath };
  } catch (error) {
    await pool.query("UPDATE database_backups SET active_downloads = GREATEST(active_downloads - 1, 0), status = 'failed', filename = NULL, file_size = 0, failure_message = 'Backup file is missing from storage.' WHERE id = ?", [id]);
    if (error instanceof ApiError) throw error;
    throw ApiError.notFound("Backup file is missing from storage.");
  }
}

async function endDownload(id) {
  await pool.query("UPDATE database_backups SET active_downloads = GREATEST(active_downloads - 1, 0) WHERE id = ?", [id]);
}

async function deleteBackup(id) {
  const connection = await pool.getConnection();
  let backup;
  try {
    await connection.beginTransaction();
    const [rows] = await connection.query("SELECT id, filename, status, active_downloads FROM database_backups WHERE id = ? FOR UPDATE", [id]);
    backup = rows[0];
    if (!backup) throw ApiError.notFound("Backup not found.");
    if (backup.status === "running" || backup.status === "deleting") throw ApiError.conflict("A backup that is being generated cannot be deleted.");
    if (Number(backup.active_downloads) > 0) throw ApiError.conflict("This backup is currently being downloaded. Try again after the download finishes.");
    await connection.query("UPDATE database_backups SET status = 'deleting' WHERE id = ?", [id]);
    await connection.commit();
  } catch (error) {
    try { await connection.rollback(); } catch (_) { /* transaction not active */ }
    connection.release();
    throw error;
  }

  try {
    if (backup.filename) await fs.promises.rm(storagePath(backup.filename), { force: true });
    await connection.query("DELETE FROM database_backups WHERE id = ? AND status = 'deleting'", [id]);
  } catch (error) {
    try {
      await connection.query("UPDATE database_backups SET status = ?, failure_message = ? WHERE id = ? AND status = 'deleting'", [backup.status, "Backup file cleanup could not be completed.", id]);
    } catch (_) { /* leave deleting state for safe retry/reconciliation */ }
    throw ApiError.internal("Could not delete the backup file. Try again or contact the system administrator.");
  } finally {
    connection.release();
  }
}

module.exports = { BACKUP_DIR, buildDumpArgs, isSafeBackupFilename, createBackup, listBackups, beginDownload, endDownload, deleteBackup };
