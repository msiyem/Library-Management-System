import "server-only";

import { getCookie } from "@/lib/cookies";
import { UserResponse } from "@/types/user";

export async function getCachedUser(): Promise<UserResponse | null> {
  const raw = await getCookie("user");
  if (!raw) return null;
  try {
    return JSON.parse(raw) as UserResponse;
  } catch {
    return null;
  }
}
