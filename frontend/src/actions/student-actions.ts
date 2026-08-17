"use server";

import { private_api_call } from "./private_api_call";
import { StudentSummary } from "@/types/user";

/** Librarian-only: quick student lookup used by the issue-book dialog and the student-history
 *  report form. */
export async function searchStudentsAction(query: string): Promise<StudentSummary[]> {
  try {
    const result = await private_api_call<{ students: StudentSummary[] }>({
      path: `users/students?search=${encodeURIComponent(query)}&limit=10`,
      method: "GET",
    });
    return result.success && result.data ? result.data.students : [];
  } catch (error) {
    console.error("searchStudentsAction failed:", error);
    return [];
  }
}
