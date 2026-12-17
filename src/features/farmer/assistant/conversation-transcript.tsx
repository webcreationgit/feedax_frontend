"use client";

import { useEffect, useRef } from "react";

import { cn } from "@/utils/cn";

import type { AssistantMessage } from "./types";

export function ConversationTranscript({
  messages,
  emptyLabel,
}: {
  messages: readonly AssistantMessage[];
  emptyLabel: string;
}) {
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  if (messages.length === 0) {
    return (
      <p className="py-10 text-center text-sm text-muted">{emptyLabel}</p>
    );
  }

  return (
    <div
      className="flex max-h-[52vh] flex-col gap-3 overflow-y-auto px-1 py-2"
      role="log"
      aria-live="polite"
    >
      {messages.map((message) => (
        <div
          key={message.id}
          className={cn(
            "max-w-[85%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed",
            message.speaker === "user"
              ? "self-end bg-brand-600 text-white"
              : "self-start bg-canvas text-ink",
          )}
        >
          {message.text}
        </div>
      ))}
      <div ref={endRef} />
    </div>
  );
}
