const express = require("express");
const router = express.Router();
const { authenticate } = require("../middlewares/auth.middleware");
const { authorize } = require("../middlewares/rbac.middleware");
const { createDatabaseBackup } = require("../controllers/database-backup.controller");

router.use(authenticate, authorize("librarian"));
router.post("/", createDatabaseBackup);

module.exports = router;
