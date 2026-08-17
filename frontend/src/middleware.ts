import { NextRequest, NextResponse } from "next/server";

const ROLE_PREFIX: Record<string, string> = {
  "/librarian": "librarian",
  "/student": "student",
};

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const matchedPrefix = Object.keys(ROLE_PREFIX).find(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );

  if (!matchedPrefix) return NextResponse.next();

  const token = request.cookies.get("token")?.value;
  const role = request.cookies.get("role")?.value;

  if (!token) {
    const loginUrl = new URL("/auth/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (role && role !== ROLE_PREFIX[matchedPrefix]) {
    const fallback = role === "librarian" ? "/librarian" : "/student";
    return NextResponse.redirect(new URL(fallback, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/librarian/:path*", "/student/:path*"],
};
