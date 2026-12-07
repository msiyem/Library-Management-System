const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawn } = require("child_process");
const { createGzip } = require("zlib");
const { pipeline } = require("stream/promises");
const { randomBytes } = require("crypto");
const env = require("../config/env");
const ApiError = require("../utils/ApiError");

const BUNDLED_MYSQLDUMP_PATH = path.resolve(__dirname, "../../vendor/mysql-client/bin/mysqldump");
const BUNDLED_MYSQL_LIBRARY_PATHS = [
  path.resolve(__dirname, "../../vendor/mysql-client/lib"),
  path.resolve(__dirname, "../../vendor/mysql-client/lib/private"),
].join(path.delimiter);

let localBackupInProgress = false;

function buildBackupFilename(date = new Date()) {
  const stamp = date.toISOString().replace(/:/g, "-").replace(/\.\d{3}Z$/, "Z").replace("T", "_").replace(/Z$/, "");
  return `iict_library_backup_${stamp}_${randomBytes(8).toString("hex")}.sql.gz`;
}

function buildDumpArgs(database) {
  return [
    "--host", env.db.host,
    "--port", String(env.db.port),
    "--user", env.db.user,
    "--routines",
    "--events",
    "--triggers",
    "--hex-blob",
    "--default-character-set=utf8mb4",
    ...(env.db.ssl ? ["--ssl-mode=REQUIRED"] : []),
    "--databases", database,
    // TiDB Cloud Serverless supports SAVEPOINT, but the bundled mysqldump's
    // --single-transaction dump flow can lose its internal savepoint. TiDB
    // table locks are disabled by default, so avoid both transaction and locks.
    "--skip-lock-tables",
  ];
}

