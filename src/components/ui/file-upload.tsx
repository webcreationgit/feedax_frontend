"use client";

import { AlertCircleIcon, ImageIcon, UploadIcon, XIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useFileUpload } from "@/hooks/use-file-upload";
import { cn } from "@/utils/cn";

type FileUploadProps = {
  id?: string;
  name?: string;
  /** Main drop-area text. */
  label: string;
  /** Small hint under the label (formats and size). */
  hint?: string;
  buttonLabel?: string;
  removeLabel?: string;
  accept?: string;
  maxSizeMB?: number;
  required?: boolean;
  disabled?: boolean;
  /** Shows an existing image until a new file is selected. */
  existingPreviewUrl?: string | null;
  existingAlt?: string;
  /** Smaller drop zone for profile/photo fields. */
  compact?: boolean;
  className?: string;
  onFileChange?: (file: File | null) => void;
};

export function FileUpload({
  id,
  name,
  label,
  hint,
  buttonLabel = "Select image",
  removeLabel = "Remove image",
  accept = "image/svg+xml,image/png,image/jpeg,image/jpg,image/webp,image/gif",
  maxSizeMB = 2,
  required = false,
  disabled = false,
  existingPreviewUrl = null,
  existingAlt = "Uploaded image",
  compact = false,
  className,
  onFileChange,
}: FileUploadProps) {
  const [
    { files, isDragging, errors },
    {
      handleDragEnter,
      handleDragLeave,
      handleDragOver,
      handleDrop,
      openFileDialog,
      removeFile,
      getInputProps,
    },
  ] = useFileUpload({
    accept,
    maxSize: maxSizeMB * 1024 * 1024,
    onFilesChange: (nextFiles) => {
      const file = nextFiles[0]?.file;
      onFileChange?.(file instanceof File ? file : null);
    },
  });

  const selectedFile = files[0] ?? null;
  const previewUrl = selectedFile?.preview || existingPreviewUrl || null;
  const previewAlt =
    selectedFile && !(selectedFile.file instanceof File) ? selectedFile.file.name : existingAlt;

  return (
    <div className={cn("flex w-full flex-col gap-2", className)}>
      <div
        className={cn(
          "relative flex flex-col items-center justify-center overflow-hidden border border-dashed p-4 text-center transition-colors has-[input:focus]:border-brand-600 has-[input:focus]:ring-1 has-[input:focus]:ring-brand-600/20",
          compact ? "min-h-32" : "min-h-44",
          isDragging
            ? "border-brand-500 bg-brand-50/60"
            : "border-line-strong bg-canvas/40 hover:border-brand-300",
          disabled && "pointer-events-none opacity-60",
        )}
        data-dragging={isDragging || undefined}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
      >
        <input
          {...getInputProps({
            id,
            name,
            required,
            disabled,
            "aria-label": label,
          })}
          className="sr-only"
        />

        {previewUrl ? (
          <div className={cn("absolute inset-0 flex items-center justify-center", compact ? "p-2" : "p-4")}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              alt={previewAlt}
              className="mx-auto max-h-full max-w-full object-contain"
              src={previewUrl}
            />
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center px-4 py-2">
            <div
              aria-hidden="true"
              className="mb-2 flex size-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface"
            >
              <ImageIcon className="size-4 text-muted" />
            </div>
            <p className="mb-1 text-sm font-medium text-ink">{label}</p>
            <p className="text-xs text-muted">
              {hint ?? `PNG, JPG, WebP or GIF (max. ${maxSizeMB} MB)`}
            </p>
            <Button
              type="button"
              className="mt-4"
              onClick={openFileDialog}
              variant="secondary"
              size="sm"
            >
              <UploadIcon aria-hidden="true" className="size-4 text-muted" />
              {buttonLabel}
            </Button>
          </div>
        )}

        {selectedFile && previewUrl && (
          <button
            aria-label={removeLabel}
            className="absolute right-3 top-3 z-10 grid size-8 cursor-pointer place-items-center rounded-full bg-ink/60 text-white transition-colors hover:bg-ink/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/40"
            onClick={() => removeFile(selectedFile.id)}
            type="button"
          >
            <XIcon aria-hidden="true" className="size-4" />
          </button>
        )}
      </div>

      {errors.length > 0 && (
        <div className="flex items-center gap-1 text-xs text-danger-700" role="alert">
          <AlertCircleIcon className="size-3 shrink-0" />
          <span>{errors[0]}</span>
        </div>
      )}
    </div>
  );
}
