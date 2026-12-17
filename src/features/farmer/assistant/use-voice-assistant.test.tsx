import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const startSession = vi.fn();
// The hook calls `.catch()` on both, so they must return promises.
const sendUserMessage = vi.fn(async () => undefined);
const endSession = vi.fn(async () => undefined);

vi.mock("@elevenlabs/client", () => ({
  Conversation: { startSession: (...args: unknown[]) => startSession(...args) },
}));

import { useVoiceAssistant } from "./use-voice-assistant";

const SESSION = {
  signed_url: "wss://api.elevenlabs.io/v1/convai/conversation?agent_id=test",
  language: "ne",
  personal_data_allowed: false,
  expires_in: 900,
  session_reference: "ref-1",
  session_token: "token-1",
};

describe("useVoiceAssistant", () => {
  beforeEach(() => {
    startSession.mockImplementation(async () => {
      return { sendUserMessage, endSession, setMicMuted: vi.fn() };
    });

    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        status: 200,
        json: async () => SESSION,
      })),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("starts a session when the farmer types instead of using the microphone", async () => {
    const { result } = renderHook(() => useVoiceAssistant());

    await act(async () => {
      await result.current.sendText("  मेरो गाईलाई ज्वरो आएको छ  ");
    });

    await waitFor(() => expect(startSession).toHaveBeenCalledTimes(1));
    expect(sendUserMessage).toHaveBeenCalledWith("मेरो गाईलाई ज्वरो आएको छ");
    expect(result.current.status).toBe("connected");
    expect(result.current.messages[0]).toMatchObject({
      speaker: "user",
      text: "मेरो गाईलाई ज्वरो आएको छ",
    });
  });

  it("sends the session token as the feedax_session dynamic variable", async () => {
    const { result } = renderHook(() => useVoiceAssistant());

    await act(async () => {
      await result.current.sendText("नमस्ते");
    });

    await waitFor(() => expect(startSession).toHaveBeenCalled());

    expect(startSession).toHaveBeenCalledWith(
      expect.objectContaining({
        signedUrl: SESSION.signed_url,
        dynamicVariables: { feedax_session: SESSION.session_token },
      }),
    );
  });

  it("loads the audio worklets from this origin instead of the SDK's CDN", async () => {
    const { result } = renderHook(() => useVoiceAssistant());

    await act(async () => {
      await result.current.sendText("नमस्ते");
    });

    await waitFor(() => expect(startSession).toHaveBeenCalled());

    const [options] = startSession.mock.calls[0] as [
      { workletPaths?: Record<string, string> },
    ];

    expect(options.workletPaths).toEqual({
      audioConcatProcessor: "/worklets/audioConcatProcessor.js",
      rawAudioProcessor: "/worklets/rawAudioProcessor.js",
      scribeAudioProcessor: "/worklets/scribeAudioProcessor.js",
    });
  });

  it("blames the microphone only when the microphone itself failed", async () => {
    startSession.mockRejectedValueOnce(
      Object.assign(new Error("Permission denied"), { name: "NotAllowedError" }),
    );

    const { result } = renderHook(() => useVoiceAssistant());

    await act(async () => {
      await result.current.sendText("नमस्ते");
    });

    expect(result.current.error).toBe("microphone");
    expect(result.current.status).toBe("idle");
  });

  it("reports a blocked socket as a connection problem, not a missing microphone", async () => {
    // What a CSP-blocked WebSocket looks like to the SDK.
    startSession.mockRejectedValueOnce(new TypeError("Failed to construct 'WebSocket'"));

    const { result } = renderHook(() => useVoiceAssistant());

    await act(async () => {
      await result.current.sendText("नमस्ते");
    });

    expect(result.current.error).toBe("connection");
  });

  it("ignores an empty message", async () => {
    const { result } = renderHook(() => useVoiceAssistant());

    await act(async () => {
      await result.current.sendText("   ");
    });

    expect(startSession).not.toHaveBeenCalled();
    expect(result.current.status).toBe("idle");
  });
});
