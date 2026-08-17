"use server";

import { private_api_call } from "./private_api_call";
import { ActionResult } from "@/types/api";
import { UserResponse } from "@/types/user";

/** Authoritative current-user fetch straight from the backend - used by role layouts to verify
 *  the session is still valid, rather than trusting the cached cookie. */
export async function getCurrentUser(): Promise<ActionResult<UserResponse>> {
  try {
    return await private_api_call<UserResponse>({ path: "auth/me", method: "GET" });
  } catch (error) {
    console.error("getCurrentUser failed:", error);
    return { success: false, data: null, message: "Failed to load current user" };
  }
}
