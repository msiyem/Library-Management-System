import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { BASE_URL } from "@/lib/const";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const token = (await cookies()).get("token")?.value;
  if (!token) return NextResponse.json({ message: "Authentication required." }, { status: 401 });

  try {
    const upstream = await fetch(`${BASE_URL}/database-backups`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, Accept: "application/gzip, application/json" },
      cache: "no-store",
      signal: request.signal,
    });

    if (!upstream.ok) {
      const payload = await upstream.json().catch(() => null);
      return NextResponse.json(
        { message: payload?.message || "The database backup could not be generated." },
        { status: upstream.status, headers: { "Cache-Control": "no-store" } },
      );
    }
    if (!upstream.body) return NextResponse.json({ message: "The backup service returned an empty response." }, { status: 502 });

    const headers = new Headers({
      "Content-Type": "application/gzip",
      "Content-Disposition": upstream.headers.get("content-disposition") || "attachment; filename=\"iict_library_backup.sql.gz\"",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    });
    const contentLength = upstream.headers.get("content-length");
    if (contentLength) headers.set("Content-Length", contentLength);
    return new Response(upstream.body, { status: 200, headers });
  } catch {
    return NextResponse.json({ message: "Could not reach the database backup service." }, { status: 502 });
  }
}
