const express = require("express");
const router = express.Router();

const {
  createPublisher,
  updatePublisher,
  deletePublisher,
  listPublishers,
  getPublisher,
} = require("../controllers/publisher.controller");
const { authenticate } = require("../middlewares/auth.middleware");
const { authorize } = require("../middlewares/rbac.middleware");
const { validate } = require("../middlewares/validate.middleware");
const { createPublisherSchema, updatePublisherSchema, idParamSchema } = require("../validators/publisher.validation");

router.use(authenticate);

router.get("/", listPublishers);
router.get("/:id", validate(idParamSchema), getPublisher);
router.post("/", authorize("librarian"), validate(createPublisherSchema), createPublisher);
router.put("/:id", authorize("librarian"), validate(updatePublisherSchema), updatePublisher);
router.delete("/:id", authorize("librarian"), validate(idParamSchema), deletePublisher);

module.exports = router;
