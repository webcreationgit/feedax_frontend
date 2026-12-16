import { NextResponse, type NextRequest } from "next/server";

import { env } from "@/lib/env";
import { getSessionToken } from "@/lib/auth/session";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const token = await getSessionToken();
  if (!token) {
    return NextResponse.json({ message: "Authentication required." }, { status: 401 });
  }

  const { id } = await context.params;
  const query = request.nextUrl.searchParams.toString();
  const baseUrl = (process.env.LARAVEL_API_URL || env.apiUrl).replace(/\/+$/, "");

  try {
    const upstream = await fetch(
      `${baseUrl}/subscription-payments/${encodeURIComponent(id)}/receipt${query ? `?${query}` : ""}`,
      {
        headers: { Accept: "application/pdf, text/html", Authorization: `Bearer ${token}` },
        cache: "no-store",
      },
    );

    const body = await upstream.arrayBuffer();
    if (!upstream.ok) {
      let message = "Receipt could not be generated.";
      try {
        const parsed = JSON.parse(new TextDecoder().decode(body)) as { message?: string };
        if (typeof parsed.message === "string") message = parsed.message;
      } catch {
        // Keep default.
      }
      return NextResponse.json({ message }, { status: upstream.status });
    }

    return new NextResponse(body, {
      status: 200,
      headers: {
        "Content-Type": upstream.headers.get("content-type") ?? "application/pdf",
        "Content-Disposition":
          upstream.headers.get("content-disposition") ?? `attachment; filename="receipt-${id}.pdf"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return NextResponse.json({ message: "The reporting service is unavailable." }, { status: 502 });
  }
}
