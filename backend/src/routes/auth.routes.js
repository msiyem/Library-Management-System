const express = require("express");
const router = express.Router();

const { register, login, logout, changePassword, getMe } = require("../controllers/auth.controller");
const { authenticate } = require("../middlewares/auth.middleware");
const { validate } = require("../middlewares/validate.middleware");
const { loginSchema, changePasswordSchema } = require("../validators/auth.validation");

// Keep the legacy URL for a clear denial response; student creation happens only
// through the librarian-protected /users/students endpoints.
router.post("/register", register);
router.post("/login", validate(loginSchema), login);
router.post("/logout", authenticate, logout);
router.patch("/change-password", authenticate, validate(changePasswordSchema), changePassword);
router.get("/me", authenticate, getMe);

module.exports = router;
