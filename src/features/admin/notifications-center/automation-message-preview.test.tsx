import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { AutomationMessagePreview, estimateSmsMetrics } from "./automation-message-preview";
import type { AdminNotificationTemplates } from "./types";

it("shows the selected channel and language and updates when the draft changes", () => {
  const templates: AdminNotificationTemplates = {
    in_app: { title_en: "Notice", title_ne: "सूचना", body_en: "Hello {{ farmer_name }}", body_ne: "नमस्ते" },
    email: { subject_en: "Plan reminder", subject_ne: "योजना सम्झना", body_en: "Plan: {plan}", body_ne: "योजना: {plan}" },
    sms: { body_en: "Renew {plan}", body_ne: "नवीकरण गर्नुहोस्" },
  };
  const channels = { in_app: true, email: true, sms: true };
  const { rerender } = render(<AutomationMessagePreview templates={templates} channels={channels} locale="en" live />);
  expect(screen.getByText("Hello Ram Bahadur Thapa")).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: /^Email$/ }));
  expect(screen.getByText("Plan: Gold Annual")).toBeInTheDocument();
  expect(screen.getByText(/Plan reminder/)).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "नेपाली" }));
  expect(screen.getByText("योजना: Gold Annual")).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: /^SMS$/ }));
  rerender(<AutomationMessagePreview templates={{ ...templates, sms: { ...templates.sms, body_ne: "नयाँ योजना: {{ plan }}" } }} channels={channels} locale="en" live />);
  expect(screen.getByText("नयाँ योजना: Gold Annual")).toBeInTheDocument();
});

it("counts extended GSM characters and Unicode code units for SMS segments", () => {
  expect(estimateSmsMetrics("^".repeat(81))).toMatchObject({ encoding: "GSM-7", segments: 2 });
  expect(estimateSmsMetrics("🐄".repeat(36))).toMatchObject({ encoding: "Unicode", segments: 2 });
});
