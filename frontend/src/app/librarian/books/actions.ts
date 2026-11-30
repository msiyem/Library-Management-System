"use server";

import { private_api_call } from "@/actions/private_api_call";
import { private_multipart_api_call } from "@/actions/private_multipart_api_call";
import { ActionResult } from "@/types/api";
import { BookResponse } from "@/types/book";

export async function createBookAction(formData: FormData): Promise<ActionResult<BookResponse>> {
  try {
    return await private_multipart_api_call<BookResponse>({ path: "books", method: "POST", formData });
  } catch (error) {
    console.error("createBookAction failed:", error);
    return { success: false, data: null, message: error instanceof Error ? error.message : "Failed to create book" };
  }
}

export async function updateBookAction(id: number, formData: FormData): Promise<ActionResult<BookResponse>> {
  try {
    return await private_multipart_api_call<BookResponse>({ path: `books/${id}`, method: "PUT", formData });
  } catch (error) {
    console.error("updateBookAction failed:", error);
    return { success: false, data: null, message: error instanceof Error ? error.message : "Failed to update book" };
  }
}

export async function importBooksFromFileAction(formData: FormData): Promise<ActionResult<{ imported: number; created: number; merged: number; failed: number; errors: { row: number; message: string }[] }>> {
  try {
    return await private_multipart_api_call<{ imported: number; created: number; merged: number; failed: number; errors: { row: number; message: string }[] }>({ path: "books/import", method: "POST", formData });
  } catch (error) {
    console.error("importBooksFromFileAction failed:", error);
    return { success: false, data: null, message: error instanceof Error ? error.message : "Failed to import books" };
  }
}

export async function deleteBookAction(id: number): Promise<ActionResult<null>> {
  try {
    return await private_api_call<null>({ path: `books/${id}`, method: "DELETE" });
  } catch (error) {
    console.error("deleteBookAction failed:", error);
    return { success: false, data: null, message: error instanceof Error ? error.message : "Failed to delete book" };
  }
}
