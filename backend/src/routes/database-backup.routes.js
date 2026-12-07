const express = require("express");
const { z } = require("zod");
const router = express.Router();
const { authenticate } = require("../middlewares/auth.middleware");
const { authorize } = require("../middlewares/rbac.middleware");
const { validate } = require("../middlewares/validate.middleware");
const {
  listDatabaseBackups,
  createDatabaseBackup,
  downloadDatabaseBackup,
  deleteDatabaseBackup,
} = require("../controllers/database-backup.controller");

const idSchema = z.object({
  body: z.object({}).optional(),
  query: z.object({}).optional(),
  params: z.object({ id: z.coerce.number().int().positive() }),
});

router.use(authenticate, authorize("librarian"));
router.get("/", listDatabaseBackups);
router.post("/", createDatabaseBackup);
router.get("/:id/download", validate(idSchema), downloadDatabaseBackup);
router.delete("/:id", validate(idSchema), deleteDatabaseBackup);

module.exports = router;
