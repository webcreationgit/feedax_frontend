import { act, fireEvent, render, screen } from "@testing-library/react";
import { Suspense } from "react";
import { describe, expect, it, vi } from "vitest";

import type { HeaderNotificationSummary } from "@/features/admin/notifications";
import { LanguageContext } from "@/lib/i18n/context";
import { en } from "@/lib/i18n/dictionaries/en";

import { HeaderNotifications, StreamingHeaderNotifications } from "./header-notifications";

vi.mock("@/features/admin/notifications-center/use-notifications-query", () => ({
  useNotificationsList: () => ({ data: undefined }),
}));

const language = {
  locale: "en" as const,
  setLocale: () => {},
  t: (key: keyof typeof en) => en[key],
};

describe("HeaderNotifications", () => {
  it("renders the rest of the page while notifications are loading", async () => {
    const summary = Promise.withResolvers<HeaderNotificationSummary>();

    await act(async () => {
      render(
        <LanguageContext.Provider value={language}>
          <h1>Country settings</h1>
          <Suspense fallback={<span>Loading notifications</span>}>
            <StreamingHeaderNotifications summary={summary.promise} />
          </Suspense>
        </LanguageContext.Provider>,
      );
    });

    expect(screen.getByRole("heading", { name: "Country settings" })).toBeVisible();
    expect(screen.getByText("Loading notifications")).toBeVisible();

    await act(async () => {
      summary.resolve({ available: true, unread: 2, items: [] });
    });
    expect(await screen.findByRole("button", { name: "Notifications (2)" })).toBeVisible();
    expect(screen.queryByText("Loading notifications")).toBeNull();
  });

  it("previews real notifications without implying that a management page exists", () => {
    render(
      <LanguageContext.Provider value={language}>
        <HeaderNotifications
          summary={{
            available: true,
            unread: 2,
            items: [
              {
                id: 1,
                title: "Water report",
                message: "Pump pressure is low.",
                readAt: null,
                createdAt: "2026-11-30T06:15:00.000Z",
              },
            ],
          }}
        />
      </LanguageContext.Provider>,
    );

    fireEvent.click(screen.getByRole("button", { name: /Notifications/ }));

    expect(screen.getByText("Water report")).toBeInTheDocument();
    expect(screen.getByText(/Pump pressure is low/)).toBeInTheDocument();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("says explicitly when notifications are unavailable", () => {
    render(
      <LanguageContext.Provider value={language}>
        <HeaderNotifications summary={{ available: false, unread: 0, items: [] }} />
      </LanguageContext.Provider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Notifications" }));

    expect(
      screen.getByRole("menuitem", { name: "Notifications unavailable" }),
    ).toHaveAttribute("aria-disabled", "true");
  });
});
