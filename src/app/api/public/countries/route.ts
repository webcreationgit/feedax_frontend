import { connection, NextResponse } from "next/server";

import { callLaravel, LaravelError } from "@/lib/auth/backend";

/**
 * Enabled countries for the registration form. Only public configuration is
 * returned; Laravel validates the selected country and mobile again.
 */
export async function GET() {
  await connection();
  try {
    const { data } = await callLaravel<unknown>("/public/countries");

    return NextResponse.json(
      { countries: Array.isArray(data) ? data : [] },
      { headers: { "Cache-Control": "no-store, max-age=0" } },
    );
  } catch (error) {
    const status = error instanceof LaravelError ? 502 : 502;

    return NextResponse.json({ countries: [], error: true }, { status });
  }
}
