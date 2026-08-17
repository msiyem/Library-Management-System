"use server";

import { private_api_call } from "@/actions/private_api_call";
import { ActionResult } from "@/types/api";
import { LibrarianDashboard } from "@/types/dashboard";

export async function getLibrarianDashboard(): Promise<ActionResult<LibrarianDashboard>> {
  try {
    return await private_api_call<LibrarianDashboard>({ path: "dashboard/librarian", method: "GET" });
  } catch (error) {
    console.error("getLibrarianDashboard failed:", error);
    return { success: false, data: null, message: "Failed to load dashboard" };
  }
}
