const ApiError = require("../utils/ApiError");
const { sendResponse } = require("../utils/ApiResponse");
const backupService = require("../services/database-backup.service");

async function listDatabaseBackups(req, res, next) {
  try {
    sendResponse(res, 200, await backupService.listBackups(), "Database backup history fetched successfully.");
  } catch (error) { next(error); }
}

async function createDatabaseBackup(req, res, next) {
  try {
    const backup = await backupService.createBackup(req.user.id);
    sendResponse(res, 201, backup, "Database backup completed successfully.");
  } catch (error) { next(error); }
}

async function downloadDatabaseBackup(req, res, next) {
  let download;
  let released = false;
  const releaseDownload = async () => {
    if (!download || released) return;
    released = true;
    try { await backupService.endDownload(Number(req.params.id)); }
    catch (error) { console.error("Could not release database backup download lock:", error.message); }
  };
  try {
    download = await backupService.beginDownload(Number(req.params.id));
    res.once("finish", releaseDownload);
    res.once("close", releaseDownload);
    res.download(download.filePath, download.filename, (error) => {
      if (error) {
        void releaseDownload();
        if (res.headersSent) res.destroy(error);
        else next(ApiError.internal("Could not download this backup file."));
      }
    });
  } catch (error) { next(error); }
}

async function deleteDatabaseBackup(req, res, next) {
  try {
    await backupService.deleteBackup(Number(req.params.id));
    sendResponse(res, 200, null, "Database backup deleted successfully.");
  } catch (error) { next(error); }
}

module.exports = { listDatabaseBackups, createDatabaseBackup, downloadDatabaseBackup, deleteDatabaseBackup };
