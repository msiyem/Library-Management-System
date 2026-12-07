-- IICT Library Management System - simplified schema (MySQL)
-- Idempotent: safe to run multiple times.

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role ENUM('librarian', 'student') NOT NULL DEFAULT 'student',
  phone VARCHAR(30),
  registration_no VARCHAR(100) UNIQUE,
  session VARCHAR(100),
  department VARCHAR(100),
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL UNIQUE,
  description VARCHAR(500),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS authors (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS publishers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS books (
  id INT AUTO_INCREMENT PRIMARY KEY,
  isbn VARCHAR(30),
  title VARCHAR(255) NOT NULL,
  author_id INT,
  publisher_id INT,
  category_id INT,
  edition INT UNSIGNED,
  volume VARCHAR(50),
  series VARCHAR(255),
  language VARCHAR(50) DEFAULT 'English',
  publication_place VARCHAR(150),
  publication_year SMALLINT,
  binding VARCHAR(100),
  pages VARCHAR(50),
  price DECIMAL(12,2),
  bill_details TEXT,
  source VARCHAR(150),
  call_number VARCHAR(100),
  remark TEXT,
  shelf_number VARCHAR(50),
  total_copies INT NOT NULL DEFAULT 1,
  available_copies INT NOT NULL DEFAULT 1,
  legacy_untracked_copies INT NOT NULL DEFAULT 0,
  legacy_untracked_available_copies INT NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  description TEXT,
  cover_image VARCHAR(500),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (author_id) REFERENCES authors(id) ON DELETE RESTRICT,
  FOREIGN KEY (publisher_id) REFERENCES publishers(id) ON DELETE RESTRICT,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT,
  INDEX idx_books_title (title),
  INDEX idx_books_isbn (isbn),
  INDEX idx_books_active_title (is_active, title)
) ENGINE=InnoDB;

-- One row per physical copy; accession numbers belong only to physical copies.
CREATE TABLE IF NOT EXISTS book_copies (
  id INT AUTO_INCREMENT PRIMARY KEY,
  book_id INT NOT NULL,
  accession_number VARCHAR(30) NULL,
  status ENUM('available', 'borrowed', 'lost', 'damaged', 'maintenance', 'archived') NOT NULL DEFAULT 'available',
  shelf_number VARCHAR(50),
  acquisition_date DATE,
  remarks TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_book_copies_accession_number (accession_number),
  UNIQUE KEY uq_book_copies_id_book (id, book_id),
  INDEX idx_book_copies_book_status (book_id, status),
  FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS borrow_transactions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  book_id INT NOT NULL,
  book_copy_id INT NULL,
  student_id INT NOT NULL,
  librarian_id INT,
  requested_date DATE NOT NULL,
  issue_date DATE NOT NULL,
  due_date DATE NOT NULL,
  return_date DATE,
  status ENUM('borrowed', 'returned') NOT NULL DEFAULT 'borrowed',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE RESTRICT,
  FOREIGN KEY (book_copy_id, book_id) REFERENCES book_copies(id, book_id) ON DELETE RESTRICT,
  FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE RESTRICT,
  FOREIGN KEY (librarian_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_borrow_status (status),
  INDEX idx_borrow_student (student_id),
  INDEX idx_borrow_issue_date (issue_date),
  INDEX idx_borrow_due_date (due_date, status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS borrow_requests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  book_id INT NOT NULL,
  book_copy_id INT NULL,
  student_id INT NOT NULL,
  status ENUM('pending', 'accepted', 'rejected', 'cancelled') NOT NULL DEFAULT 'pending',
  rejection_reason VARCHAR(1000),
  approved_by INT,
  approved_at DATETIME,
  borrow_transaction_id INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE RESTRICT,
  FOREIGN KEY (book_copy_id, book_id) REFERENCES book_copies(id, book_id) ON DELETE RESTRICT,
  FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE RESTRICT,
  FOREIGN KEY (approved_by) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (borrow_transaction_id) REFERENCES borrow_transactions(id) ON DELETE SET NULL,
  INDEX idx_borrow_request_status (status),
  INDEX idx_borrow_request_student (student_id),
  INDEX idx_borrow_request_book (book_id)
) ENGINE=InnoDB;

-- Configurable circulation defaults. Fifteen days matches the legacy UI convention.
CREATE TABLE IF NOT EXISTS library_settings (
  id TINYINT UNSIGNED PRIMARY KEY,
  borrowing_period_days SMALLINT UNSIGNED NOT NULL DEFAULT 15,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT chk_library_settings_singleton CHECK (id = 1),
  CONSTRAINT chk_borrowing_period_positive CHECK (borrowing_period_days > 0)
) ENGINE=InnoDB;

INSERT IGNORE INTO library_settings (id, borrowing_period_days) VALUES (1, 15);

CREATE TABLE IF NOT EXISTS database_backups (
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
) ENGINE=InnoDB;
