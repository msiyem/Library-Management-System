"use server";

import { private_api_call } from "@/actions/private_api_call";
import type { ActionResult, PagedResult } from "@/types/api";
import type { BorrowRequestResponse } from "@/types/borrow-request";

export async function getMyBorrowRequests(params: { page?: number; limit?: number }): Promise<ActionResult<PagedResult<BorrowRequestResponse>>> {
  const query = new URLSearchParams({ page: String(params.page ?? 1), limit: String(params.limit ?? 10) });
  const result = await private_api_call<{ requests: BorrowRequestResponse[]; meta: PagedResult<BorrowRequestResponse>["meta"] }>({
    path: `borrow/requests/me?${query.toString()}`,
    method: "GET",
  });
  if (!result.success || !result.data) return { success: false, data: null, message: result.message };
  return { success: true, data: { items: result.data.requests, meta: result.data.meta } };
}
