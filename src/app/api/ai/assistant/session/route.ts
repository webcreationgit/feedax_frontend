import { NextResponse } from "next/server";

import { callLaravel, LaravelError } from "@/lib/auth/backend";
import { getSessionToken } from "@/lib/auth/session";

/** Mirrors the Laravel `VoiceAssistant::session()` contract. */
export interface AssistantSession {
  signed_url: string;
  language: string;
  personal_data_allowed: boolean;
  expires_in: number;
  session_reference?: string;
  session_token?: string;
}

const NO_STORE_HEADERS = { "Cache-Control": "no-store, max-age=0" } as const;

const ERROR_MESSAGES: Record<number, string> = {
  401: "Sign in again to use the assistant.",
  403: "Your account cannot use the assistant.",
  429: "Too many requests. Please wait a moment.",
  503: "The assistant is temporarily unavailable.",
};

/**
 * The browser never talks to ElevenLabs directly to create a session: the
 * HttpOnly cookie token stays here and Laravel mints the signed URL.
 */
export async function POST() {
  const token = await getSessionToken();

  if (!token) {
    return NextResponse.json(
      { message: ERROR_MESSAGES[401] },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  try {
    const { data } = await callLaravel<AssistantSession>("/ai/assistant/session", {
      method: "POST",
      token,
    });

    return NextResponse.json(data, { headers: NO_STORE_HEADERS });
  } catch (error) {
    const status = error instanceof LaravelError ? error.status : 502;

    return NextResponse.json(
      { message: ERROR_MESSAGES[status] ?? "The assistant is temporarily unavailable." },
      { status, headers: NO_STORE_HEADERS },
    );
  }
}
