import { NextResponse, type NextRequest } from "next/server";

import { loadAdminAnimals, loadAnimalTypes } from "@/features/admin/animals/data";
import { readEnumParam, readPage, readParam } from "@/features/admin/params";
import { NO_STORE_HEADERS } from "@/lib/auth/bff";
import { getSession } from "@/lib/auth/session";

const ANIMAL_STATUSES = [
  "active",
  "sold",
  "deceased",
  "transferred",
  "inactive",
] as const;

/**
 * Read-only BFF proxy for "My Animals".
 *
 * Mirrors the server-rendered page gate: only the `farmer` area may call it.
 * Ownership scoping stays in Laravel — a farmer token only ever receives its
 * own animals, and filter enums are validated before they reach the query.
 */
export async function GET(request: NextRequest) {
  const session = await getSession();

  if (session.status !== "authenticated") {
    return NextResponse.json(
      { message: "Sign in again to continue." },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  if (!session.user.roles.includes("farmer")) {
    return NextResponse.json(
      { message: "Your account cannot view this list." },
      { status: 403, headers: NO_STORE_HEADERS },
    );
  }

  const params = request.nextUrl.searchParams;
  const types = await loadAnimalTypes();

  const result = await loadAdminAnimals({
    q: readParam(params.get("q")),
    farmCode: readParam(params.get("farm"), 50),
    animalType: readEnumParam(
      params.get("type"),
      types.map((type) => type.code),
    ),
    animalStatus: readEnumParam(params.get("status"), ANIMAL_STATUSES),
    gender: "",
    page: readPage(params.get("page")),
  });

  return NextResponse.json(result, { headers: NO_STORE_HEADERS });
}
