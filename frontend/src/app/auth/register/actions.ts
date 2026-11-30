"use server";

import { ActionResult } from "@/types/api";
import { AuthPayload } from "@/types/user";

interface RegisterInput {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  phone?: string;
}

export async function registerAction(input: RegisterInput): Promise<ActionResult<AuthPayload>> {
  void input;
  return { success: false, data: null, message: "Student self-registration is disabled. Please contact a librarian." };
}
