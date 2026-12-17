import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { SidebarNav, type SidebarNavSection } from "./sidebar-nav";

vi.mock("next/navigation", () => ({
  usePathname: () => "/admin/farmers",
}));

const sections: SidebarNavSection[] = [
  {
    title: "Main",
    items: [
      {
        label: "Dashboard",
        href: "/admin",
        icon: <span aria-hidden="true" />,
      },
      {
        label: "Farmers",
        href: "/admin/farmers",
        icon: <span aria-hidden="true" />,
      },
      {
        label: "Animals",
        badge: "Soon",
        icon: <span aria-hidden="true" />,
      },
    ],
  },
];

describe("SidebarNav grouped navigation", () => {
  const grouped: SidebarNavSection[] = [
    {
      title: "Main",
      items: [
        {
          label: "People",
          icon: <span aria-hidden="true" />,
          children: [{ label: "Farmers", href: "/admin/farmers" }],
        },
        {
          label: "Operations",
          icon: <span aria-hidden="true" />,
          children: [{ label: "Milk", href: "/admin/milk" }],
        },
      ],
    },
  ];

  it("keeps only one dropdown group open at a time", async () => {
    render(<SidebarNav sections={grouped} />);

    // The active route's group opens by default.
    expect(screen.getByRole("button", { name: "People" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    expect(screen.getByRole("button", { name: "Operations" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );

    fireEvent.click(screen.getByRole("button", { name: "Operations" }));

    expect(screen.getByRole("button", { name: "Operations" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    expect(screen.getByRole("button", { name: "People" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });
});

describe("SidebarNav planned destinations", () => {
  it("keeps the active route while marking previews as unavailable", () => {
    render(<SidebarNav sections={sections} />);

    expect(screen.getByRole("link", { name: "Farmers" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByText("Soon")).toBeInTheDocument();
    expect(screen.getByText("Animals").closest('[aria-disabled="true"]')).not.toBeNull();
  });

  it("keeps icon-only navigation readable to assistive technology", () => {
    render(<SidebarNav sections={sections} collapsed />);

    expect(screen.queryByText("Main")).toBeNull();
    expect(screen.queryByText("Soon")).toBeNull();
    expect(screen.getByRole("link", { name: "Farmers" })).toBeInTheDocument();
  });
});
