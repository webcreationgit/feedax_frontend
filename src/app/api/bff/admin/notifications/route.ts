import { NextResponse, type NextRequest } from "next/server";

import { loadNotificationsList } from "@/features/admin/notifications-center/data";
import { readPage } from "@/features/admin/params";
import { NO_STORE_HEADERS } from "@/lib/auth/bff";
import { getSessionToken } from "@/lib/auth/session";

/**
 * Read-only BFF proxy for the signed-in user's personal notification inbox.
 *
 * The browser calls this same-origin route with its HttpOnly session cookie;
 * the token never leaves the server. Laravel scopes the inbox to that user.
 */
export async function GET(request: NextRequest) {
  const token = await getSessionToken();

  if (!token) {
    return NextResponse.json(
      { message: "Sign in again to continue." },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  const page = readPage(request.nextUrl.searchParams.get("page"));
  const result = await loadNotificationsList(page, request.nextUrl.searchParams.get("unread") === "1");

  return NextResponse.json(result, { headers: NO_STORE_HEADERS });
}
