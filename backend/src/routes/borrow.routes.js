const express = require("express");
const router = express.Router();

const {
  issueBook,
  returnBook,
  listBorrows,
  myBorrows,
  getStudentHistory,
  createBorrowRequest,
  listBorrowRequests,
  myBorrowRequests,
  acceptBorrowRequest,
  rejectBorrowRequest,
} = require("../controllers/borrow.controller");
const { authenticate } = require("../middlewares/auth.middleware");
const { authorize } = require("../middlewares/rbac.middleware");
const { validate } = require("../middlewares/validate.middleware");
const {
  issueBookSchema,
  returnBookSchema,
  listBorrowSchema,
  borrowRequestSchema,
  listBorrowRequestSchema,
  rejectBorrowRequestSchema,
  acceptBorrowRequestSchema,
  createBorrowRequestSchema,
} = require("../validators/borrow.validation");

router.use(authenticate);

router.post("/issue", authorize("librarian"), validate(issueBookSchema), issueBook);
router.post("/requests", authorize("student"), validate(createBorrowRequestSchema), createBorrowRequest);
router.get("/requests", authorize("librarian"), validate(listBorrowRequestSchema), listBorrowRequests);
router.get("/requests/me", authorize("student"), validate(listBorrowRequestSchema), myBorrowRequests);
router.post("/requests/:id/accept", authorize("librarian"), validate(acceptBorrowRequestSchema), acceptBorrowRequest);
router.post("/requests/:id/reject", authorize("librarian"), validate(rejectBorrowRequestSchema), rejectBorrowRequest);
router.post("/:id/return", authorize("librarian"), validate(returnBookSchema), returnBook);
router.get("/", authorize("librarian"), validate(listBorrowSchema), listBorrows);
router.get("/me", authorize("student"), myBorrows);
router.get("/student/:studentId", authorize("librarian"), getStudentHistory);

module.exports = router;
