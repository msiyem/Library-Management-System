const pool = require("../config/db");
const ApiError = require("../utils/ApiError");
const { sendResponse } = require("../utils/ApiResponse");
const { signToken } = require("../utils/jwt");
const { hashPassword, comparePassword } = require("../utils/hash");

const USER_SELECT = `id, name, email, role, phone, registration_no AS registrationNo, session, department, created_at AS createdAt, updated_at AS updatedAt`;

async function register(req, res, next) {
  try {
    const { name, email, password, phone } = req.body;

    const [existing] = await pool.query(`SELECT id FROM users WHERE email = ?`, [email]);
    if (existing.length > 0) {
      throw ApiError.conflict("An account with this email already exists.");
    }

    const hashed = await hashPassword(password);

    // Self-registration always creates a student account - role is never taken from the
    // request body, so nobody can register themselves as a librarian this way.
    const [result] = await pool.query(
      `INSERT INTO users (name, email, password, role, phone) VALUES (?, ?, ?, 'student', ?)`,
      [name, email, hashed, phone || null],
    );

    const [rows] = await pool.query(`SELECT ${USER_SELECT} FROM users WHERE id = ?`, [result.insertId]);
    const user = rows[0];

    const token = signToken({ id: user.id, role: user.role, email: user.email, name: user.name });

    sendResponse(res, 201, { user, token }, "Account created successfully");
  } catch (error) {
    next(error);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    const [rows] = await pool.query(
      `SELECT id, name, email, password, role, phone, is_active AS isActive, created_at AS createdAt, updated_at AS updatedAt
       FROM users WHERE email = ? LIMIT 1`,
      [email],
    );

    const user = rows[0];
    if (!user) {
      throw ApiError.unauthorized("Invalid email or password.");
    }

    const isMatch = await comparePassword(password, user.password);
    if (!isMatch) {
      throw ApiError.unauthorized("Invalid email or password.");
    }
    if (!user.isActive) throw ApiError.unauthorized("This account is inactive. Contact a librarian for assistance.");

    const token = signToken({ id: user.id, role: user.role, email: user.email, name: user.name });
    delete user.password;

    sendResponse(res, 200, { user, token }, "Logged in successfully");
  } catch (error) {
    next(error);
  }
}

async function logout(req, res, next) {
  try {
    // Stateless JWT - nothing to invalidate server-side. This endpoint exists so the client
    // has a single consistent "logout" call to make; the client is responsible for discarding
    // the token afterwards.
    sendResponse(res, 200, null, "Logged out successfully");
  } catch (error) {
    next(error);
  }
}

async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user.id;

    const [rows] = await pool.query(`SELECT password FROM users WHERE id = ? LIMIT 1`, [userId]);
    const user = rows[0];
    if (!user) throw ApiError.notFound("User not found.");

    const isMatch = await comparePassword(currentPassword, user.password);
    if (!isMatch) throw ApiError.badRequest("Current password is incorrect.");

    const hashed = await hashPassword(newPassword);
    await pool.query(`UPDATE users SET password = ? WHERE id = ?`, [hashed, userId]);

    sendResponse(res, 200, null, "Password changed successfully");
  } catch (error) {
    next(error);
  }
}

async function getMe(req, res, next) {
  try {
    const [rows] = await pool.query(`SELECT ${USER_SELECT} FROM users WHERE id = ? LIMIT 1`, [req.user.id]);
    const user = rows[0];
    if (!user) throw ApiError.notFound("User not found.");
    sendResponse(res, 200, user, "Current user fetched");
  } catch (error) {
    next(error);
  }
}

module.exports = { register, login, logout, changePassword, getMe };
