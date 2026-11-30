const express = require("express");
const router = express.Router();

const { listStudents, getStudent, importStudents, createStudent, updateStudentStatus } = require("../controllers/user.controller");
const { authenticate } = require("../middlewares/auth.middleware");
const { authorize } = require("../middlewares/rbac.middleware");
const { validate } = require("../middlewares/validate.middleware");
const { studentStatusSchema, createStudentSchema } = require("../validators/auth.validation");
const multer = require("multer");
const ApiError = require("../utils/ApiError");

const studentWorkbookUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, callback) => {
    if (!file.originalname.toLowerCase().endsWith(".xlsx")) return callback(ApiError.badRequest("Only .xlsx files are allowed."));
    callback(null, true);
  },
});

router.use(authenticate, authorize("librarian"));

router.get("/students", listStudents);
router.post("/students", validate(createStudentSchema), createStudent);
router.post("/students/import", studentWorkbookUpload.single("file"), importStudents);
router.get("/students/:id", getStudent);
router.patch("/students/:id/status", validate(studentStatusSchema), updateStudentStatus);

module.exports = router;
