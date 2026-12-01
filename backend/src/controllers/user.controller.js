const pool = require("../config/db");
const ApiError = require("../utils/ApiError");
const { sendResponse } = require("../utils/ApiResponse");
const { getPagination, buildMeta } = require("../utils/pagination");
const XLSX = require("xlsx");
const { hashPassword } = require("../utils/hash");
const logger = require("../config/logger");

const STUDENT_SELECT = `id, name, email, phone, registration_no AS registrationNo, session, department, is_active AS isActive, created_at AS createdAt`;

const STUDENT_HEADERS = ["First Name", "Last Name", "Email Address", "Password", "Registration No.", "Session", "Dept."];

async function importStudents(req, res, next) {
  try {
    if (!req.file) throw ApiError.badRequest("Please upload an .xlsx workbook.");
    if (!req.file.originalname.toLowerCase().endsWith(".xlsx")) throw ApiError.badRequest("Only .xlsx files are allowed.");

    let workbook;
    try {
      workbook = XLSX.read(req.file.buffer, { type: "buffer", cellDates: false });
    } catch {
      throw ApiError.badRequest("The uploaded file could not be read as an Excel workbook.");
    }
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    if (!sheet) throw ApiError.badRequest("The workbook does not contain a worksheet.");

    const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, raw: false, defval: "", blankrows: true });
    const headers = (rows[0] || []).map((value) => String(value).trim());
    if (STUDENT_HEADERS.some((header, index) => headers[index] !== header) || headers.length !== STUDENT_HEADERS.length) {
      throw ApiError.badRequest(`The first row must contain these columns in order: ${STUDENT_HEADERS.join(", ")}`);
    }

    const records = rows.slice(1).map((cells, index) => ({
      excelRow: index + 2,
      firstName: String(cells[0] ?? "").trim(),
      lastName: String(cells[1] ?? "").trim(),
      email: String(cells[2] ?? "").trim().toLowerCase(),
      password: String(cells[3] ?? ""),
      registrationNo: String(cells[4] ?? "").trim(),
      session: String(cells[5] ?? "").trim(),
      department: String(cells[6] ?? "").trim(),
    })).filter((record) => [record.firstName, record.lastName, record.email, record.password, record.registrationNo, record.session, record.department].some((value) => value !== ""));

    const summary = { totalRecords: records.length, successful: 0, failed: 0, duplicate: 0, validationErrors: [] };
    const seenEmails = new Set();
    const seenRegistrationNumbers = new Set();

    for (const record of records) {
      const errors = [];
      const requiredFields = [
        ["firstName", "First Name"], ["lastName", "Last Name"], ["email", "Email Address"],
        ["password", "Password"], ["registrationNo", "Registration No."], ["session", "Session"], ["department", "Dept."],
      ];
      for (const [key, label] of requiredFields) {
        if (!record[key]) errors.push(`${label} is required.`);
      }
      if (record.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(record.email)) errors.push("Email Address must be valid.");
      if (record.password && record.password.length < 6) errors.push("Password must be at least 6 characters.");

      if (errors.length) {
        summary.failed += 1;
        summary.validationErrors.push({ row: record.excelRow, errors });
        continue;
      }
      const emailDuplicate = seenEmails.has(record.email);
      const registrationDuplicate = seenRegistrationNumbers.has(record.registrationNo.toLowerCase());
      if (emailDuplicate || registrationDuplicate) {
        summary.duplicate += 1;
        summary.validationErrors.push({ row: record.excelRow, errors: [emailDuplicate ? "Email Address is duplicated in this file." : "Registration No. is duplicated in this file."] });
        continue;
      }
      seenEmails.add(record.email);
      seenRegistrationNumbers.add(record.registrationNo.toLowerCase());

      try {
        const [existing] = await pool.query(
          "SELECT email, registration_no FROM users WHERE LOWER(email) = LOWER(?) OR LOWER(registration_no) = LOWER(?) LIMIT 1",
          [record.email, record.registrationNo],
        );
        if (existing.length) {
          summary.duplicate += 1;
          const duplicateField = existing[0].email === record.email ? "Email Address already exists." : "Registration No. already exists.";
          summary.validationErrors.push({ row: record.excelRow, errors: [duplicateField] });
          continue;
        }
        const passwordHash = await hashPassword(record.password);
        await pool.query(
          `INSERT INTO users (name, email, password, role, registration_no, session, department)
           VALUES (?, ?, ?, 'student', ?, ?, ?)`,
          [`${record.firstName} ${record.lastName}`, record.email, passwordHash, record.registrationNo, record.session, record.department],
        );
        summary.successful += 1;
      } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
          summary.duplicate += 1;
          summary.validationErrors.push({ row: record.excelRow, errors: ["Email Address or Registration No. already exists."] });
        } else {
          logger.error(`Student import failed at Excel row ${record.excelRow}:`, error.code || "UNKNOWN", error.message);
          summary.failed += 1;
          const message = ["ER_BAD_FIELD_ERROR", "ER_NO_SUCH_TABLE"].includes(error.code)
            ? "The database schema is out of date. Run the backend migration and retry."
            : "Student could not be registered due to a database error. Check the backend log for details.";
          summary.validationErrors.push({ row: record.excelRow, errors: [message] });
        }
      }
    }

    sendResponse(res, 200, summary, "Student import processed");
  } catch (error) {
    next(error);
  }
}

