"use server";

import { BASE_URL } from "@/lib/const";
import { getCookie } from "@/lib/cookies";
import { safeParseResponse } from "@/lib/safe-parse-response";
import { ActionResult } from "@/types/api";

interface MultipartRequestProps {
  path: string;
  method?: "POST" | "PATCH" | "PUT";
  formData: FormData;
}

/** For authenticated multipart/form-data endpoints (book cover uploads). Content-Type is
 *  intentionally NOT set so the browser/runtime can attach the correct multipart boundary. */
export async function private_multipart_api_call<T = unknown>({
  path,
  method = "POST",
  formData,
}: MultipartRequestProps): Promise<ActionResult<T>> {
  try {
    const token = await getCookie("token");

    if (!token) {
      return { success: false, data: null, message: "No authentication token found. Please log in." };
    }

    const res = await fetch(`${BASE_URL}/${path}`, {
      method,
      headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
      body: formData,
      cache: "no-store",
    });

    const parsed = await safeParseResponse(res);

    if (!res.ok) {
      return { success: false, data: (parsed.data as T) ?? null, message: parsed.message || "An error occurred", statusCode: res.status };
    }

    return { success: true, data: parsed.data as T, message: parsed.message || "Request successful", statusCode: res.status };
  } catch (error) {
    console.error("Error in private_multipart_api_call:", error);
    return { success: false, data: null, message: error instanceof Error ? error.message : "An unknown error occurred" };
  }
}
