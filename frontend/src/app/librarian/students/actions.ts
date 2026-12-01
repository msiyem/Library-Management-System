"use server";

import { private_api_call } from "@/actions/private_api_call";
import { private_multipart_api_call } from "@/actions/private_multipart_api_call";
import { ActionResult, PagedResult } from "@/types/api";
import { StudentSummary } from "@/types/user";
import { BorrowResponse } from "@/types/borrow";

export interface CreateStudentInput {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  registrationNo: string;
  session: string;
  department: string;
}

export async function createStudentAction(input: CreateStudentInput): Promise<ActionResult<StudentSummary>> {
  try {
    return await private_api_call<StudentSummary>({
      path: "users/students",
      method: "POST",
      body: input,
    });
  } catch (error) {
    console.error("createStudentAction failed:", error);
    return { success: false, data: null, message: error instanceof Error ? error.message : "Could not create student account." };
  }
}

export async function getStudents(params: { search?: string; department?: string; session?: string; page?: number; limit?: number }): Promise<
  ActionResult<PagedResult<StudentSummary> & { departments: string[]; sessions: string[] }>
> {
  try {
    const query = new URLSearchParams();
    query.set("include_inactive", "1");
    if (params.search) query.set("search", params.search);
    if (params.department) query.set("department", params.department);
    if (params.session) query.set("session", params.session);
    query.set("page", String(params.page ?? 1));
    query.set("limit", String(params.limit ?? 15));

    const result = await private_api_call<{ students: StudentSummary[]; meta: PagedResult<StudentSummary>["meta"]; departments: string[]; sessions: string[] }>({
      path: `users/students?${query.toString()}`,
      method: "GET",
    });

    if (!result.success || !result.data) return { success: false, data: null, message: result.message };
    return { success: true, data: { items: result.data.students, meta: result.data.meta, departments: result.data.departments, sessions: result.data.sessions } };
  } catch (error) {
    console.error("getStudents failed:", error);
    return { success: false, data: null, message: "Failed to load students" };
  }
}

export async function getStudentBorrowHistory(
  studentId: number,
  params: { page?: number; limit?: number },
): Promise<ActionResult<{ student: StudentSummary; borrows: BorrowResponse[]; meta: PagedResult<BorrowResponse>["meta"] }>> {
  try {
    const query = new URLSearchParams();
    query.set("page", String(params.page ?? 1));
    query.set("limit", String(params.limit ?? 10));

    return await private_api_call<{ student: StudentSummary; borrows: BorrowResponse[]; meta: PagedResult<BorrowResponse>["meta"] }>({
      path: `borrow/student/${studentId}?${query.toString()}`,
      method: "GET",
    });
  } catch (error) {
    console.error("getStudentBorrowHistory failed:", error);
    return { success: false, data: null, message: "Failed to load student history" };
  }
}

export interface StudentImportSummary {
  totalRecords: number;
  successful: number;
  failed: number;
  duplicate: number;
  validationErrors: Array<{ row: number; errors: string[] }>;
}

export async function importStudentsFromExcel(formData: FormData): Promise<ActionResult<StudentImportSummary>> {
  return private_multipart_api_call<StudentImportSummary>({
    path: "users/students/import",
    method: "POST",
    formData,
  });
}

export async function setStudentActiveAction(id: number, isActive: boolean): Promise<ActionResult<StudentSummary>> {
  return private_api_call<StudentSummary>({
    path: `users/students/${id}/status`,
    method: "PATCH",
    body: { is_active: isActive },
  });
}
