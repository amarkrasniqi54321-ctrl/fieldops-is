import { PrismaClient } from "@prisma/client";
import { afterAll, describe, expect, it } from "vitest";

import { createDatabaseHealthCheck } from "@/server/db/health";
import { createHealthHandler } from "@/server/http/health-handler";

const testDatabaseUrl = process.env.DATABASE_URL;

if (!testDatabaseUrl) {
  throw new Error("DATABASE_URL is required for PostgreSQL integration tests.");
}

const reachableClient = new PrismaClient({
  datasources: { db: { url: testDatabaseUrl } },
});
const unavailableClient = new PrismaClient({
  datasources: {
    db: {
      url: "postgresql://fieldops:fieldops_test@127.0.0.1:1/fieldops_test?connect_timeout=1",
    },
  },
});

afterAll(async () => {
  await Promise.all([
    reachableClient.$disconnect(),
    unavailableClient.$disconnect(),
  ]);
});

describe("health handler with PostgreSQL", () => {
  it("returns 200 for a reachable database", async () => {
    const handler = createHealthHandler(
      createDatabaseHealthCheck(reachableClient),
    );

    const response = await handler();

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ status: "ok" });
  });

  it("returns a sanitized 503 for an unavailable database", async () => {
    const handler = createHealthHandler(
      createDatabaseHealthCheck(unavailableClient),
    );

    const response = await handler();
    const body = await response.text();

    expect(response.status).toBe(503);
    expect(response.headers.get("content-type")).toContain(
      "application/problem+json",
    );
    expect(body).not.toContain("127.0.0.1");
    expect(JSON.parse(body)).toEqual({
      type: "about:blank",
      title: "Service Unavailable",
      status: 503,
      detail: "Database is unavailable.",
    });
  });
});
