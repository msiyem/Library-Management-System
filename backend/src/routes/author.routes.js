const express = require("express");
const router = express.Router();

const { createAuthor, updateAuthor, deleteAuthor, listAuthors, getAuthor } = require("../controllers/author.controller");
const { authenticate } = require("../middlewares/auth.middleware");
const { authorize } = require("../middlewares/rbac.middleware");
const { validate } = require("../middlewares/validate.middleware");
const { createAuthorSchema, updateAuthorSchema, idParamSchema } = require("../validators/author.validation");

router.use(authenticate);

router.get("/", listAuthors);
router.get("/:id", validate(idParamSchema), getAuthor);
router.post("/", authorize("librarian"), validate(createAuthorSchema), createAuthor);
router.put("/:id", authorize("librarian"), validate(updateAuthorSchema), updateAuthor);
router.delete("/:id", authorize("librarian"), validate(idParamSchema), deleteAuthor);

module.exports = router;
