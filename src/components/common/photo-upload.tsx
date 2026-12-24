"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { FileUpload } from "@/components/ui/file-upload";
import { useToast } from "@/components/ui/toast";
import { useTranslation } from "@/hooks/use-translation";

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
  const { locale } = useTranslation();
  const isNe = locale === "ne";
  const [version, setVersion] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [present, setPresent] = useState(Boolean(hasPhoto));

  const src = `/api/photos/${entity}/${encodeURIComponent(code)}?v=${version}`;

  const handleUpload = async (file: File | null) => {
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
      toast.success(entity === "settings" ? "Company logo updated." : "Photo uploaded.");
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

  if (!editable) {
    return (
      <div className="w-full max-w-sm overflow-hidden border border-line bg-canvas">
        {present ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={alt} className="aspect-[4/3] w-full object-cover" />
        ) : (
          <p className="px-4 py-8 text-center text-xs text-muted">{alt}</p>
        )}
      </div>
    );
  }

  return (
    <div className="w-full max-w-sm space-y-2">
      <FileUpload
        key={`${entity}-${code}-${version}`}
        id={`photo-${entity}-${code}`}
        accept="image/jpeg,image/png,image/webp"
        maxSizeMB={entity === "settings" ? 2 : 5}
        compact
        disabled={busy}
        label={
          uploadLabel ??
          (present
            ? isNe
              ? "फोटो परिवर्तन गर्नुहोस्"
              : "Change photo"
            : isNe
              ? "फोटो अपलोड गर्नुहोस्"
              : "Upload photo")
        }
        hint={
          isNe
            ? `PNG, JPG वा WebP (अधिकतम ${entity === "settings" ? "२" : "५"} MB)`
            : `PNG, JPG or WebP (max ${entity === "settings" ? 2 : 5} MB)`
        }
        buttonLabel={
          present
            ? isNe
              ? "फोटो परिवर्तन गर्नुहोस्"
              : "Change photo"
            : isNe
              ? "फोटो छान्नुहोस्"
              : "Select photo"
        }
        removeLabel={isNe ? "छानिएको फोटो हटाउनुहोस्" : "Remove selected photo"}
        existingPreviewUrl={present ? src : null}
        existingAlt={alt}
        onFileChange={(file) => {
          if (file) void handleUpload(file);
        }}
      />
      {present && allowDelete && (
        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={busy}
          onClick={handleDelete}
        >
          <Trash2 className="size-3.5 text-danger-600" />
          Remove photo
        </Button>
      )}
      {error && <p className="text-xs text-danger-700">{error}</p>}
    </div>
  );
}
