"use server";

import { private_api_call } from "@/actions/private_api_call";
import { ActionResult, PagedResult } from "@/types/api";
import { BorrowResponse } from "@/types/borrow";

export async function getMyBorrows(params: {
  status?: string;
  page?: number;
  limit?: number;
}): Promise<ActionResult<PagedResult<BorrowResponse>>> {
  try {
    const query = new URLSearchParams();
    if (params.status) query.set("status", params.status);
    query.set("page", String(params.page ?? 1));
    query.set("limit", String(params.limit ?? 10));

    const result = await private_api_call<{ borrows: BorrowResponse[]; meta: PagedResult<BorrowResponse>["meta"] }>({
      path: `borrow/me?${query.toString()}`,
      method: "GET",
    });

    if (!result.success || !result.data) return { success: false, data: null, message: result.message };
    return { success: true, data: { items: result.data.borrows, meta: result.data.meta } };
  } catch (error) {
    console.error("getMyBorrows failed:", error);
    return { success: false, data: null, message: "Failed to load your borrow history" };
  }
}
