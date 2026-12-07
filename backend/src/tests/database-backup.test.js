const test = require("node:test");
const assert = require("node:assert/strict");

process.env.JWT_SECRET ||= "database-backup-tests-only-secret";
const { buildDumpArgs, isSafeBackupFilename } = require("../services/database-backup.service");

test("backup command requests the complete database structure and data without a shell password argument", () => {
  const args = buildDumpArgs("iict_library");
  for (const flag of ["--single-transaction", "--routines", "--events", "--triggers", "--hex-blob", "--databases", "iict_library"]) {
    assert.ok(args.includes(flag), `missing mysqldump argument: ${flag}`);
  }
  assert.equal(args.includes("--password"), false);
});

test("backup filenames are restricted to the generated basename pattern", () => {
  assert.equal(isSafeBackupFilename("iict_library_backup_2026-12-07_14-30-00_12_0123456789abcdef.sql.gz"), true);
  assert.equal(isSafeBackupFilename("../iict_library_backup_2026-12-07_14-30-00_12_0123456789abcdef.sql.gz"), false);
  assert.equal(isSafeBackupFilename("C:\\temp\\backup.sql.gz"), false);
  assert.equal(isSafeBackupFilename("unknown.sql.gz"), false);
});
