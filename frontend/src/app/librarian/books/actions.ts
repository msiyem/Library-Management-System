"use server";

import { private_api_call } from "@/actions/private_api_call";
import { private_multipart_api_call } from "@/actions/private_multipart_api_call";
import { ActionResult } from "@/types/api";
import { BookResponse } from "@/types/book";

export interface BookCopyResponse { id: number; accessionNumber: string | null; status: string; shelfNumber?: string | null; acquisitionDate?: string | null; remarks?: string | null; currentBorrowerName?: string | null; dueDate?: string | null; }

export async function getBookCopiesAction(bookId: number, status?: string): Promise<ActionResult<BookCopyResponse[]>> {
  try {
    const query = status ? `?status=${encodeURIComponent(status)}` : "";
    const result = await private_api_call<{ copies: BookCopyResponse[] }>({ path: `books/${bookId}/copies${query}`, method: "GET" });
    return result.success && result.data ? { success: true, data: result.data.copies } : { success: false, data: null, message: result.message };
  } catch (error) { return { success: false, data: null, message: error instanceof Error ? error.message : "Failed to load physical copies" }; }
}
export async function addBookCopiesAction(bookId: number, copies: { accessionNumber: string; shelfNumber?: string; acquisitionDate?: string; remarks?: string }[], registerLegacy = false): Promise<ActionResult<{ copies: BookCopyResponse[] }>> { return private_api_call({ path: `books/${bookId}/copies`, method: "POST", body: { copies, register_legacy: registerLegacy } }); }
export async function updateBookCopyAction(copyId: number, body: Record<string, unknown>): Promise<ActionResult<BookCopyResponse>> { return private_api_call({ path: `books/copies/${copyId}`, method: "PATCH", body }); }
export async function deleteBookCopyAction(copyId: number): Promise<ActionResult<null>> { return private_api_call({ path: `books/copies/${copyId}`, method: "DELETE" }); }
export async function assignAllAccessionsAction(bookId: number, startAccession: string, endAccession: string): Promise<ActionResult<{ assigned: { id: number; accessionNumber: string }[]; unassignedCount: number; generatedCount: number }>> { return private_api_call({ path: `books/${bookId}/copies/assign-accessions`, method: "POST", body: { startAccession, endAccession } }); }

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

export async function updateBookDetailsAction(id: number, body: Record<string, string | number | null>): Promise<ActionResult<BookResponse>> {
  try {
    return await private_api_call<BookResponse>({ path: `books/${id}`, method: "PUT", body });
  } catch (error) {
    return { success: false, data: null, message: error instanceof Error ? error.message : "Failed to update book" };
  }
}

export async function importBooksFromFileAction(formData: FormData): Promise<ActionResult<{ imported: number; created: number; merged: number; matched: number; copiesCreated: number; copiesWithoutAccession: number; failed: number; errors: { row: number; message: string }[] }>> {
  try {
    return await private_multipart_api_call<{ imported: number; created: number; merged: number; matched: number; copiesCreated: number; copiesWithoutAccession: number; failed: number; errors: { row: number; message: string }[] }>({ path: "books/import", method: "POST", formData });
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

export async function setBookActiveAction(id: number, isActive: boolean): Promise<ActionResult<null>> {
  try {
    return await private_api_call<null>({ path: `books/${id}/status`, method: "PATCH", body: { is_active: isActive } });
  } catch (error) {
    return { success: false, data: null, message: error instanceof Error ? error.message : "Failed to update book status" };
  }
}
