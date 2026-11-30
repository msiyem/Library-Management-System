const test = require("node:test");
const assert = require("node:assert/strict");
const { addDaysToDate, isValidDateOnly } = require("../utils/date");
const { issueBookSchema, rejectBorrowRequestSchema } = require("../validators/borrow.validation");

test("historical issue dates calculate due dates from the issue date", () => {
  assert.equal(addDaysToDate("2024-02-20", 15), "2024-03-06");
  assert.equal(addDaysToDate("2024-02-20", 10), "2024-03-01");
});

test("date-only validation rejects impossible dates and non-date formats", () => {
  assert.equal(isValidDateOnly("2024-02-29"), true);
  assert.equal(isValidDateOnly("2025-02-29"), false);
  assert.equal(isValidDateOnly("03/01/2025"), false);
});

test("manual issue date schema requires a valid calendar date", () => {
  const base = { book_id: 1, student_id: 2 };
  assert.equal(issueBookSchema.safeParse({ body: { ...base, issue_date: "2025-01-31" } }).success, true);
  assert.equal(issueBookSchema.safeParse({ body: { ...base, issue_date: "2025-02-30" } }).success, false);
});

test("request rejection requires a trimmed, bounded reason", () => {
  assert.equal(rejectBorrowRequestSchema.safeParse({ params: { id: "1" }, body: { reason: "Out of stock" } }).success, true);
  assert.equal(rejectBorrowRequestSchema.safeParse({ params: { id: "1" }, body: { reason: "   " } }).success, false);
});
