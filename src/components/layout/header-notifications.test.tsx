import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { LanguageContext } from "@/lib/i18n/context";
import { en } from "@/lib/i18n/dictionaries/en";

import { HeaderNotifications } from "./header-notifications";

const language = {
  locale: "en" as const,
  setLocale: () => {},
  t: (key: keyof typeof en) => en[key],
};

describe("HeaderNotifications", () => {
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
