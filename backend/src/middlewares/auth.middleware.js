const { verifyToken } = require("../utils/jwt");
const ApiError = require("../utils/ApiError");
const pool = require("../config/db");

async function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const [scheme, token] = header.split(" ");

    if (scheme !== "Bearer" || !token) {
      throw ApiError.unauthorized("Authentication token is missing.");
    }

    const payload = verifyToken(token);
    const [users] = await pool.query("SELECT id, role, is_active FROM users WHERE id = ? LIMIT 1", [payload.id]);
    if (!users.length || !users[0].is_active) throw ApiError.unauthorized("This account is inactive or no longer exists.");
    req.user = { id: payload.id, role: users[0].role, email: payload.email, name: payload.name };
    next();
  } catch (error) {
    if (error instanceof ApiError) return next(error);
    next(ApiError.unauthorized("Invalid or expired token. Please log in again."));
  }
}

module.exports = { authenticate };
