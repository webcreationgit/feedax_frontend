import type { NextRequest } from "next/server";

import { passwordResetHandler } from "@/lib/auth/handlers";

export async function POST(request: NextRequest) {
  return passwordResetHandler(request);
}
