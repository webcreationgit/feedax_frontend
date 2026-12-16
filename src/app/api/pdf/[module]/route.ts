import { NextResponse, type NextRequest } from "next/server";

import { env } from "@/lib/env";
import { getSessionToken } from "@/lib/auth/session";

/**
 * Streams an authenticated PDF/HTML report from Laravel using the HttpOnly
 * session token so download links work without exposing the token to the browser.
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ module: string }> },
) {
  const token = await getSessionToken();
  if (!token) {
    return NextResponse.json({ message: "Authentication required." }, { status: 401 });
  }

  const { module } = await context.params;
  const query = request.nextUrl.searchParams.toString();
  const baseUrl = (process.env.LARAVEL_API_URL || env.apiUrl).replace(/\/+$/, "");

  try {
    const upstream = await fetch(
      `${baseUrl}/reports/pdf/${encodeURIComponent(module)}${query ? `?${query}` : ""}`,
      {
        headers: { Accept: "application/pdf, text/html", Authorization: `Bearer ${token}` },
        cache: "no-store",
      },
    );

    const contentType = upstream.headers.get("content-type") ?? "application/octet-stream";
    const body = await upstream.arrayBuffer();

    if (!upstream.ok) {
      let message = "Report could not be generated.";
      try {
        const parsed = JSON.parse(new TextDecoder().decode(body)) as { message?: string };
        if (typeof parsed.message === "string") message = parsed.message;
      } catch {
        // Keep the default message.
      }
      return NextResponse.json({ message }, { status: upstream.status });
    }

    return new NextResponse(body, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Disposition":
          upstream.headers.get("content-disposition") ??
          `attachment; filename="${module}.pdf"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return NextResponse.json({ message: "The reporting service is unavailable." }, { status: 502 });
  }
}
