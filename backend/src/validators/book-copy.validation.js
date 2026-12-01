const { z } = require("zod");

const accessionNumber = z.string().trim().regex(/^[A-Za-z0-9._/-]{1,30}$/, "Accession number must be at most 30 letters, digits, or - / . _ characters.");
const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => {
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}, "Enter a valid acquisition date.");

const listBookCopiesSchema = z.object({
  body: z.object({}).optional(),
  query: z.object({ status: z.enum(["available", "borrowed", "lost", "damaged", "maintenance", "archived"]).optional(), page: z.string().optional(), limit: z.string().optional() }),
  params: z.object({ id: z.coerce.number().int().positive() }),
});

const addBookCopiesSchema = z.object({
  body: z.object({
    register_legacy: z.boolean().optional().default(false),
    copies: z.array(z.object({
      accessionNumber,
      shelfNumber: z.string().trim().max(50).optional().default(""),
      acquisitionDate: z.union([dateOnly, z.literal("")]).optional().default(""),
      remarks: z.string().trim().max(2000).optional().default(""),
    })).min(1).max(500).superRefine((copies, context) => {
      const seen = new Set();
      copies.forEach((copy, index) => {
        const key = copy.accessionNumber.toLowerCase();
        if (seen.has(key)) context.addIssue({ code: z.ZodIssueCode.custom, path: [index, "accessionNumber"], message: "Accession numbers must be unique in this submission." });
        seen.add(key);
      });
    }),
  }),
  query: z.object({}).optional(),
  params: z.object({ id: z.coerce.number().int().positive() }),
});

const updateBookCopySchema = z.object({
  body: z.object({
    accessionNumber: z.union([accessionNumber, z.literal("")]).nullable().optional(),
    status: z.enum(["available", "lost", "damaged", "maintenance", "archived"]).optional(),
    shelfNumber: z.string().trim().max(50).nullable().optional(),
    acquisitionDate: z.union([dateOnly, z.literal(""), z.null()]).optional(),
    remarks: z.string().trim().max(2000).nullable().optional(),
  }).refine((value) => Object.keys(value).length > 0, "Provide at least one copy field to update."),
  query: z.object({}).optional(),
  params: z.object({ copyId: z.coerce.number().int().positive() }),
});

const copyIdParamSchema = z.object({ body: z.object({}).optional(), query: z.object({}).optional(), params: z.object({ copyId: z.coerce.number().int().positive() }) });

const searchBookCopiesSchema = z.object({
  body: z.object({}).optional(),
  query: z.object({ q: z.string().trim().min(1), page: z.string().optional(), limit: z.string().optional() }),
  params: z.object({}).optional(),
});

const assignAllAccessionsSchema = z.object({
  body: z.object({ startAccession: accessionNumber, endAccession: accessionNumber }),
  query: z.object({}).optional(),
  params: z.object({ id: z.coerce.number().int().positive() }),
});

module.exports = { listBookCopiesSchema, addBookCopiesSchema, updateBookCopySchema, copyIdParamSchema, searchBookCopiesSchema, assignAllAccessionsSchema };
