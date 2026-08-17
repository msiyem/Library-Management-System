"use server";

import { setCookie, deleteCookie } from "@/lib/cookies";
import { AuthPayload } from "@/types/user";

const TOKEN_MAX_AGE = 60 * 60 * 24 * 7; // 7 days, matches backend JWT_EXPIRES_IN default

export async function startSession(payload: AuthPayload) {
  await setCookie("token", payload.token, TOKEN_MAX_AGE);
  await setCookie("role", payload.user.role, TOKEN_MAX_AGE);
  await setCookie("user", JSON.stringify(payload.user), TOKEN_MAX_AGE);
}

export async function endSession() {
  await deleteCookie("token");
  await deleteCookie("role");
  await deleteCookie("user");
}
