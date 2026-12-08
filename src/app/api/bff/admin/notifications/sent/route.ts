import { NextResponse, type NextRequest } from "next/server";

import { loadSentNotifications } from "@/features/admin/notifications-center/data";
import { readPage, readParam } from "@/features/admin/params";
import { NO_STORE_HEADERS } from "@/lib/auth/bff";
import { getSessionToken } from "@/lib/auth/session";

/**
 * Read-only BFF proxy for the admin sent-notification history.
 * Parameter allowlist mirrors the server-rendered page: free text is capped
 * at 100 characters (the Laravel `q` limit) and `page` is coerced to ≥ 1.
 */
export async function GET(request: NextRequest) {
  const token = await getSessionToken();

  if (!token) {
    return NextResponse.json(
      { message: "Sign in again to continue." },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  const params = request.nextUrl.searchParams;
  const result = await loadSentNotifications({
    q: readParam(params.get("q")),
    notificationType: readParam(params.get("notification_type"), 50),
    page: readPage(params.get("page")),
  });

  return NextResponse.json(result, { headers: NO_STORE_HEADERS });
}
