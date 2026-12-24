import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { safeNextPath } from "@/lib/auth/redirects";
import { canAccessPath, getHomePath } from "@/lib/auth/roles";
import { getSession } from "@/lib/auth/session";

import { LoginForm } from "./login-form";

/** Authentication and the return path must resolve before navigation completes. */
export const instant = false;

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false, follow: false },
};

interface LoginPageProps {
  searchParams: Promise<{
    next?: string | string[];
    expired?: string | string[];
  }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const nextParam = Array.isArray(params.next) ? params.next[0] : params.next;
  const next = safeNextPath(nextParam);
  let session;
  try {
    session = await getSession();
  } catch {
    session = { status: "anonymous" as const };
  }

  if (session.status === "authenticated") {
    redirect(
      next && canAccessPath(next, session.user.roles)
        ? next
        : getHomePath(session.user.roles),
    );
  }

  if (session.status === "forbidden") {
    redirect("/forbidden");
  }

  const expired = params.expired === "1" || session.status === "expired";

  return <LoginForm nextPath={next} expired={expired} />;
}
