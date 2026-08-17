/**
 * Safely reads a fetch Response body without ever throwing. If the backend returns something
 * that isn't valid JSON (a rate limiter responding with plain text, an HTML error page, etc.),
 * calling res.json() directly throws a SyntaxError - this turns that into a clean message
 * instead of an uncaught exception.
 */
export async function safeParseResponse(res: Response): Promise<{ data?: unknown; message?: string }> {
  const contentType = res.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    try {
      const json = await res.json();
      return { data: json?.data, message: json?.message };
    } catch {
      return { message: `The server returned an invalid response (status ${res.status}).` };
    }
  }

  try {
    const text = await res.text();
    return { message: text.trim().slice(0, 300) || `Unexpected response (status ${res.status}).` };
  } catch {
    return { message: `Unexpected response (status ${res.status}).` };
  }
}
