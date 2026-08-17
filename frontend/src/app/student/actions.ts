"use server";

import { private_api_call } from "@/actions/private_api_call";
import { ActionResult } from "@/types/api";
import { StudentDashboard } from "@/types/dashboard";

export async function getStudentDashboard(): Promise<ActionResult<StudentDashboard>> {
  try {
    return await private_api_call<StudentDashboard>({ path: "dashboard/student", method: "GET" });
  } catch (error) {
    console.error("getStudentDashboard failed:", error);
    return { success: false, data: null, message: "Failed to load dashboard" };
  }
}
