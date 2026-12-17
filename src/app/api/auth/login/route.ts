import type { NextRequest } from "next/server";

import { loginHandler } from "@/lib/auth/handlers";

export async function POST(request: NextRequest) {
  return loginHandler(request);
}
