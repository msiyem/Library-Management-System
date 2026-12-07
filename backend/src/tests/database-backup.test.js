const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");

process.env.JWT_SECRET ||= "database-backup-tests-only-secret";
const { buildBackupFilename, buildDumpArgs, cleanupTemporaryBackup } = require("../services/database-backup.service");

test("backup command requests the complete database structure and data without a shell password argument", () => {
  const args = buildDumpArgs("iict_library");
  for (const flag of ["--single-transaction", "--routines", "--events", "--triggers", "--hex-blob", "--databases", "iict_library"]) {
    assert.ok(args.includes(flag), `missing mysqldump argument: ${flag}`);
  }
  assert.equal(args.includes("--password"), false);
  assert.equal(args.some((arg) => arg.toLowerCase().includes("password=")), false);
});

test("backup attachment names are generated safely and uniquely", () => {
  const timestamp = new Date("2026-12-07T08:13:28.000Z");
  const first = buildBackupFilename(timestamp);
  const second = buildBackupFilename(timestamp);
  assert.match(first, /^iict_library_backup_2026-12-07_08-13-28_[a-f0-9]{16}\.sql\.gz$/);
  assert.notEqual(first, second);
  assert.equal(path.basename(first), first);
  assert.ok(!first.includes(".."));
});

test("temporary backup cleanup removes only its unique temporary directory", async () => {
  const temporaryDirectory = await fs.promises.mkdtemp(path.join(os.tmpdir(), "iict-library-backup-test-"));
  const filePath = path.join(temporaryDirectory, "test.sql.gz");
  await fs.promises.writeFile(filePath, "private test data");

  await cleanupTemporaryBackup({ temporaryDirectory });
  await assert.rejects(fs.promises.access(temporaryDirectory));
});
