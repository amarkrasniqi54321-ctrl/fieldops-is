import { PrismaClient } from "@prisma/client";
import argon2 from "argon2";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { assertLocalDatabase, assetIds, ids, seedDatabase, ticketIds, userIds } from "../../prisma/seed";

assertLocalDatabase(process.env.DATABASE_URL, "fieldops_test");
assertLocalDatabase(process.env.DIRECT_URL, "fieldops_test");
const db = new PrismaClient();
// Synthetic credentials for an isolated test database only.
const passwords = { admin: "fixture-admin-only", tech1: "fixture-tech1-only", tech2: "fixture-tech2-only" };

beforeAll(async () => { await seedDatabase(db, passwords); });
afterAll(async () => { await db.$disconnect(); });

describe("PostgreSQL model", () => {
  it("seeds both roles, all statuses and consistent history without duplicates", async () => {
    const before = await db.user.findUniqueOrThrow({ where: { id: ids.admin } });
    await seedDatabase(db, passwords);
    const users = await db.user.findMany({ where: { id: { in: userIds } } });
    const tickets = await db.ticket.findMany({ where: { id: { in: ticketIds } } });
    expect(users.map((u) => u.role).sort()).toEqual(["admin", "technician", "technician"]);
    expect(tickets.map((t) => t.status).sort()).toEqual(["IN_PROGRESS", "OPEN", "RESOLVED"]);
    expect(await db.asset.count({ where: { id: { in: assetIds } } })).toBe(3);
    expect(await db.assignment.count({ where: { ticketId: { in: ticketIds } } })).toBe(2);
    expect(await db.ticketEvent.count({ where: { ticketId: { in: ticketIds } } })).toBe(8);
    const after = await db.user.findUniqueOrThrow({ where: { id: ids.admin } });
    expect(after.passwordHash).toBe(before.passwordHash);
    expect(after.passwordHash).toMatch(/^\$argon2id\$/);
    await expect(argon2.verify(after.passwordHash, passwords.admin)).resolves.toBe(true);
  });

  it("rejects duplicate assignments and deletion of referenced assets", async () => {
    await expect(db.assignment.create({ data: {
      ticketId: ids.progress, technicianId: ids.tech2, assignedById: ids.admin,
    } })).rejects.toMatchObject({ code: "P2002" });
    await expect(db.asset.delete({ where: { id: ids.asset1 } })).rejects.toMatchObject({ code: "P2003" });
  });

  it("rejects a resolved ticket without a resolution time", async () => {
    await expect(db.$executeRaw`UPDATE "Ticket" SET "resolvedAt" = NULL WHERE "id" = ${ids.resolved}::uuid`)
      .rejects.toMatchObject({ code: "P2010", meta: { code: "23514" } });
  });
});
