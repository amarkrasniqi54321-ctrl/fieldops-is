import { describe, expect, it, vi } from "vitest";

import { createHealthHandler } from "@/server/http/health-handler";

describe("health handler", () => {
  it("returns an OK response when the database is reachable", async () => {
    const healthCheck = { ping: vi.fn().mockResolvedValue(undefined) };

    const response = await createHealthHandler(healthCheck)();

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("application/json");
    await expect(response.json()).resolves.toEqual({ status: "ok" });
    expect(healthCheck.ping).toHaveBeenCalledOnce();
  });

  it("returns RFC 9457-compatible problem details when the database is unavailable", async () => {
    const healthCheck = {
      ping: vi.fn().mockRejectedValue(new Error("secret database details")),
    };

    const response = await createHealthHandler(healthCheck)();
    const body = await response.text();

    expect(response.status).toBe(503);
    expect(response.headers.get("content-type")).toContain(
      "application/problem+json",
    );
    expect(JSON.parse(body)).toEqual({
      type: "about:blank",
      title: "Service Unavailable",
      status: 503,
      detail: "Database is unavailable.",
    });
    expect(body).not.toContain("secret database details");
  });
});
