-- Select the library database in TiDB before running this migration.
-- IF NOT EXISTS makes it safe to run again if the column is already present.
ALTER TABLE books
  ADD COLUMN IF NOT EXISTS series VARCHAR(255) NULL AFTER volume;

SHOW COLUMNS FROM books LIKE 'series';
