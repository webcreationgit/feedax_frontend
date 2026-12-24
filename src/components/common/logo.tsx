import { cn } from "@/utils/cn";

/** Official FEEDAX brand logo (or uploaded company logo when configured in Settings). */
export function Logo({
  className,
  compact = false,
  dense = false,
  large = false,
  platformName,
  companyName,
  logoSrc,
}: {
  className?: string;
  /** Shows emblem-sized mark when sidebar is collapsed. */
  compact?: boolean;
  /** Compact mark used beside the panel name in app sidebars. */
  dense?: boolean;
  /** Larger showcase size for public and auth headers. */
  large?: boolean;
  platformName?: string | null;
  companyName?: string | null;
  logoSrc?: string | null;
}) {
  const src = logoSrc || "/logo.png";

  if (compact) {
    return (
      <span
        className={cn(
          "inline-flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-control bg-white p-0.5",
          className,
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={companyName ?? platformName ?? "FEEDAX – MERO KISAN"}
          className="size-full object-contain"
        />
      </span>
    );
  }

  return (
    <span className={cn("inline-flex items-center", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={companyName ?? platformName ?? "FEEDAX – MERO KISAN"}
        className={cn(
          "w-auto shrink-0 object-contain",
          large ? "h-28 sm:h-32" : dense ? "h-10" : "h-14",
        )}
      />
    </span>
  );
}
