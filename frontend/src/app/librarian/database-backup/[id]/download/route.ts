import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { BASE_URL } from "@/lib/const";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d+$/.test(id) || Number(id) < 1) return NextResponse.json({ message: "Invalid backup ID." }, { status: 400 });
  const token = (await cookies()).get("token")?.value;
  if (!token) return NextResponse.json({ message: "Authentication required." }, { status: 401 });

  try {
    const upstream = await fetch(`${BASE_URL}/database-backups/${id}/download`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!upstream.ok) {
      const message = await upstream.text();
      return new Response(message || "Could not download this backup.", {
        status: upstream.status,
        headers: { "Content-Type": upstream.headers.get("content-type") || "text/plain", "Cache-Control": "no-store" },
      });
    }
    const headers = new Headers({
      "Content-Type": upstream.headers.get("content-type") || "application/gzip",
      "Content-Disposition": upstream.headers.get("content-disposition") || "attachment",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    });
    const contentLength = upstream.headers.get("content-length");
    if (contentLength) headers.set("Content-Length", contentLength);
    return new Response(upstream.body, { status: 200, headers });
  } catch {
    return NextResponse.json({ message: "Could not reach the backup service." }, { status: 502 });
  }
}
