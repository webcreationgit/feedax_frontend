import { NextResponse, type NextRequest } from "next/server";

import { loadAdminFarmers } from "@/features/admin/data";
import { readEnumParam, readPage, readParam } from "@/features/admin/params";
import { hasAdminPermission } from "@/features/navigation/admin-navigation";
import { NO_STORE_HEADERS } from "@/lib/auth/bff";
import { getSession } from "@/lib/auth/session";

const MEMBERSHIP_STATUSES = [
  "pending",
  "active",
  "suspended",
  "inactive",
  "closed",
] as const;
const FARMER_TYPES = ["feedax", "non_feedax", "unknown"] as const;

/**
 * Read-only BFF proxy for the admin farmer directory.
 *
 * Mirrors the server-rendered page gate (`farmer.view`), validates every enum
 * filter before it reaches the query, and keeps the session token server-side.
 */
export async function GET(request: NextRequest) {
  const session = await getSession();

  if (session.status !== "authenticated") {
    return NextResponse.json(
      { message: "Sign in again to continue." },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  if (
    !hasAdminPermission(
      session.user.roles,
      session.user.permissions,
      "farmer.view",
    )
  ) {
    return NextResponse.json(
      { message: "Your account cannot view the farmer directory." },
      { status: 403, headers: NO_STORE_HEADERS },
    );
  }

  const params = request.nextUrl.searchParams;
  const result = await loadAdminFarmers({
    q: readParam(params.get("q")),
    membershipStatus: readEnumParam(
      params.get("membership"),
      MEMBERSHIP_STATUSES,
    ),
    farmerType: readEnumParam(params.get("type"), FARMER_TYPES),
    page: readPage(params.get("page")),
  });

  return NextResponse.json(result, { headers: NO_STORE_HEADERS });
}
