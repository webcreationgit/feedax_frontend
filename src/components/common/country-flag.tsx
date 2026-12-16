import { cn } from "@/utils/cn";

interface CountryFlagProps {
  code?: string | null;
  label?: string;
  className?: string;
}

/**
 * Renders a country flag as inline SVG so it displays on every platform.
 * Windows does not render flag emoji and shows the regional letters ("NP", "IN") instead.
 */
export function CountryFlag({ code, label, className }: CountryFlagProps) {
  const normalized = (code ?? "").trim().toUpperCase();

  if (normalized === "NP") {
    return (
      <svg
        viewBox="0 0 24 20"
        role="img"
        aria-label={label ?? "Nepal"}
        className={cn("inline-block h-3.5 w-auto shrink-0 align-[-2px]", className)}
      >
        <path d="M2 1 L21 9 L2 9.6 Z" fill="#003893" />
        <path d="M2 9.4 L22 16.5 L2 19 Z" fill="#003893" />
        <path d="M3.6 3.1 L17.5 8.4 L3.6 8.8 Z" fill="#DC143C" />
        <path d="M3.6 10.4 L18.6 15.8 L3.6 17.2 Z" fill="#DC143C" />
        <circle cx="6.8" cy="6" r="1.5" fill="#fff" />
        <circle cx="7.2" cy="13.4" r="2" fill="#fff" />
      </svg>
    );
  }

  if (normalized === "IN") {
    return (
      <svg
        viewBox="0 0 24 16"
        role="img"
        aria-label={label ?? "India"}
        className={cn("inline-block h-3.5 w-auto shrink-0 rounded-[2px] align-[-2px]", className)}
      >
        <rect width="24" height="5.34" fill="#FF9933" />
        <rect y="5.33" width="24" height="5.34" fill="#fff" />
        <rect y="10.66" width="24" height="5.34" fill="#138808" />
        <circle cx="12" cy="8" r="1.9" fill="none" stroke="#000080" strokeWidth="0.8" />
        <circle cx="12" cy="8" r="0.5" fill="#000080" />
      </svg>
    );
  }

  if (!normalized) return null;

  // Fallback for any other country: regional-indicator emoji when the platform supports it.
  const emoji = normalized
    .split("")
    .map((letter) => String.fromCodePoint(127397 + letter.charCodeAt(0)))
    .join("");

  return (
    <span
      role="img"
      aria-label={label ?? normalized}
      className={cn("inline-block shrink-0 leading-none", className)}
    >
      {emoji}
    </span>
  );
}
