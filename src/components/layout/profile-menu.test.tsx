import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { LanguageContext } from "@/lib/i18n/context";
import { en } from "@/lib/i18n/dictionaries/en";

import { ProfileMenu } from "./profile-menu";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
}));

const language = {
  locale: "en" as const,
  setLocale: () => {},
  t: (key: keyof typeof en) => en[key],
};

describe("ProfileMenu", () => {
  it("shows unavailable account destinations without linking to them", () => {
    render(
      <LanguageContext.Provider value={language}>
        <ProfileMenu name="Local Admin" />
      </LanguageContext.Provider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Account menu" }));

    expect(screen.getByRole("menuitem", { name: "Profile" })).toBeDisabled();
    expect(screen.getByRole("menuitem", { name: "Account settings" })).toBeDisabled();
    expect(screen.getByRole("menuitem", { name: "Sign out" })).toBeEnabled();
  });

  it("opens farmer settings from the account menu", () => {
    render(
      <LanguageContext.Provider value={language}>
        <ProfileMenu
          name="Ram Bahadur"
          profileHref="/farmer/profile"
          settingsHref="/farmer/profile"
          settingsLabel="Settings"
        />
      </LanguageContext.Provider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Account menu" }));

    expect(screen.getByRole("menuitem", { name: "Profile" })).toBeEnabled();
    expect(screen.getByRole("menuitem", { name: "Settings" })).toBeEnabled();
  });
});