async function createStudent(req, res, next) {
  try {
    const { firstName, lastName, email, password, registrationNo, session, department } = req.body;
    const [existing] = await pool.query(
      "SELECT email, registration_no FROM users WHERE LOWER(email) = LOWER(?) OR LOWER(registration_no) = LOWER(?) LIMIT 1",
      [email, registrationNo],
    );
    if (existing.length) {
      if (existing[0].email.toLowerCase() === email.toLowerCase()) {
        throw ApiError.conflict("An account with this email already exists.");
      }
      throw ApiError.conflict("A student with this registration number already exists.");
    }

    const passwordHash = await hashPassword(password);
    const [result] = await pool.query(
      `INSERT INTO users (name, email, password, role, registration_no, session, department)
       VALUES (?, ?, ?, 'student', ?, ?, ?)`,
      [`${firstName} ${lastName}`, email, passwordHash, registrationNo, session, department],
    );
    const [rows] = await pool.query(`SELECT ${STUDENT_SELECT} FROM users WHERE id = ?`, [result.insertId]);
    sendResponse(res, 201, rows[0], "Student account created successfully.");
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") return next(ApiError.conflict("Email or registration number is already in use."));
    next(error);
  }
}

/** Librarian-only directory of students - used to pick a student when issuing a book and to
 *  browse whose borrowing history to look up. This simplified system has no self-registration
 *  or student-management CRUD (out of spec), so this is read-only. */
async function listStudents(req, res, next) {
  try {
    const { search } = req.query;
    const { page, limit, offset } = getPagination(req.query, 15);

    const conditions = ["role = 'student'"];
    const values = [];
    if (req.query.include_inactive !== "1") conditions.push("is_active = 1");

    if (req.query.department) {
      conditions.push("department = ?");
      values.push(req.query.department);
    }
    if (req.query.session) {
      conditions.push("session = ?");
      values.push(req.query.session);
    }

    if (search) {
      conditions.push("(name LIKE ? OR email LIKE ? OR registration_no LIKE ?)");
      values.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    const whereClause = `WHERE ${conditions.join(" AND ")}`;

    const [countRows] = await pool.query(`SELECT COUNT(*) AS total FROM users ${whereClause}`, values);
    const total = countRows[0].total;

    const [rows] = await pool.query(
      `SELECT ${STUDENT_SELECT} FROM users ${whereClause} ORDER BY name ASC LIMIT ? OFFSET ?`,
      [...values, limit, offset],
    );

    const [filterRows] = await pool.query(
      "SELECT DISTINCT department, session FROM users WHERE role = 'student' AND (department IS NOT NULL OR session IS NOT NULL) ORDER BY department, session",
    );
    const departments = [...new Set(filterRows.map((row) => row.department).filter(Boolean))];
    const sessions = [...new Set(filterRows.map((row) => row.session).filter(Boolean))];

    sendResponse(res, 200, { students: rows, meta: buildMeta(page, limit, total), departments, sessions }, "Students fetched successfully");
  } catch (error) {
    next(error);
  }
}

async function getStudent(req, res, next) {
  try {
    const { id } = req.params;
    const [rows] = await pool.query(`SELECT ${STUDENT_SELECT} FROM users WHERE id = ? AND role = 'student'`, [id]);
    if (rows.length === 0) throw ApiError.notFound("Student not found.");
    sendResponse(res, 200, rows[0], "Student fetched successfully");
  } catch (error) {
    next(error);
  }
}

async function updateStudentStatus(req, res, next) {
  try {
    const { id } = req.params;
    const [result] = await pool.query("UPDATE users SET is_active = ? WHERE id = ? AND role = 'student'", [req.body.is_active ? 1 : 0, id]);
    if (!result.affectedRows) {
      const [rows] = await pool.query("SELECT id FROM users WHERE id = ? AND role = 'student'", [id]);
      if (!rows.length) throw ApiError.notFound("Student not found.");
    }
    const [rows] = await pool.query(`SELECT ${STUDENT_SELECT} FROM users WHERE id = ?`, [id]);
    sendResponse(res, 200, rows[0], req.body.is_active ? "Student account activated." : "Student account deactivated.");
  } catch (error) {
    next(error);
  }
}

module.exports = { listStudents, getStudent, importStudents, createStudent, updateStudentStatus };
