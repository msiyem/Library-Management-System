"use server";

import { private_api_call } from "@/actions/private_api_call";
import { ActionResult } from "@/types/api";

export async function changePasswordAction(input: {
  currentPassword: string;
  newPassword: string;
}): Promise<ActionResult<null>> {
  try {
    return await private_api_call<null>({ path: "auth/change-password", method: "PATCH", body: input });
  } catch (error) {
    console.error("changePasswordAction failed:", error);
    return {
      success: false,
      data: null,
      message: error instanceof Error ? error.message : "Failed to change password",
    };
  }
}
