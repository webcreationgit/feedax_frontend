import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { StatCard } from "./stat-card";

describe("StatCard", () => {
  it("reports a busy placeholder while its value is loading", () => {
    const { container } = render(<StatCard label="Total farmers" loading />);

    expect(container.querySelector('[aria-busy="true"]')).toBeInTheDocument();
    expect(screen.getByText("Total farmers")).toBeInTheDocument();
  });
});
