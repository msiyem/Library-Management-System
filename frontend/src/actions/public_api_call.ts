"use server";

import { BASE_URL } from "@/lib/const";
import { safeParseResponse } from "@/lib/safe-parse-response";
import { ActionResult } from "@/types/api";

interface RequestProps {
  path: string;
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  cache?: RequestCache;
}

export async function public_api_call<T = unknown>({
  path,
  method = "GET",
  body,
  cache = "no-store",
}: RequestProps): Promise<ActionResult<T>> {
  try {
    const res = await fetch(`${BASE_URL}/${path}`, {
      method,
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: body ? JSON.stringify(body) : undefined,
      cache,
    });

    const parsed = await safeParseResponse(res);

    if (!res.ok) {
      return { success: false, data: (parsed.data as T) ?? null, message: parsed.message || "An error occurred", statusCode: res.status };
    }

    return { success: true, data: parsed.data as T, message: parsed.message || "Request successful", statusCode: res.status };
  } catch (error) {
    console.error("Error in public_api_call:", error);
    return { success: false, data: null, message: error instanceof Error ? error.message : "An unknown error occurred" };
  }
}
