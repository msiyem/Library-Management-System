"use server";

import { private_api_call } from "./private_api_call";
import { ActionResult } from "@/types/api";
import { CategoryResponse } from "@/types/category";

export async function getCategories(): Promise<ActionResult<CategoryResponse[]>> {
  try {
    const result = await private_api_call<{ categories: CategoryResponse[] }>({ path: "categories", method: "GET" });
    if (!result.success || !result.data) return { success: false, data: null, message: result.message };
    return { success: true, data: result.data.categories };
  } catch (error) {
    console.error("getCategories failed:", error);
    return { success: false, data: null, message: "Failed to load categories" };
  }
}
