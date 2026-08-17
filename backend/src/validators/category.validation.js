const { z } = require("zod");

const idParam = z.object({ id: z.coerce.number().int().positive() });

const createCategorySchema = z.object({
  body: z.object({
    name: z.string().min(1, "Category name is required."),
    description: z.string().optional(),
  }),
  query: z.object({}).optional(),
  params: z.object({}).optional(),
});

const updateCategorySchema = z.object({
  body: z.object({
    name: z.string().min(1).optional(),
    description: z.string().optional(),
  }),
  query: z.object({}).optional(),
  params: idParam,
});

const idParamSchema = z.object({ body: z.object({}).optional(), query: z.object({}).optional(), params: idParam });

module.exports = { createCategorySchema, updateCategorySchema, idParamSchema };
