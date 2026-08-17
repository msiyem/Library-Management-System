const pool = require("../config/db");
const ApiError = require("../utils/ApiError");
const { sendResponse } = require("../utils/ApiResponse");
const { getPagination, buildMeta } = require("../utils/pagination");

const STUDENT_SELECT = `id, name, email, phone, created_at AS createdAt`;

/** Librarian-only directory of students - used to pick a student when issuing a book and to
 *  browse whose borrowing history to look up. This simplified system has no self-registration
 *  or student-management CRUD (out of spec), so this is read-only. */
async function listStudents(req, res, next) {
  try {
    const { search } = req.query;
    const { page, limit, offset } = getPagination(req.query, 15);

    const conditions = ["role = 'student'"];
    const values = [];

    if (search) {
      conditions.push("(name LIKE ? OR email LIKE ?)");
      values.push(`%${search}%`, `%${search}%`);
    }

    const whereClause = `WHERE ${conditions.join(" AND ")}`;

    const [countRows] = await pool.query(`SELECT COUNT(*) AS total FROM users ${whereClause}`, values);
    const total = countRows[0].total;

    const [rows] = await pool.query(
      `SELECT ${STUDENT_SELECT} FROM users ${whereClause} ORDER BY name ASC LIMIT ? OFFSET ?`,
      [...values, limit, offset],
    );

    sendResponse(res, 200, { students: rows, meta: buildMeta(page, limit, total) }, "Students fetched successfully");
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

module.exports = { listStudents, getStudent };
