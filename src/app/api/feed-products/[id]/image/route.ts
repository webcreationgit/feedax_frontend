import { NextResponse } from "next/server";

import { env } from "@/lib/env";
import { getSessionToken } from "@/lib/auth/session";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const token = await getSessionToken();
  if (!token) {
    return NextResponse.json({ message: "Authentication required." }, { status: 401 });
  }

  const { id } = await context.params;
  if (!/^[0-9]+$/.test(id)) {
    return NextResponse.json({ message: "Not found." }, { status: 404 });
  }

  const baseUrl = (process.env.LARAVEL_API_URL || env.apiUrl).replace(/\/+$/, "");

  try {
    const upstream = await fetch(`${baseUrl}/feed-products/${id}/image`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });

    if (!upstream.ok) {
      return NextResponse.json({ message: "Image not found." }, { status: upstream.status });
    }

    const body = await upstream.arrayBuffer();
    return new NextResponse(body, {
      status: 200,
      headers: {
        "Content-Type": upstream.headers.get("content-type") ?? "image/jpeg",
        "Cache-Control": "private, max-age=300",
      },
    });
  } catch {
    return NextResponse.json({ message: "Image service unavailable." }, { status: 502 });
  }
}
