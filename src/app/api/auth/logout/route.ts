import type { NextRequest } from "next/server";

import { logoutHandler } from "@/lib/auth/handlers";

export async function POST(request: NextRequest) {
  return logoutHandler(request);
}
