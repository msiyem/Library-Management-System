const express = require("express");
const router = express.Router();

const { listStudents, getStudent } = require("../controllers/user.controller");
const { authenticate } = require("../middlewares/auth.middleware");
const { authorize } = require("../middlewares/rbac.middleware");

router.use(authenticate, authorize("librarian"));

router.get("/students", listStudents);
router.get("/students/:id", getStudent);

module.exports = router;
