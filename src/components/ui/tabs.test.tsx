import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { TabStrip } from "@/components/ui/tabs";

const items = [
  { id: "info", label: "Info" },
  { id: "milk", label: "Milk" },
  { id: "feed", label: "Feed" },
] as const;

type Tab = (typeof items)[number]["id"];

function Harness({ initial = "info" }: { initial?: Tab }) {
  const [tab, setTab] = useState<Tab>(initial);

  return <TabStrip ariaLabel="Animal sections" items={items} value={tab} onChange={setTab} />;
}

describe("TabStrip", () => {
  it("exposes a named tab list and marks only the selected tab", () => {
    render(<Harness />);

    expect(screen.getByRole("tablist", { name: "Animal sections" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Info" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: "Milk" })).toHaveAttribute("aria-selected", "false");
  });

  it("keeps only the selected tab in the tab order", () => {
    render(<Harness />);

    expect(screen.getByRole("tab", { name: "Info" })).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("tab", { name: "Milk" })).toHaveAttribute("tabindex", "-1");
  });

  it("moves selection and focus with the arrow keys", () => {
    render(<Harness />);

    fireEvent.keyDown(screen.getByRole("tab", { name: "Info" }), { key: "ArrowRight" });

    const milk = screen.getByRole("tab", { name: "Milk" });
    expect(milk).toHaveAttribute("aria-selected", "true");
    expect(milk).toHaveFocus();

    fireEvent.keyDown(milk, { key: "ArrowLeft" });
    expect(screen.getByRole("tab", { name: "Info" })).toHaveAttribute("aria-selected", "true");
  });

  it("wraps at the ends and jumps with Home and End", () => {
    render(<Harness />);

    fireEvent.keyDown(screen.getByRole("tab", { name: "Info" }), { key: "ArrowLeft" });
    expect(screen.getByRole("tab", { name: "Feed" })).toHaveAttribute("aria-selected", "true");

    fireEvent.keyDown(screen.getByRole("tab", { name: "Feed" }), { key: "Home" });
    expect(screen.getByRole("tab", { name: "Info" })).toHaveAttribute("aria-selected", "true");

    fireEvent.keyDown(screen.getByRole("tab", { name: "Info" }), { key: "End" });
    expect(screen.getByRole("tab", { name: "Feed" })).toHaveAttribute("aria-selected", "true");
  });

  it("reports the clicked tab to the caller", () => {
    const onChange = vi.fn();

    render(
      <TabStrip ariaLabel="Animal sections" items={items} value="info" onChange={onChange} />,
    );

    fireEvent.click(screen.getByRole("tab", { name: "Feed" }));

    expect(onChange).toHaveBeenCalledWith("feed");
  });
});
