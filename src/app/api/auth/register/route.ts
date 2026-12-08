import type { NextRequest } from "next/server";

import { registerHandler } from "@/lib/auth/handlers";

export async function POST(request: NextRequest) {
  return registerHandler(request);
}
