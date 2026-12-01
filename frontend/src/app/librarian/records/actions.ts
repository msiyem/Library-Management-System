"use server";

import { private_api_call } from "@/actions/private_api_call";
import { ActionResult, PagedResult } from "@/types/api";
import { BorrowResponse } from "@/types/borrow";

export async function getAllBorrowRecords(params: {
  status?: string;
  from?: string;
  to?: string;
  search?: string;
  page?: number;
  limit?: number;
}): Promise<ActionResult<PagedResult<BorrowResponse>>> {
  try {
    const query = new URLSearchParams();
    if (params.status) query.set("status", params.status);
    if (params.from) query.set("from", params.from);
    if (params.to) query.set("to", params.to);
    if (params.search?.trim()) query.set("search", params.search.trim());
    query.set("page", String(params.page ?? 1));
    query.set("limit", String(params.limit ?? 15));

    const result = await private_api_call<{ borrows: BorrowResponse[]; meta: PagedResult<BorrowResponse>["meta"] }>({
      path: `borrow?${query.toString()}`,
      method: "GET",
    });

    if (!result.success || !result.data) return { success: false, data: null, message: result.message };
    return { success: true, data: { items: result.data.borrows, meta: result.data.meta } };
  } catch (error) {
    console.error("getAllBorrowRecords failed:", error);
    return { success: false, data: null, message: "Failed to load borrow records" };
  }
}
