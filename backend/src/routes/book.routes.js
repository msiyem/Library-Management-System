const express = require("express");
const router = express.Router();

const { createBook, updateBook, deleteBook, listBooks, getBook } = require("../controllers/book.controller");
const { authenticate } = require("../middlewares/auth.middleware");
const { authorize } = require("../middlewares/rbac.middleware");
const { validate } = require("../middlewares/validate.middleware");
const { upload } = require("../middlewares/upload.middleware");
const { createBookSchema, updateBookSchema, bookIdParamSchema, listBooksSchema } = require("../validators/book.validation");

router.use(authenticate);

router.get("/", validate(listBooksSchema), listBooks);
router.get("/:id", validate(bookIdParamSchema), getBook);

// Multer (upload.single) must run before validate() so req.body is populated from the
// multipart form before Zod tries to read it.
router.post("/", authorize("librarian"), upload.single("cover_image"), validate(createBookSchema), createBook);
router.put("/:id", authorize("librarian"), upload.single("cover_image"), validate(updateBookSchema), updateBook);
router.delete("/:id", authorize("librarian"), validate(bookIdParamSchema), deleteBook);

module.exports = router;
