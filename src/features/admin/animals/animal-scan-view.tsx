"use client";

import { Camera, CameraOff, QrCode, Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { fieldStyles } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/utils/cn";

import { resolveQrAction } from "./actions";

/** Minimal shape of the native BarcodeDetector (not in the DOM typings). */
interface DetectedBarcode {
  rawValue: string;
}
interface BarcodeDetectorLike {
  detect: (source: HTMLVideoElement) => Promise<DetectedBarcode[]>;
}

type ScannerState = "idle" | "starting" | "running" | "unsupported" | "denied";

export function AnimalScanView({ animalBasePath }: { animalBasePath: string }) {
  const { t } = useTranslation();
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [state, setState] = useState<ScannerState>("idle");
  const [manual, setManual] = useState("");
  const [error, setError] = useState<string | null>(null);

  const stop = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setState("idle");
  };

  useEffect(() => stop, []);

  /** Resolve the scanned identifier to the animal's public code. */
  const resolve = async (raw: string) => {
    const identifier = raw.trim();

    if (identifier.length === 0) {
      setError(t("admin.scan.invalidCode"));
      return;
    }

    setError(null);
    const result = await resolveQrAction(identifier);

    if (!result.success || !result.data) {
      setError(result.message);
      return;
    }

    router.push(
      `${animalBasePath}/${encodeURIComponent(result.data.animal_code)}`,
    );
  };

  const start = async () => {
    const Detector = (
      window as unknown as {
        BarcodeDetector?: new (options: { formats: string[] }) => BarcodeDetectorLike;
      }
    ).BarcodeDetector;

    if (typeof Detector !== "function") {
      setState("unsupported");
      return;
    }

    setState("starting");
    setError(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;

      const video = videoRef.current;
      if (!video) return;

      video.srcObject = stream;
      await video.play();
      setState("running");

      const detector = new Detector({ formats: ["qr_code"] });
      let handled = false;

      const tick = async () => {
        if (handled || !streamRef.current) return;

        try {
          const codes = await detector.detect(video);
          const value = codes[0]?.rawValue;

          if (value) {
            handled = true;
            stop();
            await resolve(value);
            return;
          }
        } catch {
          // A single failed frame is normal while the camera focuses.
        }

        window.setTimeout(() => void tick(), 350);
      };

      void tick();
    } catch {
      setState("denied");
      stop();
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("admin.scan.title")}
        description={t("admin.scan.description")}
      />

      <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>{t("admin.scan.cameraTitle")}</CardTitle>
              <CardDescription>{t("admin.scan.cameraDescription")}</CardDescription>
            </div>
            {state === "running" && <Badge tone="success" dot>{t("admin.scan.scanning")}</Badge>}
          </CardHeader>

          <div className="mt-4 overflow-hidden rounded-control border border-line bg-ink/90">
            <video
              ref={videoRef}
              playsInline
              muted
              className="aspect-square w-full object-cover"
            />
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            {state === "running" ? (
              <Button type="button" variant="secondary" onClick={stop}>
                <CameraOff aria-hidden="true" />
                {t("admin.scan.stop")}
              </Button>
            ) : (
              <Button type="button" onClick={() => void start()} loading={state === "starting"}>
                <Camera aria-hidden="true" />
                {t("admin.scan.start")}
              </Button>
            )}
          </div>

          {state === "unsupported" && (
            <p className="mt-3 rounded-control border border-warning-200 bg-warning-50 px-3 py-2 text-xs leading-relaxed text-warning-700">
              {t("admin.scan.unsupported")}
            </p>
          )}
          {state === "denied" && (
            <p className="mt-3 rounded-control border border-danger-200 bg-danger-50 px-3 py-2 text-xs leading-relaxed text-danger-700">
              {t("admin.scan.denied")}
            </p>
          )}
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>{t("admin.scan.manualTitle")}</CardTitle>
              <CardDescription>{t("admin.scan.manualDescription")}</CardDescription>
            </div>
          </CardHeader>

          <form
            className="mt-4 space-y-3"
            onSubmit={(event) => {
              event.preventDefault();
              void resolve(manual.trim());
            }}
          >
            <label htmlFor="scan-code" className="text-xs font-semibold text-muted">
              {t("admin.scan.codeLabel")}
            </label>
            <div className="relative">
              <QrCode
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle"
              />
              <input
                id="scan-code"
                value={manual}
                onChange={(event) => setManual(event.target.value)}
                placeholder={t("admin.scan.codePlaceholder")}
                className={cn(fieldStyles(), "min-h-10 pl-9 font-mono")}
                autoComplete="off"
              />
            </div>

            {error && <p className="text-xs text-danger-700">{error}</p>}

            <Button type="submit" disabled={manual.trim().length === 0}>
              <Search aria-hidden="true" />
              {t("admin.scan.resolve")}
            </Button>
          </form>

          <p className="mt-4 border-t border-line pt-3 text-xs leading-relaxed text-muted">
            {t("admin.scan.hint")}{" "}
            <Link href={animalBasePath} className="font-semibold text-brand-700 hover:underline">
              {t("admin.nav.animals")}
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
}
