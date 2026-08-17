"use server";

import { private_api_call } from "@/actions/private_api_call";
import { ActionResult } from "@/types/api";
import { CategoryResponse } from "@/types/category";

interface CategoryInput {
  name: string;
  description?: string;
}

export async function createCategoryAction(input: CategoryInput): Promise<ActionResult<CategoryResponse>> {
  try {
    return await private_api_call<CategoryResponse>({ path: "categories", method: "POST", body: input });
  } catch (error) {
    console.error("createCategoryAction failed:", error);
    return { success: false, data: null, message: error instanceof Error ? error.message : "Failed to create category" };
  }
}

export async function updateCategoryAction(id: number, input: CategoryInput): Promise<ActionResult<CategoryResponse>> {
  try {
    return await private_api_call<CategoryResponse>({ path: `categories/${id}`, method: "PUT", body: input });
  } catch (error) {
    console.error("updateCategoryAction failed:", error);
    return { success: false, data: null, message: error instanceof Error ? error.message : "Failed to update category" };
  }
}

export async function deleteCategoryAction(id: number): Promise<ActionResult<null>> {
  try {
    return await private_api_call<null>({ path: `categories/${id}`, method: "DELETE" });
  } catch (error) {
    console.error("deleteCategoryAction failed:", error);
    return { success: false, data: null, message: error instanceof Error ? error.message : "Failed to delete category" };
  }
}
