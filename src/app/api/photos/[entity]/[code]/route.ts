import { createHash } from "node:crypto";

import { NextRequest, NextResponse } from "next/server";

import { getSessionToken } from "@/lib/auth/session";
import { env } from "@/lib/env";

const ALLOWED_ENTITIES = new Set(["farmers", "animals", "settings"]);

function buildTargetUrl(entity: string, code: string): string | null {
  if (!ALLOWED_ENTITIES.has(entity)) return null;
  const cleanCode = code.trim();
  if (!cleanCode || cleanCode.includes("/") || cleanCode.includes("..")) {
    return null;
  }
  const base = env.apiUrl.replace(/\/+$/, "");
  if (entity === "settings") {
    return cleanCode === "logo" ? `${base}/settings/logo` : null;
  }
  return `${base}/${entity}/${encodeURIComponent(cleanCode)}/photo`;
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ entity: string; code: string }> },
) {
  const token = await getSessionToken();
  if (!token) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { entity, code } = await context.params;
  const target = buildTargetUrl(entity, code);
  if (!target) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }

  const res = await fetch(target, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });

  if (!res.ok) {
    return new NextResponse(null, { status: res.status });
  }

  const contentType = res.headers.get("content-type") ?? "image/jpeg";
  const bytes = await res.arrayBuffer();

  /**
   * The branding logo sits on every page, so re-downloading it on each hard
   * refresh caused a visible flash. It is not sensitive, changes rarely, and is
   * revalidated by hash: unchanged bytes return 304 without a body.
   * Farmer and animal photos keep `no-store` because they change on upload.
   */
  if (entity === "settings") {
    const tag = `"${createHash("sha1").update(Buffer.from(bytes)).digest("base64url")}"`;

    if (request.headers.get("if-none-match") === tag) {
      return new NextResponse(null, {
        status: 304,
        headers: { ETag: tag },
      });
    }

    return new NextResponse(bytes, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        ETag: tag,
        "Cache-Control": "private, max-age=60, stale-while-revalidate=600",
      },
    });
  }

  return new NextResponse(bytes, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "no-store",
    },
  });
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ entity: string; code: string }> },
) {
  const token = await getSessionToken();
  if (!token) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { entity, code } = await context.params;
  const target = buildTargetUrl(entity, code);
  if (!target) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }

  const formData = await request.formData();
  const res = await fetch(target, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    },
    body: formData,
    cache: "no-store",
  });

  const body = await res.text();
  return new NextResponse(body, {
    status: res.status,
    headers: { "Content-Type": "application/json" },
  });
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ entity: string; code: string }> },
) {
  const token = await getSessionToken();
  if (!token) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { entity, code } = await context.params;
  const target = buildTargetUrl(entity, code);
  if (!target) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }

  const res = await fetch(target, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    },
    cache: "no-store",
  });

  const body = await res.text();
  return new NextResponse(body, {
    status: res.status,
    headers: { "Content-Type": "application/json" },
  });
}
