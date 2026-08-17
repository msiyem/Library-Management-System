"use server";

import { private_api_call } from "@/actions/private_api_call";
import { ActionResult } from "@/types/api";
import { AuthorResponse } from "@/types/author";

export async function createAuthorAction(input: { name: string }): Promise<ActionResult<AuthorResponse>> {
  try {
    return await private_api_call<AuthorResponse>({ path: "authors", method: "POST", body: input });
  } catch (error) {
    console.error("createAuthorAction failed:", error);
    return { success: false, data: null, message: error instanceof Error ? error.message : "Failed to create author" };
  }
}

export async function updateAuthorAction(id: number, input: { name: string }): Promise<ActionResult<AuthorResponse>> {
  try {
    return await private_api_call<AuthorResponse>({ path: `authors/${id}`, method: "PUT", body: input });
  } catch (error) {
    console.error("updateAuthorAction failed:", error);
    return { success: false, data: null, message: error instanceof Error ? error.message : "Failed to update author" };
  }
}

export async function deleteAuthorAction(id: number): Promise<ActionResult<null>> {
  try {
    return await private_api_call<null>({ path: `authors/${id}`, method: "DELETE" });
  } catch (error) {
    console.error("deleteAuthorAction failed:", error);
    return { success: false, data: null, message: error instanceof Error ? error.message : "Failed to delete author" };
  }
}
