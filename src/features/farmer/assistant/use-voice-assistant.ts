"use client";

import type { VoiceConversation } from "@elevenlabs/client";
import { useCallback, useEffect, useRef, useState } from "react";

import type { AssistantError, AssistantMessage } from "./types";

export type AssistantStatus = "idle" | "connecting" | "connected" | "ended";

export type AssistantMode = "listening" | "speaking" | null;

interface SessionResponse {
  signed_url: string;
  language: string;
  personal_data_allowed: boolean;
  expires_in: number;
  /** Present unless the audit write failed; used only to close the record. */
  session_reference?: string;
  /** Bearer the agent's tools and the post-call webhook use to name this farmer. */
  session_token?: string;
}

/**
 * The name must match AiSessionToken::DYNAMIC_VARIABLE on the backend: the
 * agent's tool calls send it back, and Laravel decrypts it to find the session.
 */
const SESSION_VARIABLE = "feedax_session";

const SESSION_PATH = "/api/ai/assistant/session";

/**
 * The SDK otherwise pulls its AudioWorklet modules from a CDN, which our CSP
 * blocks. These copies are served from /public, so the worklets load from the
 * same origin as the page.
 */
const WORKLET_PATHS = {
  audioConcatProcessor: "/worklets/audioConcatProcessor.js",
  rawAudioProcessor: "/worklets/rawAudioProcessor.js",
  scribeAudioProcessor: "/worklets/scribeAudioProcessor.js",
} as const;

/**
 * The SDK rejects with the browser's DOMException. Only these names mean the
 * microphone is the problem; everything else (a blocked socket, CSP, a dead
 * network) is a connection failure and must not be blamed on the device.
 */
const MICROPHONE_ERRORS = new Set([
  "NotAllowedError",
  "NotFoundError",
  "NotReadableError",
  "OverconstrainedError",
  "SecurityError",
]);

function isMicrophoneError(caught: unknown): boolean {
  const name = (caught as { name?: unknown } | null)?.name;

  return typeof name === "string" && MICROPHONE_ERRORS.has(name);
}

function sessionErrorFor(status: number): AssistantError {
  if (status === 429) return "rateLimited";
  if (status === 401 || status === 403) return "session";
  return "unavailable";
}

/**
 * Keeps all ElevenLabs SDK calls in one place so components stay presentational.
 *
 * The signed URL is requested only when the farmer starts talking, is held in
 * memory for the call, and is never stored.
 */
