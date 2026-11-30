"use server";

import { private_api_call } from "@/actions/private_api_call";
import { ActionResult, PagedResult } from "@/types/api";
import { BorrowResponse } from "@/types/borrow";

export async function getActiveBorrows(params: { page?: number; limit?: number; search?: string }): Promise<
  ActionResult<PagedResult<BorrowResponse>>
> {
  try {
    const query = new URLSearchParams();
    query.set("status", "borrowed");
    query.set("page", String(params.page ?? 1));
    query.set("limit", String(params.limit ?? 15));
    if (params.search?.trim()) query.set("search", params.search.trim());

    const result = await private_api_call<{ borrows: BorrowResponse[]; meta: PagedResult<BorrowResponse>["meta"] }>({
      path: `borrow?${query.toString()}`,
      method: "GET",
    });

    if (!result.success || !result.data) return { success: false, data: null, message: result.message };
    return { success: true, data: { items: result.data.borrows, meta: result.data.meta } };
  } catch (error) {
    console.error("getActiveBorrows failed:", error);
    return { success: false, data: null, message: "Failed to load active borrows" };
  }
}

export async function issueBookAction(input: {
  bookId: number;
  bookCopyId: number;
  studentId: number;
  issueDate: string;
}): Promise<ActionResult<BorrowResponse>> {
  try {
    return await private_api_call<BorrowResponse>({
      path: "borrow/issue",
      method: "POST",
      body: { book_id: input.bookId, book_copy_id: input.bookCopyId, student_id: input.studentId, issue_date: input.issueDate },
    });
  } catch (error) {
    console.error("issueBookAction failed:", error);
    return { success: false, data: null, message: error instanceof Error ? error.message : "Failed to issue book" };
  }
}

export async function returnBookAction(transactionId: number): Promise<ActionResult<BorrowResponse>> {
  try {
    return await private_api_call<BorrowResponse>({ path: `borrow/${transactionId}/return`, method: "POST" });
  } catch (error) {
    console.error("returnBookAction failed:", error);
    return { success: false, data: null, message: error instanceof Error ? error.message : "Failed to return book" };
  }
}
