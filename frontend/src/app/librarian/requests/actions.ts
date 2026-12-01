"use server";

import { private_api_call } from "@/actions/private_api_call";
import type { ActionResult, PagedResult } from "@/types/api";
import type { BorrowRequestResponse } from "@/types/borrow-request";

export async function getBorrowRequests(params: { page?: number; limit?: number; search?: string; status?: "pending" | "accepted" | "rejected" | "cancelled" }): Promise<ActionResult<PagedResult<BorrowRequestResponse>>> {
  const query = new URLSearchParams({ page: String(params.page ?? 1), limit: String(params.limit ?? 15) });
  if (params.search?.trim()) query.set("search", params.search.trim());
  if (params.status) query.set("status", params.status);
  const result = await private_api_call<{ requests: BorrowRequestResponse[]; meta: PagedResult<BorrowRequestResponse>["meta"] }>({ path: `borrow/requests?${query}`, method: "GET" });
  if (!result.success || !result.data) return { success: false, data: null, message: result.message };
  return { success: true, data: { items: result.data.requests, meta: result.data.meta } };
}

export async function processBorrowRequest(id: number, action: "accept" | "reject", reason?: string, bookCopyId?: number): Promise<ActionResult<BorrowRequestResponse>> {
  return await private_api_call<BorrowRequestResponse>({ path: `borrow/requests/${id}/${action}`, method: "POST", ...(action === "reject" ? { body: { reason } } : { body: { book_copy_id: bookCopyId } }) });
}
