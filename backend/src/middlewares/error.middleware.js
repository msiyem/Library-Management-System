const ApiError = require("../utils/ApiError");
const logger = require("../config/logger");

function errorHandler(err, req, res, next) {
  if (err instanceof ApiError) {
    logger.error(err.message, err.details || "");
    return res.status(err.statusCode).json({
      success: false,
      statusCode: err.statusCode,
      message: err.message,
      details: err.details || undefined,
    });
  }

  // MySQL duplicate entry
  if (err.code === "ER_DUP_ENTRY") {
    logger.error("Duplicate entry:", err.sqlMessage);
    return res.status(409).json({
      success: false,
      statusCode: 409,
      message: /books\.isbn/i.test(err.sqlMessage || "")
        ? "A book with this ISBN already exists. Check the catalog or enter a different ISBN."
        : /uq_book_copies_accession_number/i.test(err.sqlMessage || "")
          ? "A physical copy with this accession number already exists."
          : /books\.uq_books_acc_no/i.test(err.sqlMessage || "")
          ? "A legacy book record with this accession number already exists."
          : "A record with this value already exists.",
    });
  }

  // Multer file size / type errors
  if (err.name === "MulterError") {
    logger.error("Upload error:", err.message);
    return res.status(400).json({
      success: false,
      statusCode: 400,
      message: err.message,
    });
  }

  logger.error("Unhandled error:", err);
  return res.status(500).json({
    success: false,
    statusCode: 500,
    message: "Something went wrong. Please try again later.",
  });
}

module.exports = { errorHandler };
