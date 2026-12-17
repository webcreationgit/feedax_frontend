import Image from "next/image";

import { cn } from "@/utils/cn";

export type AvatarSize = "sm" | "md" | "lg";

const sizeStyles: Record<AvatarSize, string> = {
  sm: "size-8 text-[11px]",
  md: "size-10 text-sm",
  lg: "size-14 text-base",
};

const sizePixels: Record<AvatarSize, number> = { sm: 32, md: 40, lg: 56 };

const devanagariPattern = /[\u0900-\u097F]/;

/** Returns the first grapheme so vowel signs are not separated from consonants. */
function firstGrapheme(value: string): string {
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    const segmenter = new Intl.Segmenter(undefined, {
      granularity: "grapheme",
    });
    const first = segmenter.segment(value)[Symbol.iterator]().next().value;

    if (first) return first.segment;
  }

  return value.charAt(0);
}

/**
 * Derives initials for Latin names and a single grapheme for Devanagari names,
 * where two full clusters would not fit the avatar circle.
 */
export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);

  if (parts.length === 0) return "";

  if (devanagariPattern.test(name)) {
    return firstGrapheme(parts[0]);
  }

  return parts
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();
}

interface AvatarProps {
  /** Full name used for initials and as the accessible label. */
  name: string;
  /** Optional photo URL. Falls back to initials when absent. */
  src?: string | null;
  size?: AvatarSize;
  className?: string;
}

/**
 * Avatar that shows a person's photo when one is available and their initials
 * otherwise. The accessible label always comes from the full name.
 */
export function Avatar({ name, src = null, size = "md", className }: AvatarProps) {
  return (
    <span
      role="img"
      aria-label={name}
      className={cn(
        "inline-grid shrink-0 place-items-center overflow-hidden rounded-full font-semibold",
        src ? "bg-canvas" : "bg-brand-100 text-brand-800",
        sizeStyles[size],
        className,
      )}
    >
      {src ? (
        <Image
          src={src}
          alt=""
          width={sizePixels[size]}
          height={sizePixels[size]}
          unoptimized
          className="size-full object-cover"
        />
      ) : (
        getInitials(name)
      )}
    </span>
  );
}
