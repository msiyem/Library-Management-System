"use server";

import { private_api_call } from "./private_api_call";
import { ActionResult } from "@/types/api";
import { AuthorResponse } from "@/types/author";

export async function getAuthors(): Promise<ActionResult<AuthorResponse[]>> {
  try {
    const result = await private_api_call<{ authors: AuthorResponse[] }>({ path: "authors", method: "GET" });
    if (!result.success || !result.data) return { success: false, data: null, message: result.message };
    return { success: true, data: result.data.authors };
  } catch (error) {
    console.error("getAuthors failed:", error);
    return { success: false, data: null, message: "Failed to load authors" };
  }
}
