const ApiError = require("./ApiError");

async function assertAccessionNotReserved(connection, accessionNumber, exceptCopyId, bookId) {
  const [legacy] = await connection.query("SELECT book_id FROM legacy_book_accessions WHERE migrated_copy_id IS NULL AND LOWER(accession_number) = LOWER(?) LIMIT 1", [accessionNumber]);
  if (legacy.length) throw ApiError.conflict("This accession number is preserved from a legacy book record and cannot be reused.");
  if (exceptCopyId) {
    const [existing] = await connection.query("SELECT id FROM book_copies WHERE LOWER(accession_number) = LOWER(?) AND id <> ? LIMIT 1", [accessionNumber, exceptCopyId]);
    if (existing.length) throw ApiError.conflict("This accession number is already assigned to another physical copy.");
    return;
  }
  const [existing] = await connection.query("SELECT id FROM book_copies WHERE LOWER(accession_number) = LOWER(?) LIMIT 1", [accessionNumber]);
  if (existing.length) throw ApiError.conflict("This accession number is already assigned to a physical copy.");
}

async function insertBookCopies(connection, bookId, copies) {
  for (const copy of copies) {
    await assertAccessionNotReserved(connection, copy.accessionNumber, null, bookId);
    await connection.query(
      `INSERT INTO book_copies (book_id, accession_number, status, shelf_number, acquisition_date, remarks)
       VALUES (?, ?, 'available', ?, ?, ?)`,
      [bookId, copy.accessionNumber, copy.shelfNumber || null, copy.acquisitionDate || null, copy.remarks || null],
    );
  }
}

async function syncBookInventory(connection, bookId) {
  const [[counts]] = await connection.query(
    `SELECT COUNT(*) AS totalCopies,
            COALESCE(SUM(status = 'available'), 0) AS availableCopies
     FROM book_copies WHERE book_id = ? AND status <> 'archived'`,
    [bookId],
  );
  await connection.query("UPDATE books SET total_copies = ?, available_copies = ? WHERE id = ?", [counts.totalCopies, counts.availableCopies, bookId]);
  return counts;
}

module.exports = { assertAccessionNotReserved, insertBookCopies, syncBookInventory };
