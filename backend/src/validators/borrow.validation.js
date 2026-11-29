const { z } = require("zod");

const idParam = z.object({ id: z.coerce.number().int().positive() });

const issueBookSchema = z.object({
  body: z.object({
    book_id: z.coerce.number().int().positive("A valid book is required."),
    student_id: z.coerce.number().int().positive("A valid student is required."),
    issue_date: z.string().min(1, "Issue date is required."), // "YYYY-MM-DD"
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

const listBorrowSchema = z.object({
  body: z.object({}).optional(),
  query: z.object({
    status: z.enum(["borrowed", "returned"]).optional(),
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

const listBorrowRequestSchema = z.object({
  body: z.object({}).optional(),
  query: z.object({
    status: z.enum(["pending", "accepted", "rejected"]).optional(),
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
  listBorrowSchema,
  borrowRequestSchema,
  listBorrowRequestSchema,
};
