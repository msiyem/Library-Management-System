const express = require("express");
const router = express.Router();

const { createBook, updateBook, updateBookStatus, deleteBook, listBooks, getBook, importBooks } = require("../controllers/book.controller");
const multer = require("multer");
const spreadsheetUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } }).single("file");
const { authenticate } = require("../middlewares/auth.middleware");
const { authorize } = require("../middlewares/rbac.middleware");
const { validate } = require("../middlewares/validate.middleware");
const { upload } = require("../middlewares/upload.middleware");
const { createBookSchema, updateBookSchema, bookIdParamSchema, bookStatusSchema, listBooksSchema } = require("../validators/book.validation");
const {
  listBookCopiesSchema,
  addBookCopiesSchema,
  updateBookCopySchema,
  copyIdParamSchema,
  searchBookCopiesSchema,
  assignAllAccessionsSchema,
} = require("../validators/book-copy.validation");
const {
  listBookCopies,
  searchBookCopies,
  addBookCopies,
  updateBookCopy,
  archiveOrDeleteBookCopy,
  assignAccessionNumbersToUnassignedCopies,
} = require("../controllers/book-copy.controller");

router.use(authenticate);

router.get("/", validate(listBooksSchema), listBooks);
router.get("/copies/search", authorize("librarian"), validate(searchBookCopiesSchema), searchBookCopies);
router.get("/:id/copies", authorize("librarian", "student"), validate(listBookCopiesSchema), listBookCopies);
router.post("/:id/copies", authorize("librarian"), validate(addBookCopiesSchema), addBookCopies);
router.post("/:id/copies/assign-accessions", authorize("librarian"), validate(assignAllAccessionsSchema), assignAccessionNumbersToUnassignedCopies);
router.patch("/copies/:copyId", authorize("librarian"), validate(updateBookCopySchema), updateBookCopy);
router.delete("/copies/:copyId", authorize("librarian"), validate(copyIdParamSchema), archiveOrDeleteBookCopy);
router.get("/:id", validate(bookIdParamSchema), getBook);
router.patch("/:id/status", authorize("librarian"), validate(bookStatusSchema), updateBookStatus);
router.post("/import", authorize("librarian"), spreadsheetUpload, importBooks);

// Multer (upload.single) must run before validate() so req.body is populated from the
// multipart form before Zod tries to read it.
router.post("/", authorize("librarian"), upload.single("cover_image"), validate(createBookSchema), createBook);
router.put("/:id", authorize("librarian"), upload.single("cover_image"), validate(updateBookSchema), updateBook);
router.delete("/:id", authorize("librarian"), validate(bookIdParamSchema), deleteBook);

module.exports = router;
