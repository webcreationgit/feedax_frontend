import { NextResponse } from "next/server";

import { callLaravel, LaravelError } from "@/lib/auth/backend";
import { getSessionToken } from "@/lib/auth/session";

interface EndedSession {
  session_reference: string;
  status: string;
  ended_at: string | null;
}

const NO_STORE_HEADERS = { "Cache-Control": "no-store, max-age=0" } as const;

/**
 * Closes the recorded conversation so its duration is logged. The reference is
 * re-validated by Laravel against the authenticated user, so it cannot be used
 * to close someone else's session.
 */
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ reference: string }> },
) {
  const token = await getSessionToken();

  if (!token) {
    return NextResponse.json(
      { message: "Sign in again to use the assistant." },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  const { reference } = await params;

  try {
    const { data } = await callLaravel<EndedSession>(
      `/ai/assistant/session/${encodeURIComponent(reference)}/end`,
      { method: "POST", token },
    );

    return NextResponse.json(data, { headers: NO_STORE_HEADERS });
  } catch (error) {
    const status = error instanceof LaravelError ? error.status : 502;

    return NextResponse.json(
      { message: "The conversation could not be closed." },
      { status, headers: NO_STORE_HEADERS },
    );
  }
}
