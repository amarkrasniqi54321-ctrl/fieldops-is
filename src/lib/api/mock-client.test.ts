import { describe, expect, it } from "vitest";
import { MockFieldOpsClient } from "./mock-client";

describe("MockFieldOpsClient", () => {
  const client = new MockFieldOpsClient();

  it("returns the contract-shaped admin session", async () => {
    const result = await client.login({ email: "admin@fieldops.local", password: "demo" });
    expect(result.tokenType).toBe("Bearer");
    expect(result.expiresIn).toBe(1800);
    expect(result.user.role).toBe("admin");
  });

  it("rejects invalid demo credentials", async () => {
    await expect(client.login({ email: "admin@fieldops.local", password: "wrong" })).rejects.toThrow(
      "Napačen e-poštni naslov ali geslo.",
    );
  });

  it("filters tickets by status", async () => {
    const result = await client.listTickets({ status: "OPEN" });
    expect(result.items.length).toBeGreaterThan(0);
    expect(result.items.every((ticket) => ticket.status === "OPEN")).toBe(true);
  });

  it("creates, updates and deletes an asset without linked tickets", async () => {
    const created = await client.createAsset({
      inventoryCode: " test-crud-001 ",
      name: "Testna naprava",
      location: "Laboratorij",
      description: "Za preverjanje odjemalskega toka.",
    });
    expect(created.inventoryCode).toBe("TEST-CRUD-001");

    const updated = await client.updateAsset(created.id, { location: "Delavnica" });
    expect(updated.location).toBe("Delavnica");

    await client.deleteAsset(created.id);
    await expect(client.deleteAsset(created.id)).rejects.toThrow("Naprava ne obstaja.");
  });
});
