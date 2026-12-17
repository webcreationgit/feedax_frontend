import { describe, expect, it, vi } from "vitest";

import { createUserAction, updateUserStatusAction } from "./actions";

vi.mock("next/headers", () => ({
  cookies: vi.fn().mockResolvedValue({
    get: (name: string) => (name === "feedax_session" ? { value: "mock-valid-token" } : undefined),
  }),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

describe("User Management Actions", () => {
  it("rejects user creation with missing required fields", async () => {
    const formData = new FormData();
    formData.set("name", "");
    formData.set("mobile", "");

    const res = await createUserAction(null, formData);

    expect(res.success).toBe(false);
    expect(res.errors?.name).toBeDefined();
    expect(res.errors?.mobile).toBeDefined();
  });

  it("validates Nepal 10-digit mobile number format", async () => {
    const formData = new FormData();
    formData.set("name", "Test User");
    formData.set("mobile", "12345"); // Invalid short number
    formData.append("roles", "field_officer");

    const res = await createUserAction(null, formData);

    expect(res.success).toBe(false);
    expect(res.errors?.mobile?.[0]).toContain("10-digit Nepal mobile");
  });

  it("validates email format if provided", async () => {
    const formData = new FormData();
    formData.set("name", "Test User");
    formData.set("mobile", "9812345678");
    formData.set("email", "invalid-email");
    formData.append("roles", "field_officer");

    const res = await createUserAction(null, formData);

    expect(res.success).toBe(false);
    expect(res.errors?.email).toBeDefined();
  });

  it("requires at least one assigned role", async () => {
    const formData = new FormData();
    formData.set("name", "Test User");
    formData.set("mobile", "9812345678");

    const res = await createUserAction(null, formData);

    expect(res.success).toBe(false);
    expect(res.errors?.roles).toBeDefined();
  });

  it("requires authentication for status changes", async () => {
    const { cookies } = await import("next/headers");
    vi.mocked(cookies).mockResolvedValueOnce({
      get: () => undefined,
    } as unknown as Awaited<ReturnType<typeof cookies>>);

    const res = await updateUserStatusAction(999, "suspended");

    expect(res.success).toBe(false);
    expect(res.message).toContain("Authentication required");
  });
});
