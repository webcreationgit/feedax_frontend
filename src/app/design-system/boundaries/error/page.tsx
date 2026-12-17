import { notFound } from "next/navigation";

export default function ErrorBoundaryProbePage(): never {
  if (process.env.NODE_ENV === "production") notFound();

  throw new Error("E2E error boundary probe");
}
