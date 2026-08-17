const { z } = require("zod");

const idParam = z.object({ id: z.coerce.number().int().positive() });

const numericStringOptional = z
  .union([z.string(), z.number()])
  .optional()
  .transform((v) => (v === undefined || v === "" ? undefined : Number(v)));

const createBookSchema = z.object({
  body: z.object({
    isbn: z.string().min(3, "ISBN is required."),
    title: z.string().min(1, "Title is required."),
    author_id: numericStringOptional,
    publisher_id: numericStringOptional,
    category_id: numericStringOptional,
    edition: z.string().optional(),
    language: z.string().optional(),
    shelf_number: z.string().optional(),
    total_copies: z.coerce.number().int().min(1, "Total copies must be at least 1.").default(1),
    description: z.string().optional(),
  }),
  query: z.object({}).optional(),
  params: z.object({}).optional(),
});

const updateBookSchema = z.object({
  body: z.object({
    isbn: z.string().min(3).optional(),
    title: z.string().min(1).optional(),
    author_id: numericStringOptional,
    publisher_id: numericStringOptional,
    category_id: numericStringOptional,
    edition: z.string().optional(),
    language: z.string().optional(),
    shelf_number: z.string().optional(),
    total_copies: z.coerce.number().int().min(1).optional(),
    description: z.string().optional(),
  }),
  query: z.object({}).optional(),
  params: idParam,
});

const bookIdParamSchema = z.object({
  body: z.object({}).optional(),
  query: z.object({}).optional(),
  params: idParam,
});

const listBooksSchema = z.object({
  body: z.object({}).optional(),
  query: z.object({
    q: z.string().optional(),
    isbn: z.string().optional(),
    author: z.string().optional(),
    publisher: z.string().optional(),
    category: z.string().optional(),
    availability: z.enum(["available", "borrowed"]).optional(),
    page: z.string().optional(),
    limit: z.string().optional(),
  }),
  params: z.object({}).optional(),
});

module.exports = { createBookSchema, updateBookSchema, bookIdParamSchema, listBooksSchema };
