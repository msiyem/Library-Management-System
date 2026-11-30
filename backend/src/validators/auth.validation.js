const { z } = require("zod");

const loginSchema = z.object({
  body: z.object({
    email: z.string().email("A valid email is required."),
    password: z.string().min(1, "Password is required."),
  }),
  query: z.object({}).optional(),
  params: z.object({}).optional(),
});

const registerSchema = z.object({
  body: z.object({
    name: z.string().min(1, "Name is required."),
    email: z.string().email("A valid email is required."),
    password: z.string().min(6, "Password must be at least 6 characters."),
    confirmPassword: z.string().min(1, "Please confirm your password."),
    phone: z.string().optional(),
  }).refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  }),
  query: z.object({}).optional(),
  params: z.object({}).optional(),
});

const changePasswordSchema = z.object({
  body: z.object({
    currentPassword: z.string().min(1, "Current password is required."),
    newPassword: z.string().min(6, "New password must be at least 6 characters."),
  }),
  query: z.object({}).optional(),
  params: z.object({}).optional(),
});

const studentStatusSchema = z.object({
  body: z.object({ is_active: z.coerce.boolean() }),
  query: z.object({}).optional(),
  params: z.object({ id: z.coerce.number().int().positive() }),
});

module.exports = { loginSchema, registerSchema, changePasswordSchema, studentStatusSchema };
