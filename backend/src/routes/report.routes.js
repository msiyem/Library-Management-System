const express = require("express");
const router = express.Router();

const {
  issuedBooksReport,
  returnedBooksReport,
  studentHistoryReport,
  dailyIssuedReport,
  monthlyIssuedReport,
} = require("../controllers/report.controller");
const { authenticate } = require("../middlewares/auth.middleware");
const { authorize } = require("../middlewares/rbac.middleware");

router.use(authenticate, authorize("librarian"));

router.get("/issued-books", issuedBooksReport);
router.get("/returned-books", returnedBooksReport);
router.get("/student/:studentId", studentHistoryReport);
router.get("/daily-issued", dailyIssuedReport);
router.get("/monthly-issued", monthlyIssuedReport);

module.exports = router;
