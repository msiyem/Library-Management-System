const express = require("express");
const router = express.Router();

const {
  createCategory,
  updateCategory,
  deleteCategory,
  listCategories,
  getCategory,
} = require("../controllers/category.controller");
const { authenticate } = require("../middlewares/auth.middleware");
const { authorize } = require("../middlewares/rbac.middleware");
const { validate } = require("../middlewares/validate.middleware");
const { createCategorySchema, updateCategorySchema, idParamSchema } = require("../validators/category.validation");

router.use(authenticate);

router.get("/", listCategories);
router.get("/:id", validate(idParamSchema), getCategory);
router.post("/", authorize("librarian"), validate(createCategorySchema), createCategory);
router.put("/:id", authorize("librarian"), validate(updateCategorySchema), updateCategory);
router.delete("/:id", authorize("librarian"), validate(idParamSchema), deleteCategory);

module.exports = router;
