"use client";

import { ImagePlus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

import { websiteImageUrl } from "./types";

export function WebsiteImageUploader({
  imagePath,
  fallbackSrc,
  alt,
  target,
}: {
  imagePath: string | null;
  fallbackSrc?: string;
  alt: string;
  target: { section: string } | { card: number };
}) {
  const router = useRouter();
  const toast = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const query =
    "section" in target
      ? `section=${encodeURIComponent(target.section)}`
      : `card=${target.card}`;
  const preview = websiteImageUrl(imagePath) ?? fallbackSrc ?? null;

  const upload = async (file: File | null) => {
    if (!file) return;
    setBusy(true);
    try {
      const form = new FormData();
      form.append("image", file);
      const response = await fetch(`/api/website-media/upload?${query}`, {
        method: "POST",
        body: form,
      });
      const json = (await response.json().catch(() => null)) as {
        success?: boolean;
        message?: string;
      } | null;

      if (!response.ok || !json?.success) {
        toast.error(json?.message ?? "Image upload failed.");
        return;
      }

      toast.success("Image updated.");
      router.refresh();
    } catch {
      toast.error("Image upload failed.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      const response = await fetch(`/api/website-media/upload?${query}`, {
        method: "DELETE",
      });
      const json = (await response.json().catch(() => null)) as {
        success?: boolean;
        message?: string;
      } | null;

      if (!response.ok || !json?.success) {
        toast.error(json?.message ?? "Could not remove the image.");
        return;
      }

      toast.success("Image removed.");
      router.refresh();
    } catch {
      toast.error("Could not remove the image.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2">
      <div className="w-full max-w-md overflow-hidden rounded-control border border-line bg-canvas">
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt={alt} className="aspect-[16/9] w-full object-cover" />
        ) : (
          <p className="px-4 py-10 text-center text-xs text-muted">No image uploaded yet.</p>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(event) => {
          void upload(event.target.files?.[0] ?? null);
        }}
      />
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
        >
          <ImagePlus aria-hidden="true" />
          {imagePath ? "Change image" : "Upload image"}
        </Button>
        {imagePath && (
          <Button
            type="button"
            variant="dangerSoft"
            size="sm"
            disabled={busy}
            onClick={() => {
              void remove();
            }}
          >
            <Trash2 aria-hidden="true" />
            Remove image
          </Button>
        )}
      </div>
      <p className="text-xs text-muted">PNG, JPG or WebP. Maximum 4 MB.</p>
    </div>
  );
}
