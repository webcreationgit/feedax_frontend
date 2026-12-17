import type { NextRequest } from "next/server";

import { otpVerifyHandler } from "@/lib/auth/handlers";

export async function POST(request: NextRequest) {
  return otpVerifyHandler(request);
}
