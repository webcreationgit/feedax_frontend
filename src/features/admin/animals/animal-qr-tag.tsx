"use client";

import QRCode from "qrcode";
import { Printer } from "lucide-react";
import { useEffect, useRef } from "react";

import { Button } from "@/components/ui/button";
import { useTranslation } from "@/hooks/use-translation";

/**
 * Renders the opaque QR identifier as a printable tag. Only the identifier is
 * encoded, so a scanned tag never exposes farmer or animal data on its own.
 */
export function AnimalQrTag({
  identifier,
  animalCode,
  animalName,
}: {
  identifier: string;
  animalCode: string;
  animalName?: string | null;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { t } = useTranslation();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    void QRCode.toCanvas(canvas, identifier, {
      width: 176,
      margin: 1,
      errorCorrectionLevel: "M",
    });
  }, [identifier]);

  return (
    <div className="flex flex-col items-start gap-3">
      <div className="rounded-control border border-line bg-surface p-3">
        <canvas ref={canvasRef} aria-label={identifier} role="img" />
        <div className="mt-2 max-w-[176px] text-center">
          <p className="truncate text-xs font-semibold text-ink">{animalCode}</p>
          {animalName && <p className="truncate text-[11px] text-muted">{animalName}</p>}
          <p className="mt-0.5 truncate font-mono text-[10px] text-subtle">{identifier}</p>
        </div>
      </div>
      <Button
        type="button"
        size="sm"
        variant="secondary"
        onClick={() => window.print()}
      >
        <Printer aria-hidden="true" />
        {t("admin.animals.printQr")}
      </Button>
    </div>
  );
}
