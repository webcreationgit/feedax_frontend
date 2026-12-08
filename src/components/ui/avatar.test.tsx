import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Avatar, getInitials } from "@/components/ui/avatar";

describe("getInitials", () => {
  it("returns two initials for a Latin name", () => {
    expect(getInitials("Sita Adhikari")).toBe("SA");
  });

  it("returns one grapheme for a Devanagari name", () => {
    expect(getInitials("गीता श्रेष्ठ")).toBe("गी");
  });

  it("returns an empty string when no name is provided", () => {
    expect(getInitials("   ")).toBe("");
  });
});

describe("Avatar", () => {
  it("exposes the full name as an accessible label", () => {
    render(<Avatar name="Sita Adhikari" />);

    expect(screen.getByRole("img", { name: "Sita Adhikari" })).toHaveTextContent("SA");
  });

  it("renders the photo when a source is provided", () => {
    const { container } = render(
      <Avatar name="Sita Adhikari" src="/api/photos/farmers/FDX-F-0001" />,
    );
    const image = container.querySelector("img");

    expect(image).not.toBeNull();
    expect(image?.getAttribute("src")).toContain("/api/photos/farmers/FDX-F-0001");
    expect(screen.getByRole("img", { name: "Sita Adhikari" })).not.toHaveTextContent("SA");
  });
});
