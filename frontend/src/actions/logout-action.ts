"use server";

import { redirect } from "next/navigation";
import { private_api_call } from "./private_api_call";
import { endSession } from "./auth-session";

export async function logoutAction() {
  try {
    await private_api_call({ path: "auth/logout", method: "POST" });
  } catch (error) {
    console.error("logoutAction: backend logout call failed, clearing session anyway:", error);
  } finally {
    await endSession();
  }
  redirect("/auth/login");
}
