import { NextRequest, NextResponse } from "next/server";

import { getSessionToken } from "@/lib/auth/session";
import { env } from "@/lib/env";

const base = env.apiUrl.replace(/\/+$/, "");

function targetPath(request: NextRequest): { path: string; method: "POST" | "DELETE" } | null {
  const section = request.nextUrl.searchParams.get("section");
  const card = request.nextUrl.searchParams.get("card");
  const inline = request.nextUrl.searchParams.get("inline");

  if (section && /^[a-z_]+$/.test(section)) {
    return { path: `/website/sections/${section}/image`, method: "POST" };
  }

  if (card && /^\d+$/.test(card)) {
    return { path: `/website/cards/${card}/image`, method: "POST" };
  }

  if (inline === "1") {
    return { path: "/website/media", method: "POST" };
  }

  return null;
}

/** Authenticated upload/remove proxy for website section, card and inline images. */
export async function POST(request: NextRequest) {
  const token = await getSessionToken();
  if (!token) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const target = targetPath(request);
  if (!target) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }

  const formData = await request.formData();
  const res = await fetch(`${base}${target.path}`, {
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

export async function DELETE(request: NextRequest) {
  const token = await getSessionToken();
  if (!token) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const target = targetPath(request);
  if (!target) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }

  const res = await fetch(`${base}${target.path}`, {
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
