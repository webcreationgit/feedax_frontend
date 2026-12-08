import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ToastProvider, useToast } from "./toast";

function ToastHarness() {
  const toast = useToast();

  return (
    <div>
      <button
        type="button"
        onClick={() => toast.success("Settings saved successfully.")}
      >
        Trigger success
      </button>
      <button type="button" onClick={() => toast.error("Failed to save.", "Error")}>
        Trigger error
      </button>
    </div>
  );
}

describe("ToastProvider", () => {
  it("shows and dismisses toast messages cleanly", () => {
    render(
      <ToastProvider>
        <ToastHarness />
      </ToastProvider>,
    );

    fireEvent.click(screen.getByText("Trigger success"));
    expect(screen.getByText("Settings saved successfully.")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Dismiss notification" }));
    expect(screen.queryByText("Settings saved successfully.")).not.toBeInTheDocument();
  });

  it("auto-dismisses after the timeout expires", () => {
    vi.useFakeTimers();
    try {
      render(
        <ToastProvider>
          <ToastHarness />
        </ToastProvider>,
      );

      fireEvent.click(screen.getByText("Trigger error"));
      expect(screen.getByText("Error")).toBeInTheDocument();
      expect(screen.getByText("Failed to save.")).toBeInTheDocument();

      act(() => {
        vi.advanceTimersByTime(6000);
      });

      expect(screen.queryByText("Failed to save.")).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });
});
