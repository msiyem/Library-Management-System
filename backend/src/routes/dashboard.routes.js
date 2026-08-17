const express = require("express");
const router = express.Router();

const { librarianDashboard, studentDashboard } = require("../controllers/dashboard.controller");
const { authenticate } = require("../middlewares/auth.middleware");
const { authorize } = require("../middlewares/rbac.middleware");

router.use(authenticate);

router.get("/librarian", authorize("librarian"), librarianDashboard);
router.get("/student", authorize("student"), studentDashboard);

module.exports = router;