async function findDumpExecutable() {
  const names = process.platform === "win32" ? ["mysqldump.exe", "mysqldump"] : ["mysqldump"];
  const candidates = [];
  if (env.mysqldumpPath) candidates.push(env.mysqldumpPath);
  if (process.platform === "linux") candidates.push(BUNDLED_MYSQLDUMP_PATH);
  for (const directory of (process.env.PATH || "").split(path.delimiter).filter(Boolean)) {
    for (const name of names) candidates.push(path.join(directory, name));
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

  for (const candidate of [...new Set(candidates)]) {
    try {
      await fs.promises.access(candidate, process.platform === "win32" ? fs.constants.F_OK : fs.constants.X_OK);
      return candidate;
    } catch (_) { /* continue through configured path, PATH, and platform defaults */ }
  }
  throw new Error(process.platform === "win32"
    ? "mysqldump was not found. Install MySQL client tools or set MYSQLDUMP_PATH to the full mysqldump.exe path."
    : "mysqldump was not found. Install the MySQL client tools or set MYSQLDUMP_PATH to the mysqldump executable.");
}

function childEnvironment() {
  const allowed = new Set(["path", "systemroot", "windir", "temp", "tmp", "home", "lang", "lc_all"]);
  const result = Object.fromEntries(Object.entries(process.env).filter(([key]) => allowed.has(key.toLowerCase())));
  result.MYSQL_PWD = env.db.password;
  if (process.platform === "linux" && fs.existsSync(BUNDLED_MYSQLDUMP_PATH)) {
    result.LD_LIBRARY_PATH = [BUNDLED_MYSQL_LIBRARY_PATHS, result.LD_LIBRARY_PATH].filter(Boolean).join(path.delimiter);
  }
  return result;
}

function getBundledDumpExecutable() {
  return BUNDLED_MYSQLDUMP_PATH;
}

async function runDump(database, outputPath, signal) {
  if (signal?.aborted) throw new Error("Backup download was interrupted.");
  const executable = await findDumpExecutable();
  let child;
  try {
    child = spawn(executable, buildDumpArgs(database), {
      shell: false,
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"],
      env: childEnvironment(),
    });
  } catch (_) {
    throw new Error("Could not start mysqldump. Check MYSQLDUMP_PATH and executable permissions.");
  }

  const processResult = new Promise((resolve, reject) => {
    let stderr = "";
    child.stderr.setEncoding("utf8");
    child.stderr.on("data", (chunk) => {
      // Keep diagnostic output bounded; mysqldump may emit a lot of warnings.
      stderr = (stderr + chunk).slice(-4000);
    });
    child.once("error", (error) => {
      if (error.code === "ENOENT") reject(new Error("mysqldump was not found. Install MySQL client tools or configure MYSQLDUMP_PATH."));
      else reject(new Error("Could not start mysqldump. Check MYSQLDUMP_PATH and executable permissions."));
    });
    child.once("close", (code) => {
      if (code === 0) resolve();
      else {
        const detail = stderr.trim();
        console.error("Database backup mysqldump error:", detail || "No error output was provided.");
        reject(new Error(`mysqldump failed with exit code ${code === null ? "unknown" : code}. Check the backend logs for the MySQL error.`));
      }
    });
  });
  const outputResult = pipeline(child.stdout, createGzip(), fs.createWriteStream(outputPath, { flags: "wx", mode: 0o600 }));
  let timeout;
  let abortListener;
  const timeoutResult = new Promise((_, reject) => {
    timeout = setTimeout(() => {
      child.kill();
      reject(new Error("Database backup timed out. Increase DATABASE_BACKUP_TIMEOUT_MS if the database is large."));
    }, env.databaseBackupTimeoutMs);
  });
  const abortResult = new Promise((_, reject) => {
    if (!signal) return;
    abortListener = () => {
      child.kill();
      reject(new Error("Backup download was interrupted."));
    };
    signal.addEventListener("abort", abortListener, { once: true });
    if (signal.aborted) abortListener();
  });

  try {
    await Promise.race([Promise.all([processResult, outputResult]), timeoutResult, abortResult]);
  } catch (error) {
    if (!child.killed) child.kill();
    await Promise.allSettled([processResult, outputResult]);
    throw error;
  } finally {
    clearTimeout(timeout);
    if (abortListener) signal.removeEventListener("abort", abortListener);
  }
}

async function cleanupTemporaryBackup(backup) {
  if (!backup?.temporaryDirectory) return;
  await fs.promises.rm(backup.temporaryDirectory, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
}

async function createTemporaryBackup(signal) {
  if (localBackupInProgress) throw ApiError.conflict("A database backup is already being generated. Try again shortly.");
  localBackupInProgress = true;
  let temporaryDirectory;
  try {
    temporaryDirectory = await fs.promises.mkdtemp(path.join(os.tmpdir(), "iict-library-backup-"));
    const filename = buildBackupFilename();
    const filePath = path.join(temporaryDirectory, filename);
    await runDump(env.db.database, filePath, signal);
    const stat = await fs.promises.stat(filePath);
    if (!stat.isFile() || stat.size <= 0) throw new Error("mysqldump produced an empty backup file.");
    return { temporaryDirectory, filePath, filename, fileSize: stat.size };
  } catch (error) {
    if (temporaryDirectory) {
      try { await fs.promises.rm(temporaryDirectory, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 }); } catch (_) { /* best-effort cleanup after a failed dump */ }
    }
    if (error instanceof ApiError) throw error;
    const message = error.message.startsWith("mysqldump was not found")
      || error.message.startsWith("Could not start mysqldump")
      || error.message.startsWith("Database backup timed out")
      || error.message.startsWith("Backup download was interrupted")
      || error.message.startsWith("mysqldump failed")
      ? error.message
      : "Backup failed. Verify MySQL client configuration and database permissions.";
    throw ApiError.internal(message);
  } finally {
    localBackupInProgress = false;
  }
}

module.exports = { buildBackupFilename, buildDumpArgs, findDumpExecutable, getBundledDumpExecutable, createTemporaryBackup, cleanupTemporaryBackup };
