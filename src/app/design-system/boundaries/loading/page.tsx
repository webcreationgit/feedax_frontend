import { notFound } from "next/navigation";

export default async function LoadingBoundaryProbePage() {
  if (process.env.NODE_ENV === "production") notFound();

  await new Promise((resolve) => setTimeout(resolve, 2_500));

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold tracking-tight text-ink">
        Loading boundary probe
      </h1>
      <p className="mt-2 text-sm text-muted">
        This slow route exists only so the root loading boundary can be exercised end to
        end.
      </p>
    </main>
  );
}
