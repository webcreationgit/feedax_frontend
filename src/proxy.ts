import { NextResponse, type NextRequest } from "next/server";

import { SESSION_COOKIE_NAME } from "@/lib/auth/constants";
import { loginPath } from "@/lib/auth/redirects";

/**
 * Optimistic guard only. It checks for the presence of the HttpOnly session
 * cookie so anonymous requests get a real HTTP redirect before any protected
 * shell is sent. Token validity, account status and role access are enforced
 * by the server session helpers in each guarded layout.
 */
export function proxy(request: NextRequest) {
  const hasSession = Boolean(request.cookies.get(SESSION_COOKIE_NAME)?.value);

  if (hasSession) return NextResponse.next();

  const next = `${request.nextUrl.pathname}${request.nextUrl.search}`;
  const loginUrl = new URL(loginPath(next), request.url);

  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/admin/:path*", "/staff/:path*", "/farmer/:path*"]
};
