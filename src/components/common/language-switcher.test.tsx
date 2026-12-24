import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { LanguageContext } from "@/lib/i18n/context";
import { ne } from "@/lib/i18n/dictionaries/ne";

import { LanguageSwitcher } from "./language-switcher";

describe("LanguageSwitcher", () => {
  it("opens a flag menu and switches language", () => {
    const setLocale = vi.fn();

    render(
      <LanguageContext.Provider
        value={{
          locale: "ne",
          setLocale,
          t: (key) => ne[key],
        }}
      >
        <LanguageSwitcher />
      </LanguageContext.Provider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "भाषा: नेपाली" }));

    expect(screen.getByRole("menuitemradio", { name: "नेपाली" })).toHaveAttribute(
      "aria-checked",
      "true",
    );

    fireEvent.click(screen.getByRole("menuitemradio", { name: "English" }));

    expect(setLocale).toHaveBeenCalledWith("en");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("lists flag choices inline for clipped sheets", () => {
    const setLocale = vi.fn();

    render(
      <LanguageContext.Provider
        value={{
          locale: "ne",
          setLocale,
          t: (key) => ne[key],
        }}
      >
        <LanguageSwitcher layout="inline" />
      </LanguageContext.Provider>,
    );

    fireEvent.click(screen.getByRole("radio", { name: "English" }));

    expect(setLocale).toHaveBeenCalledWith("en");
  });
});
