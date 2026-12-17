import { NextResponse, type NextRequest } from "next/server";

import { callLaravel, LaravelError } from "@/lib/auth/backend";

/**
 * Unauthenticated geography lookup for the registration form. Only region ids
 * and names are returned; Laravel validates the final selection again.
 */
export async function GET(request: NextRequest) {
  const level = request.nextUrl.searchParams.get("level");
  const parentId = request.nextUrl.searchParams.get("parent_id");

  const query = new URLSearchParams({ per_page: "1000" });
  if (level) query.set("level", level);
  if (parentId) query.set("parent_id", parentId);

  try {
    const { data } = await callLaravel<unknown>(`/public/regions?${query.toString()}`);

    return NextResponse.json(
      { regions: data },
      { headers: { "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400" } },
    );
  } catch (error) {
    const status = error instanceof LaravelError && error.status === 422 ? 400 : 502;

    return NextResponse.json({ regions: [], error: true }, { status });
  }
}
