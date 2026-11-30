const express = require("express");
const { z } = require("zod");
const router = express.Router();
const { authenticate } = require("../middlewares/auth.middleware");
const { authorize } = require("../middlewares/rbac.middleware");
const { validate } = require("../middlewares/validate.middleware");
const { getLibrarySettings, updateBorrowingPeriod } = require("../controllers/settings.controller");

const borrowingPeriodSchema = z.object({
  body: z.object({ borrowing_period_days: z.coerce.number().int().min(1).max(365) }),
  query: z.object({}).optional(),
  params: z.object({}).optional(),
});

router.use(authenticate, authorize("librarian"));
router.get("/", getLibrarySettings);
router.patch("/borrowing-period", validate(borrowingPeriodSchema), updateBorrowingPeriod);

module.exports = router;
