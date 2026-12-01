const { z } = require("zod");

const idParam = z.object({ id: z.coerce.number().int().positive() });
const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format.").refine((value) => {
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}, "Enter a valid calendar date.");

const issueBookSchema = z.object({
  body: z.object({
    book_id: z.coerce.number().int().positive("A valid book is required."),
    book_copy_id: z.coerce.number().int().positive("Select a physical copy."),
    student_id: z.coerce.number().int().positive("A valid student is required."),
    issue_date: dateOnly,
  }),
  query: z.object({}).optional(),
  params: z.object({}).optional(),
});

const selfIssueBookSchema = z.object({
  body: z.object({
    book_id: z.coerce.number().int().positive("A valid book is required."),
  }),
  query: z.object({}).optional(),
  params: z.object({}).optional(),
});

const returnBookSchema = z.object({
  body: z.object({}).optional(),
  query: z.object({}).optional(),
  params: idParam,
});

const rejectBorrowRequestSchema = z.object({
  body: z.object({ reason: z.string().trim().min(1, "A rejection reason is required.").max(1000, "Rejection reason must be at most 1000 characters.") }),
  query: z.object({}).optional(),
  params: idParam,
});

const acceptBorrowRequestSchema = z.object({
  body: z.object({ book_copy_id: z.coerce.number().int().positive("Select a physical copy.").optional() }),
  query: z.object({}).optional(),
  params: idParam,
});

const listBorrowSchema = z.object({
  body: z.object({}).optional(),
  query: z.object({
    status: z.enum(["borrowed", "returned", "overdue"]).optional(),
    student_id: z.string().optional(),
    from: z.string().optional(),
    to: z.string().optional(),
    search: z.string().optional(),
    page: z.string().optional(),
    limit: z.string().optional(),
  }),
  params: z.object({}).optional(),
});

const borrowRequestSchema = selfIssueBookSchema;

const createBorrowRequestSchema = z.object({
  body: z.object({
    book_id: z.coerce.number().int().positive("A valid book is required."),
    book_copy_id: z.coerce.number().int().positive().optional(),
  }),
  query: z.object({}).optional(),
  params: z.object({}).optional(),
});

const listBorrowRequestSchema = z.object({
  body: z.object({}).optional(),
  query: z.object({
    status: z.enum(["pending", "accepted", "rejected", "cancelled"]).optional(),
    search: z.string().optional(),
    page: z.string().optional(),
    limit: z.string().optional(),
  }),
  params: z.object({}).optional(),
});

module.exports = {
  issueBookSchema,
  selfIssueBookSchema,
  returnBookSchema,
  rejectBorrowRequestSchema,
  acceptBorrowRequestSchema,
  listBorrowSchema,
  borrowRequestSchema,
  createBorrowRequestSchema,
  listBorrowRequestSchema,
};
