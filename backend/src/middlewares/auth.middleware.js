const { verifyToken } = require("../utils/jwt");
const ApiError = require("../utils/ApiError");

function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const [scheme, token] = header.split(" ");

    if (scheme !== "Bearer" || !token) {
      throw ApiError.unauthorized("Authentication token is missing.");
    }

    const payload = verifyToken(token);
    req.user = { id: payload.id, role: payload.role, email: payload.email, name: payload.name };
    next();
  } catch (error) {
    if (error instanceof ApiError) return next(error);
    next(ApiError.unauthorized("Invalid or expired token. Please log in again."));
  }
}

module.exports = { authenticate };
