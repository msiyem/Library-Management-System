"use server";

import { public_api_call } from "@/actions/public_api_call";
import { startSession } from "@/actions/auth-session";
import { ActionResult } from "@/types/api";
import { AuthPayload } from "@/types/user";

interface LoginInput {
  email: string;
  password: string;
}

export async function loginAction(input: LoginInput): Promise<ActionResult<AuthPayload>> {
  try {
    const result = await public_api_call<AuthPayload>({ path: "auth/login", method: "POST", body: input });

    if (result.success && result.data) {
      await startSession(result.data);
    }

    return result;
  } catch (error) {
    console.error("loginAction failed:", error);
    return {
      success: false,
      data: null,
      message: error instanceof Error ? error.message : "Something went wrong. Please try again.",
    };
  }
}
