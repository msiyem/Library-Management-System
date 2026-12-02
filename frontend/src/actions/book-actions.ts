"use server";

import { private_api_call } from "./private_api_call";
import { ActionResult, PagedResult } from "@/types/api";
import { BookFilters, BookResponse } from "@/types/book";

function buildQuery(filters: BookFilters): string {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.isbn) params.set("isbn", filters.isbn);
  if (filters.author) params.set("author", filters.author);
  if (filters.publisher) params.set("publisher", filters.publisher);
  if (filters.category) params.set("category", filters.category);
  if (filters.availability) params.set("availability", filters.availability);
  if (filters.missingField) params.set("missing_field", filters.missingField);
  if (filters.includeArchived) params.set("include_archived", "true");
  if (filters.archivedOnly) params.set("archived_only", "true");
  params.set("page", String(filters.page ?? 1));
  params.set("limit", String(filters.limit ?? 12));
  return params.toString();
}

export async function getBooks(filters: BookFilters = {}): Promise<ActionResult<PagedResult<BookResponse>>> {
  try {
    const result = await private_api_call<{ books: BookResponse[]; meta: PagedResult<BookResponse>["meta"] }>({
      path: `books?${buildQuery(filters)}`,
      method: "GET",
    });

    if (!result.success || !result.data) return { success: false, data: null, message: result.message, statusCode: result.statusCode };
    return { success: true, data: { items: result.data.books, meta: result.data.meta }, statusCode: result.statusCode };
  } catch (error) {
    console.error("getBooks failed:", error);
    return { success: false, data: null, message: "Failed to load books" };
  }
}

export async function getBookById(id: number): Promise<ActionResult<BookResponse>> {
  try {
    return await private_api_call<BookResponse>({ path: `books/${id}`, method: "GET" });
  } catch (error) {
    console.error("getBookById failed:", error);
    return { success: false, data: null, message: "Failed to load book" };
  }
}
