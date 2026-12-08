export type AssistantSpeaker = "user" | "ai";

export interface AssistantMessage {
  id: string;
  speaker: AssistantSpeaker;
  text: string;
}

/** Failure reasons the panel can explain in the farmer's language. */
export type AssistantError =
  | "microphone"
  | "session"
  | "connection"
  | "rateLimited"
  | "unavailable";

export const ASSISTANT_LANGUAGES = ["ne", "en"] as const;

export type AssistantLanguage = (typeof ASSISTANT_LANGUAGES)[number];
