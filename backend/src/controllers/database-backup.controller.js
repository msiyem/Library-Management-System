const fs = require("fs");
const { pipeline } = require("stream");
const ApiError = require("../utils/ApiError");
const backupService = require("../services/database-backup.service");

async function createDatabaseBackup(req, res, next) {
  const abortController = new AbortController();
  let backup;
  let responseClosed = false;
  let cleanupStarted = false;

  const cleanup = async () => {
    if (!backup || cleanupStarted) return;
    cleanupStarted = true;
    try { await backupService.cleanupTemporaryBackup(backup); }
    catch (error) { console.error("Could not remove temporary database backup:", error.message); }
  };

  res.once("close", () => {
    if (!res.writableEnded) {
      responseClosed = true;
      abortController.abort();
      void cleanup();
    }
  });

  try {
    backup = await backupService.createTemporaryBackup(abortController.signal);
    if (responseClosed || res.destroyed) {
      await cleanup();
      return;
    }

    res.status(200);
    res.set({
      "Content-Type": "application/gzip",
      "Content-Disposition": `attachment; filename="${backup.filename}"`,
      "Content-Length": String(backup.fileSize),
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    });

    const fileStream = fs.createReadStream(backup.filePath);
    pipeline(fileStream, res, (error) => {
      void cleanup();
      if (!error) return;
      if (res.headersSent) {
        if (!res.destroyed) res.destroy(error);
        return;
      }
      next(ApiError.internal("Could not stream the generated database backup."));
    });
  } catch (error) {
    await cleanup();
    if (!responseClosed && !res.destroyed) next(error);
  }
}

module.exports = { createDatabaseBackup };
