import type { NextRequest } from "next/server";

import { otpRequestHandler } from "@/lib/auth/handlers";

export async function POST(request: NextRequest) {
  return otpRequestHandler(request);
}
