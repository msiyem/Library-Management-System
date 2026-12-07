const express = require("express");
const router = express.Router();

router.use("/auth", require("./auth.routes"));
router.use("/users", require("./user.routes"));
router.use("/books", require("./book.routes"));
router.use("/categories", require("./category.routes"));
router.use("/authors", require("./author.routes"));
router.use("/publishers", require("./publisher.routes"));
router.use("/borrow", require("./borrow.routes"));
router.use("/dashboard", require("./dashboard.routes"));
router.use("/reports", require("./report.routes"));
router.use("/settings", require("./settings.routes"));
router.use("/database-backups", require("./database-backup.routes"));

module.exports = router;
