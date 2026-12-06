const { z } = require("zod");

const idParam = z.object({ id: z.coerce.number().int().positive() });

const numericStringOptional = z
  .union([z.string(), z.number(), z.null()])
  .optional()
  .transform((v) => (v === undefined ? undefined : v === "" || v === null ? null : Number(v)));
const optionalText = z.string().optional();
const optionalYear = z.union([z.string(), z.number(), z.null()]).optional().transform((v) => v === undefined ? undefined : v === "" || v === null ? null : Number(v));
const optionalPrice = z.union([z.string(), z.number(), z.null()]).optional().transform((v) => v === undefined ? undefined : v === "" || v === null ? null : Number(v));
const optionalEdition = z.preprocess(
  (value) => value === undefined ? undefined : value === "" || value === null ? null : Number(value),
  z.union([z.number().int().positive(), z.null()]).optional(),
);

const bookFields = {
  volume: optionalText,
  series: z.string().max(255).optional(),
  publication_place: optionalText,
  publication_year: optionalYear,
  binding: optionalText,
  pages: optionalText,
  price: optionalPrice,
  bill_details: optionalText,
  source: optionalText,
  call_number: optionalText,
  remark: optionalText,
};

const newCopiesSchema = z.preprocess((value) => {
  if (typeof value !== "string") return value;
  try { return JSON.parse(value); } catch { return value; }
}, z.array(z.object({
  accessionNumber: z.string().trim().regex(/^[A-Za-z0-9._/-]{1,30}$/, "Each copy needs a valid accession number."),
  shelfNumber: z.string().trim().max(50).optional().default(""),
  acquisitionDate: z.string().refine((value) => {
    if (value === "") return true;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  }, "Enter a valid acquisition date in YYYY-MM-DD format.").optional().default(""),
  remarks: z.string().trim().max(2000).optional().default(""),
})).min(1, "At least one physical copy with an accession number is required.").superRefine((copies, context) => {
  const seen = new Set();
  copies.forEach((copy, index) => {
    const normalized = copy.accessionNumber.toLowerCase();
    if (seen.has(normalized)) context.addIssue({ code: z.ZodIssueCode.custom, path: [index, "accessionNumber"], message: "Accession numbers must be unique in this submission." });
    seen.add(normalized);
  });
}));

const createBookSchema = z.object({
  body: z.object({
    isbn: z.union([z.string().min(3, "ISBN must contain at least 3 characters."), z.literal("")]).optional(),
    title: z.string().min(1, "Title is required."),
    author_id: numericStringOptional,
    author_name: z.string().max(150).optional(),
    publisher_id: numericStringOptional,
    category_id: numericStringOptional,
    edition: optionalEdition,
    language: z.string().optional(),
    shelf_number: z.string().optional(),
    copies: newCopiesSchema,
    description: z.string().optional(),
    ...bookFields,
  }),
  query: z.object({}).optional(),
  params: z.object({}).optional(),
});

const updateBookSchema = z.object({
  body: z.object({
    isbn: z.union([z.string().min(3), z.literal("")]).optional(),
    title: z.string().min(1).optional(),
    author_id: numericStringOptional,
    publisher_id: numericStringOptional,
    category_id: numericStringOptional,
    edition: optionalEdition,
    language: z.string().optional(),
    shelf_number: z.string().optional(),
    description: z.string().optional(),
    ...bookFields,
  }),
  query: z.object({}).optional(),
  params: idParam,
});

const bookIdParamSchema = z.object({
  body: z.object({}).optional(),
  query: z.object({}).optional(),
  params: idParam,
});

const bookStatusSchema = z.object({
  body: z.object({ is_active: z.boolean() }),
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
    missing_field: z.enum(["isbn", "author", "publisher", "category", "edition", "publication_year", "language", "price", "publication_place", "call_number", "shelf_number", "description"]).optional(),
    include_archived: z.enum(["true", "false"]).optional(),
    archived_only: z.enum(["true", "false"]).optional(),
    page: z.string().optional(),
    limit: z.string().optional(),
  }),
  params: z.object({}).optional(),
});

module.exports = { createBookSchema, updateBookSchema, bookIdParamSchema, bookStatusSchema, listBooksSchema };
