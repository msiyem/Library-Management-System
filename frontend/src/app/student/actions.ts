"use server";

import { private_api_call } from "@/actions/private_api_call";
import { ActionResult } from "@/types/api";
import { StudentDashboard } from "@/types/dashboard";
import { BorrowRequestResponse } from "@/types/borrow-request";

export async function getStudentDashboard(): Promise<ActionResult<StudentDashboard>> {
  try {
    return await private_api_call<StudentDashboard>({ path: "dashboard/student", method: "GET" });
  } catch (error) {
    console.error("getStudentDashboard failed:", error);
    return { success: false, data: null, message: "Failed to load dashboard" };
  }
}

export async function createBorrowRequestAction(bookId: number, bookCopyId?: number): Promise<ActionResult<BorrowRequestResponse>> {
  try {
    return await private_api_call<BorrowRequestResponse>({
      path: "borrow/requests",
      method: "POST",
      body: { book_id: bookId, ...(bookCopyId ? { book_copy_id: bookCopyId } : {}) },
    });
  } catch (error) {
    console.error("createBorrowRequestAction failed:", error);
    return { success: false, data: null, message: error instanceof Error ? error.message : "Failed to send borrow request" };
  }
}
