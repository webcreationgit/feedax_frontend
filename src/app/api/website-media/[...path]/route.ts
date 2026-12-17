import { NextResponse } from "next/server";

import { env } from "@/lib/env";

const base = env.apiUrl.replace(/\/+$/, "");

/** Public proxy for website CMS images stored on the Laravel disk. */
export async function GET(
  _request: Request,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path } = await context.params;
  const joined = path.join("/");

  if (!joined.startsWith("website/") || joined.includes("..")) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }

  const encoded = path.map((part) => encodeURIComponent(part)).join("/");

  let res: Response;
  try {
    res = await fetch(`${base}/public/website/media/${encoded}`, {
      headers: { Accept: "image/*" },
      next: { revalidate: 300 },
    });
  } catch {
    return NextResponse.json({ message: "Media service unavailable" }, { status: 502 });
  }

  if (!res.ok) {
    return new NextResponse(null, { status: res.status });
  }

  const bytes = await res.arrayBuffer();

  return new NextResponse(bytes, {
    status: 200,
    headers: {
      "Content-Type": res.headers.get("content-type") ?? "image/jpeg",
      "Cache-Control": "public, max-age=300, stale-while-revalidate=3600",
    },
  });
}
