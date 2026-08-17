const { z } = require("zod");

const idParam = z.object({ id: z.coerce.number().int().positive() });

const createAuthorSchema = z.object({
  body: z.object({ name: z.string().min(1, "Author name is required.") }),
  query: z.object({}).optional(),
  params: z.object({}).optional(),
});

const updateAuthorSchema = z.object({
  body: z.object({ name: z.string().min(1).optional() }),
  query: z.object({}).optional(),
  params: idParam,
});

const idParamSchema = z.object({ body: z.object({}).optional(), query: z.object({}).optional(), params: idParam });

module.exports = { createAuthorSchema, updateAuthorSchema, idParamSchema };
