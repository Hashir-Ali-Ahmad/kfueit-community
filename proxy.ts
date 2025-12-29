import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

export async function proxy(req: NextRequest) {
  const token = await getToken({
    req,
    secret: process.env.NEXTAUTH_SECRET,
  });

  const pathname = req.nextUrl.pathname;

  // Redirect logged-in users away from login page
  if (pathname.startsWith("/login") && token) {
    return NextResponse.redirect(new URL("/", req.url));
  }

  // Public routes
  if (
    pathname === "/" ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/api/auth")
  ) {
    return NextResponse.next();
  }

  // Not logged in
  if (!token) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  const role = token.role as string;
  const badges = (token.badges as string[]) || [];

  // Role-based route protection
  if (pathname.startsWith("/super-admin") && role !== "SUPER_ADMIN" && role !== "OWNER") {
    return NextResponse.redirect(new URL("/unauthorized", req.url));
  }

  if (
    pathname.startsWith("/admin") &&
    !["MODERATOR", "ADMIN", "SUPER_ADMIN", "OWNER"].includes(role)
  ) {
    return NextResponse.redirect(new URL("/unauthorized", req.url));
  }

  if (pathname.startsWith("/harassment")) {
    const isCommittee = badges.includes("HARASSMENT_COMMITTEE");
    const isOwnerOrSuper = role === "SUPER_ADMIN" || role === "OWNER";
    
    if (!isCommittee && !isOwnerOrSuper) {
      return NextResponse.redirect(new URL("/unauthorized", req.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/super-admin/:path*",
    "/harassment/:path*",
    "/submit/:path*",
  ],
};
