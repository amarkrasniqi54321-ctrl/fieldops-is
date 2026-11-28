import { describe, expect, it } from "vitest";

import { parseServerEnv } from "@/server/config/env";

describe("parseServerEnv", () => {
  it("accepts a valid PostgreSQL URL", () => {
    const result = parseServerEnv({
      DATABASE_URL: "postgresql://user:pass@localhost:5432/fieldops",
    });

    expect(result.DATABASE_URL).toBe(
      "postgresql://user:pass@localhost:5432/fieldops",
    );
  });

  it("rejects a missing DATABASE_URL", () => {
    expect(() => parseServerEnv({})).toThrow("DATABASE_URL");
  });

  it("rejects a URL that does not use PostgreSQL", () => {
    expect(() =>
      parseServerEnv({ DATABASE_URL: "https://example.test/database" }),
    ).toThrow("DATABASE_URL");
  });
});
