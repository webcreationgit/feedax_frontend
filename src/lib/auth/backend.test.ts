import { describe, expect, it } from "vitest";

import { LaravelError, toAuthUser } from "./backend";

describe("toAuthUser", () => {
  it("normalizes roles, permissions and language", () => {
    const user = toAuthUser({
      id: 12,
      name: "  Sita Devi  ",
      roles: ["farmer", "farmer", " staff "],
      permissions: ["milk.view"],
      preferred_language: "en",
      two_factor_enabled: true,
      mobile: "+9779800000000",
    });

    expect(user).toEqual({
      id: 12,
      name: "Sita Devi",
      roles: ["farmer", "staff"],
      permissions: ["milk.view"],
      preferredLanguage: "en",
      twoFactorEnabled: true,
      farmerCode: null,
    });
    expect(user).not.toHaveProperty("mobile");
  });

  it("defaults to Nepali and disabled 2FA", () => {
    const user = toAuthUser({
      id: "3",
      name: "Ram",
      preferred_language: null,
    });

    expect(user.id).toBe(3);
    expect(user.preferredLanguage).toBe("ne");
    expect(user.twoFactorEnabled).toBe(false);
    expect(user.roles).toEqual([]);
    expect(user.farmerCode).toBeNull();
  });

  it("keeps the farmer code when the account owns a profile", () => {
    const user = toAuthUser({ id: 5, name: "Ram", farmer_code: "FDX-F-0001" });

    expect(user.farmerCode).toBe("FDX-F-0001");
  });

  it("rejects a missing user id", () => {
    expect(() => toAuthUser({ name: "No id" })).toThrow(LaravelError);
  });
});
