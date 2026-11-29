import { describe, expect, it } from "vitest";

import { createDatabaseHealthCheck } from "@/server/db/health";

describe("createDatabaseHealthCheck", () => {
  it("executes exactly one SELECT 1 query", async () => {
    const queries: string[] = [];
    const client = {
      async $queryRaw<T>(query: TemplateStringsArray): Promise<T> {
        queries.push(query.join(""));
        return [] as T;
      },
    };

    await createDatabaseHealthCheck(client).ping();

    expect(queries).toEqual(["SELECT 1"]);
  });

  it("propagates a database error to the caller", async () => {
    const error = new Error("database unavailable");
    const client = {
      async $queryRaw<T>(): Promise<T> {
        throw error;
      },
    };

    await expect(createDatabaseHealthCheck(client).ping()).rejects.toBe(error);
  });
});
