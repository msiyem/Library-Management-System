const express = require("express");
const router = express.Router();

const { issueBook, borrowBook, returnBook, listBorrows, myBorrows, getStudentHistory } = require("../controllers/borrow.controller");
const { authenticate } = require("../middlewares/auth.middleware");
const { authorize } = require("../middlewares/rbac.middleware");
const { validate } = require("../middlewares/validate.middleware");
const { issueBookSchema, selfIssueBookSchema, returnBookSchema, listBorrowSchema } = require("../validators/borrow.validation");

router.use(authenticate);

router.post("/issue", authorize("librarian"), validate(issueBookSchema), issueBook);
router.post("/me/issue", authorize("student"), validate(selfIssueBookSchema), borrowBook);
router.post("/:id/return", authorize("librarian"), validate(returnBookSchema), returnBook);
router.get("/", authorize("librarian"), validate(listBorrowSchema), listBorrows);
router.get("/me", authorize("student"), myBorrows);
router.get("/student/:studentId", authorize("librarian"), getStudentHistory);

module.exports = router;
