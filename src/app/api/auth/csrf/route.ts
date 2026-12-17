import type { NextRequest } from "next/server";

import { csrfHandler } from "@/lib/auth/handlers";

export async function GET(request: NextRequest) {
  return csrfHandler(request);
}
