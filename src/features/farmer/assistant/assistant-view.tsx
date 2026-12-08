"use client";

import { Loader2, Mic, MicOff, PhoneOff, Send, ShieldCheck } from "lucide-react";
import { useState, useTransition, type FormEvent } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/hooks/use-translation";
import type { TranslationKey } from "@/lib/i18n";
import { cn } from "@/utils/cn";

import { grantAiConsentAction } from "./actions";
import type { AiConsentState } from "./consent-state";
import { ConversationTranscript } from "./conversation-transcript";
import type { AssistantError } from "./types";
import { useVoiceAssistant } from "./use-voice-assistant";

const ERROR_KEYS: Record<AssistantError, TranslationKey> = {
  microphone: "farmer.assistant.errorMicrophone",
  session: "farmer.assistant.errorSession",
  connection: "farmer.assistant.errorConnection",
  rateLimited: "farmer.assistant.errorRateLimit",
  unavailable: "farmer.assistant.errorUnavailable",
};

export function AssistantView({ aiConsent }: { aiConsent: AiConsentState }) {
  const { t } = useTranslation();
  const {
    status,
    mode,
    messages,
    error,
    isMuted,
    personalDataAllowed,
    start,
    end,
    toggleMute,
    sendText,
  } = useVoiceAssistant();

  const [draft, setDraft] = useState("");
  const [consentOverride, setConsentOverride] = useState<boolean | null>(null);
  const [consentFeedback, setConsentFeedback] = useState<"granted" | "failed" | null>(
    null,
  );
  const [isGranting, startGranting] = useTransition();

  const isLive = status === "connected";
  const isBusy = status === "connecting";

  // The live session knows the truth once it starts; before that the server's
  // read does, and a fresh grant overrides a stale "not allowed".
  const consentAllowed = consentOverride ?? personalDataAllowed ?? aiConsent.allowed;

  const statusLabel: TranslationKey = isBusy
    ? "farmer.assistant.connecting"
    : mode === "speaking"
      ? "farmer.assistant.speaking"
      : mode === "listening"
        ? "farmer.assistant.listening"
        : isLive
          ? "farmer.assistant.connected"
          : status === "ended"
            ? "farmer.assistant.ended"
            : "farmer.assistant.idle";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (draft.trim().length === 0) return;

    const text = draft;
    setDraft("");
    // Starts the session when nothing is live yet, then sends this message.
    await sendText(text);
  }

  function handleGrant() {
    setConsentFeedback(null);

    startGranting(async () => {
      const result = await grantAiConsentAction();

      if (result.success) {
        setConsentOverride(true);
        setConsentFeedback("granted");
        return;
      }

      setConsentFeedback("failed");
    });
  }

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-5">
      <header className="text-center">
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-brand-500">
          FEEDAX – MERO KISAN
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink">
          {t("farmer.assistant.title")}
        </h1>
        <p className="mt-1 text-sm text-muted">{t("farmer.assistant.subtitle")}</p>
      </header>

      <div className="flex items-center justify-center gap-2 text-sm">
        <span
          className={cn(
            "size-2.5 rounded-full",
            isLive ? "bg-brand-600" : isBusy ? "bg-amber-500" : "bg-line",
          )}
          aria-hidden="true"
        />
        <span className="font-medium text-muted">{t(statusLabel)}</span>
      </div>

      {error && (
        <Alert tone="danger" title={t(ERROR_KEYS[error])}>
          {t("farmer.assistant.errorHint")}
        </Alert>
      )}

      {consentFeedback === "granted" && (
        <Alert tone="success">{t("farmer.assistant.consentGranted")}</Alert>
      )}

      {consentFeedback === "failed" && (
        <Alert tone="danger">{t("farmer.assistant.consentFailed")}</Alert>
      )}

      {consentAllowed === false && (
        <Alert tone="warning" title={t("farmer.assistant.consentNote")}>
          {aiConsent.canGrant && consentOverride !== true ? (
            <div className="mt-2">
              <Button
                type="button"
                size="sm"
                onClick={handleGrant}
                disabled={isGranting}
                className="gap-1.5"
              >
                {isGranting ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <ShieldCheck className="size-3.5" />
                )}
                {t("farmer.assistant.consentAllow")}
              </Button>
            </div>
          ) : null}
        </Alert>
      )}

      <section
        aria-label={t("farmer.assistant.transcript")}
        className="rounded-card border border-line bg-surface px-2 py-2 shadow-card"
      >
        <ConversationTranscript
          messages={messages}
          emptyLabel={t("farmer.assistant.empty")}
        />
      </section>

      <div className="flex flex-col items-center gap-3">
        {isLive || isBusy ? (
          <div className="flex items-center gap-4">
            <Button
              type="button"
              variant="ghost"
              onClick={toggleMute}
              aria-pressed={isMuted}
              className="flex size-12 items-center justify-center rounded-full border border-line"
              aria-label={t(isMuted ? "farmer.assistant.unmute" : "farmer.assistant.mute")}
            >
              {isMuted ? <MicOff className="size-5" /> : <Mic className="size-5" />}
            </Button>

            <Button
              type="button"
              variant="danger"
              onClick={() => void end()}
              className="flex h-16 items-center gap-2 rounded-full px-6"
            >
              <PhoneOff className="size-5" />
              {t("farmer.assistant.end")}
            </Button>
          </div>
        ) : (
          <Button
            type="button"
            onClick={() => void start()}
            className="flex size-24 items-center justify-center rounded-full"
            aria-label={t("farmer.assistant.start")}
          >
            <Mic className="size-9" />
          </Button>
        )}

        <p className="text-center text-xs text-muted">
          {isLive ? t("farmer.assistant.interruptHint") : t("farmer.assistant.startHint")}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder={t("farmer.assistant.placeholder")}
          aria-label={t("farmer.assistant.placeholder")}
          // Typing is a first-class way to ask: no need to start the mic first.
          className="min-w-0 flex-1 rounded-control border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/40"
        />
        <Button
          type="submit"
          disabled={draft.trim().length === 0}
          aria-busy={isBusy}
          className="h-11 px-4"
        >
          {isBusy ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
          <span className="sr-only">{t("farmer.assistant.send")}</span>
        </Button>
      </form>
    </div>
  );
}
