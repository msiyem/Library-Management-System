"use server";

import { public_api_call } from "@/actions/public_api_call";
import { startSession } from "@/actions/auth-session";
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
  try {
    const result = await public_api_call<AuthPayload>({ path: "auth/register", method: "POST", body: input });

    if (result.success && result.data) {
      await startSession(result.data);
    }

    return result;
  } catch (error) {
    console.error("registerAction failed:", error);
    return {
      success: false,
      data: null,
      message: error instanceof Error ? error.message : "Something went wrong. Please try again.",
    };
  }
}
