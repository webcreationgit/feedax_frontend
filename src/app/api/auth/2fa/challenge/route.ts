import type { NextRequest } from "next/server";

import { twoFactorChallengeHandler } from "@/lib/auth/handlers";

export async function POST(request: NextRequest) {
  return twoFactorChallengeHandler(request);
}
