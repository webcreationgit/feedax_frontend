import { describe, expect, it } from "vitest";

import { queryKeys } from "./query-keys";

describe("queryKeys", () => {
  it("scopes inbox pages to distinct cache entries", () => {
    expect(queryKeys.admin.notifications({ page: 1 })).toEqual([
      "admin",
      "notifications",
      "inbox",
      { page: 1 },
    ]);
    expect(queryKeys.admin.notifications({ page: 1 })).not.toEqual(
      queryKeys.admin.notifications({ page: 2 }),
    );
  });

  it("includes every sent-history filter in the key", () => {
    const base = { q: "", notificationType: "", page: 1 };

    expect(queryKeys.admin.sentNotifications(base)).not.toEqual(
      queryKeys.admin.sentNotifications({ ...base, q: "goat" }),
    );
    expect(queryKeys.admin.sentNotifications(base)).not.toEqual(
      queryKeys.admin.sentNotifications({
        ...base,
        notificationType: "support_ticket_message",
      }),
    );
  });

  it("nests inbox and sent keys under the shared notifications roots", () => {
    const inbox = queryKeys.admin.notifications({ page: 1 });
    const sent = queryKeys.admin.sentNotifications({
      q: "",
      notificationType: "",
      page: 1,
    });

    expect(inbox.slice(0, 2)).toEqual(
      queryKeys.admin.notificationsRoot as unknown as string[],
    );
    expect(sent.slice(0, 3)).toEqual(
      queryKeys.admin.sentRoot as unknown as string[],
    );
  });

  it("scopes farmer directory filters under an invalidatable root", () => {
    const base = {
      q: "",
      membershipStatus: "",
      farmerType: "",
      page: 1,
    };

    expect(queryKeys.admin.farmers(base)).not.toEqual(
      queryKeys.admin.farmers({ ...base, membershipStatus: "pending" }),
    );
    expect(queryKeys.admin.farmers(base).slice(0, 2)).toEqual(
      queryKeys.admin.farmersRoot as unknown as string[],
    );
  });

  it("keeps farmer animal filters serializable and distinct", () => {
    const base = {
      q: "",
      farmCode: "",
      animalType: "",
      animalStatus: "",
      page: 1,
    };
    const key = queryKeys.farmer.animals(base);

    expect(() => JSON.stringify(key)).not.toThrow();
    expect(queryKeys.farmer.animals(base)).not.toEqual(
      queryKeys.farmer.animals({ ...base, page: 2 }),
    );
    expect(key.slice(0, 2)).toEqual(
      queryKeys.farmer.animalsRoot as unknown as string[],
    );
  });
});
