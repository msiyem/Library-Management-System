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

const createStudentSchema = z.object({
  body: z.object({
    firstName: z.string().trim().min(1, "First name is required.").max(74),
    lastName: z.string().trim().min(1, "Last name is required.").max(74),
    email: z.string().trim().email("A valid email is required.").max(150).transform((value) => value.toLowerCase()),
    password: z.string().min(6, "Password must be at least 6 characters."),
    registrationNo: z.string().trim().min(1, "Registration number is required.").max(100),
    session: z.string().trim().min(1, "Session is required.").max(100),
    department: z.enum(["SWE", "CSE", "EEE"]),
  }),
  query: z.object({}).optional(),
  params: z.object({}).optional(),
});

module.exports = { loginSchema, registerSchema, changePasswordSchema, studentStatusSchema, createStudentSchema };