export function useVoiceAssistant() {
  const conversationRef = useRef<VoiceConversation | null>(null);
  const sessionRef = useRef<string | null>(null);
  const mountedRef = useRef(true);
  /** True from the first click until the socket settles, so a second tap or a
   *  typed message cannot open two sessions. */
  const startingRef = useRef(false);
  /** A message typed before the session was live, sent once it connects. */
  const pendingTextRef = useRef<string | null>(null);

  const [status, setStatus] = useState<AssistantStatus>("idle");
  const [mode, setMode] = useState<AssistantMode>(null);
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [error, setError] = useState<AssistantError | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [personalDataAllowed, setPersonalDataAllowed] = useState<boolean | null>(null);

  /** Best-effort close so duration is recorded; never blocks the farmer. */
  const closeRecordedSession = useCallback((reference: string | null) => {
    if (!reference) return;

    void fetch(`${SESSION_PATH}/${encodeURIComponent(reference)}/end`, {
      method: "POST",
      credentials: "same-origin",
      keepalive: true,
      headers: { Accept: "application/json" },
    }).catch(() => undefined);
  }, []);

  const end = useCallback(async () => {
    const conversation = conversationRef.current;
    conversationRef.current = null;

    if (conversation) {
      try {
        await conversation.endSession();
      } catch {
        // The socket may already be gone; nothing left to release.
      }
    }

    closeRecordedSession(sessionRef.current);
    sessionRef.current = null;

    if (mountedRef.current) {
      setMode(null);
      setStatus("ended");
      setIsMuted(false);
    }
  }, [closeRecordedSession]);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      const conversation = conversationRef.current;
      conversationRef.current = null;

      if (conversation) {
        void conversation.endSession().catch(() => undefined);
      }

      closeRecordedSession(sessionRef.current);
      sessionRef.current = null;
    };
  }, [closeRecordedSession]);

  const appendMessage = useCallback((message: AssistantMessage) => {
    setMessages((current) => [...current, message]);
  }, []);

  const start = useCallback(async (initialText?: string) => {
    if (conversationRef.current || startingRef.current) return;

    startingRef.current = true;
    pendingTextRef.current = initialText?.trim() ? initialText.trim() : null;

    setError(null);
    setStatus("connecting");

    let session: SessionResponse;

    try {
      const response = await fetch(SESSION_PATH, {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        headers: { Accept: "application/json" },
      });

      if (!response.ok) {
        pendingTextRef.current = null;
        startingRef.current = false;
        setError(sessionErrorFor(response.status));
        setStatus("idle");
        return;
      }

      session = (await response.json()) as SessionResponse;
    } catch {
      pendingTextRef.current = null;
      startingRef.current = false;
      setError("connection");
      setStatus("idle");
      return;
    }

    if (!session.signed_url) {
      pendingTextRef.current = null;
      startingRef.current = false;
      setError("session");
      setStatus("idle");
      return;
    }

    if (!mountedRef.current) {
      closeRecordedSession(session.session_reference ?? null);
      return;
    }

    setPersonalDataAllowed(session.personal_data_allowed);
    sessionRef.current = session.session_reference ?? null;

    try {
      const { Conversation } = await import("@elevenlabs/client");
      if (!mountedRef.current) return;

      const conversation = await Conversation.startSession({
        signedUrl: session.signed_url,
        connectionType: "websocket",
        workletPaths: WORKLET_PATHS,
        ...(session.session_token
          ? { dynamicVariables: { [SESSION_VARIABLE]: session.session_token } }
          : {}),
        onConnect: () => {
          if (mountedRef.current) setStatus("connected");
        },
        onDisconnect: () => {
          conversationRef.current = null;
          if (mountedRef.current) {
            setStatus("ended");
            setMode(null);
          }
        },
        onError: () => {
          if (mountedRef.current) setError("connection");
        },
        onModeChange: ({ mode: nextMode }) => {
          if (mountedRef.current) setMode(nextMode);
        },
        onMessage: ({ message, source }) => {
          if (!message) return;
          appendMessage({
            id: `${source}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            speaker: source === "user" ? "user" : "ai",
            text: message,
          });
        },
      });

      conversationRef.current = conversation as VoiceConversation;
      startingRef.current = false;

      if (!mountedRef.current) {
        void conversation.endSession().catch(() => undefined);
        return;
      }

      setStatus("connected");

      // Typing is enough to begin: whatever was written while the socket was
      // opening goes out as soon as it is live.
      const pending = pendingTextRef.current;
      pendingTextRef.current = null;

      if (pending !== null) {
        appendMessage({ id: `user-${Date.now()}`, speaker: "user", text: pending });

        try {
          await conversation.sendUserMessage(pending);
        } catch {
          setError("connection");
        }
      }
    } catch (caught) {
      pendingTextRef.current = null;
      startingRef.current = false;
      // Report what actually failed: a denied/absent microphone, or the socket
      // never coming up (CSP, offline, provider refusing the signed URL).
      setError(isMicrophoneError(caught) ? "microphone" : "connection");
      setStatus("idle");
    }
  }, [appendMessage, closeRecordedSession]);

  const toggleMute = useCallback(() => {
    const conversation = conversationRef.current;
    if (!conversation) return;

    const next = !isMuted;
    conversation.setMicMuted(next);
    setIsMuted(next);
  }, [isMuted]);

  const sendText = useCallback(
    async (text: string) => {
      const trimmed = text.trim();

      if (!trimmed) return;

      const conversation = conversationRef.current;

      // No session yet: typing opens one and this becomes the first message,
      // so a farmer who cannot or will not use the microphone is not blocked.
      if (!conversation) {
        if (startingRef.current) {
          pendingTextRef.current = trimmed;
          return;
        }

        await start(trimmed);
        return;
      }

      appendMessage({
        id: `user-${Date.now()}`,
        speaker: "user",
        text: trimmed,
      });

      try {
        await conversation.sendUserMessage(trimmed);
      } catch {
        setError("connection");
      }
    },
    [appendMessage, start],
  );

  return {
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
  };
}
