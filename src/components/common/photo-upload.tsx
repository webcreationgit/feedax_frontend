"use client";

import { Camera, Trash2, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

export function PhotoUploadControl({
  entity,
  code,
  hasPhoto,
  alt,
  editable = true,
  allowDelete = entity !== "settings",
  uploadLabel,
  onUploaded,
}: {
  entity: "farmers" | "animals" | "settings";
  code: string;
  hasPhoto?: boolean;
  alt: string;
  editable?: boolean;
  allowDelete?: boolean;
  uploadLabel?: string;
  onUploaded?: () => void;
}) {
  const router = useRouter();
  const toast = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [version, setVersion] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [present, setPresent] = useState(Boolean(hasPhoto));

  const src = `/api/photos/${entity}/${encodeURIComponent(code)}?v=${version}`;

  const handleUpload = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setBusy(true);
    try {
      const formData = new FormData();
      formData.append("photo", file);
      const res = await fetch(`/api/photos/${entity}/${encodeURIComponent(code)}`, {
        method: "POST",
        body: formData,
      });
      if (!res.ok) {
        const json = (await res.json().catch(() => null)) as { message?: string } | null;
        const message = json?.message ?? "Upload failed.";
        setError(message);
        toast.error(message);
        return;
      }
      setPresent(true);
      setVersion((v) => v + 1);
      toast.success(
        entity === "settings" ? "Company logo updated." : "Photo uploaded.",
      );
      onUploaded?.();
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    setError(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/photos/${entity}/${encodeURIComponent(code)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setPresent(false);
        setVersion((v) => v + 1);
        toast.success("Photo removed.");
        router.refresh();
      } else {
        toast.error("Could not remove photo.");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex items-center gap-3">
      <div className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-control border border-line bg-canvas text-muted">
        {present ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={alt} className="size-full object-cover" />
        ) : (
          <Camera className="size-5" aria-hidden="true" />
        )}
      </div>

      {editable && (
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleUpload(e.target.files?.[0])}
            />
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={busy}
              onClick={() => inputRef.current?.click()}
            >
              <Upload className="size-3.5" />
              <span>
                {uploadLabel ?? (present ? "Change photo" : "Upload photo")}
              </span>
            </Button>
            {present && allowDelete && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={busy}
                onClick={handleDelete}
                aria-label="Remove photo"
              >
                <Trash2 className="size-3.5 text-rose-600" />
              </Button>
            )}
          </div>
          {error && <p className="text-xs text-rose-600">{error}</p>}
        </div>
      )}
    </div>
  );
}
