import { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { assertLocalDatabase } from "../../prisma/seed";
import { issueToken } from "@/server/auth/token";
import { handleCreateTicket, handleDeleteTicket, handleGetTicket, handleListTickets, handleUpdateTicket } from "@/server/tickets/handlers";

assertLocalDatabase(process.env.DATABASE_URL, "fieldops_test");
assertLocalDatabase(process.env.DIRECT_URL, "fieldops_test");
const db = new PrismaClient();
const key = Buffer.alloc(32, 9); // Synthetic test key only.
const admin = "73000000-0000-4000-8000-000000000001";
const tech1 = "73000000-0000-4000-8000-000000000002";
const tech2 = "73000000-0000-4000-8000-000000000003";
const asset = "73000000-0000-4000-8000-000000000004";
const unknown = "73000000-0000-4000-8000-000000000099";
const users = [admin, tech1, tech2];
const input = { assetId: asset, title: "Motor fault", description: "The motor makes unusual noise." };
let created = false;

beforeAll(async () => {
  await db.$transaction(async (tx) => {
    await tx.user.createMany({ data: users.map((id, i) => ({ id, email: `ticket-fixture-${i}@fieldops.test`, displayName: `Ticket test ${i}`, role: i === 0 ? "admin" as const : "technician" as const, passwordHash: "not-a-login-fixture" })) });
    await tx.asset.create({ data: { id: asset, inventoryCode: "TEST-TICKETS-730", name: "Test motor", location: "Test lab" } });
  });
  created = true;
});
afterAll(async () => {
  try {
    if (created) await db.$transaction(async (tx) => {
      await tx.ticketEvent.deleteMany({ where: { ticket: { assetId: asset } } });
      await tx.assignment.deleteMany({ where: { ticket: { assetId: asset } } });
      await tx.ticket.deleteMany({ where: { assetId: asset } });
      await tx.asset.delete({ where: { id: asset } });
      await tx.user.deleteMany({ where: { id: { in: users } } });
    });
  } finally { await db.$disconnect(); }
});
async function request(actor: string | null, method = "GET", body?: unknown, suffix = "") {
  const headers = new Headers();
  if (actor) headers.set("authorization", `Bearer ${await issueToken(actor, key)}`);
  if (body === undefined) return new Request(`http://localhost/api/tickets${suffix}`, { method, headers });
  headers.set("content-type", "application/json");
  return new Request(`http://localhost/api/tickets${suffix}`, { method, headers, body: JSON.stringify(body) });
}
async function makeTicket(actor = tech1) {
  const response = await handleCreateTicket(await request(actor, "POST", input), db, key);
  expect(response.status).toBe(201);
  const dto = await response.json();
  return dto.id as string;
}

describe("ticket CRUD with PostgreSQL", () => {
  it("creates a ticket with defaults and CREATED event, edits and withdraws with history", async () => {
    const response = await handleCreateTicket(await request(tech1, "POST", input), db, key);
    expect(response.status).toBe(201);
    const dto = await response.json();
    const id = dto.id as string;
    expect(response.headers.get("location")).toBe(`/api/tickets/${id}`);
    expect(dto).toEqual({ id, ...input, reporterId: tech1, priority: "MEDIUM", category: "OTHER", status: "OPEN", assignedTechnicianIds: [], createdAt: expect.any(String), updatedAt: expect.any(String), resolvedAt: null });
    expect((await handleUpdateTicket(await request(tech1, "PATCH", { title: "New title" }), db, key, id)).status).toBe(200);
    expect((await handleUpdateTicket(await request(admin, "PATCH", { priority: "HIGH" }), db, key, id)).status).toBe(200);
    expect((await handleDeleteTicket(await request(admin, "DELETE"), db, key, id)).status).toBe(204);
    expect((await handleGetTicket(await request(admin), db, key, id)).status).toBe(404);
    expect((await db.ticket.findUniqueOrThrow({ where: { id } })).deletedAt).toBeInstanceOf(Date);
    const events = await db.ticketEvent.findMany({ where: { ticketId: id } });
    expect(events).toHaveLength(4);
    expect(events).toEqual(expect.arrayContaining([
      expect.objectContaining({ eventType: "CREATED", actorId: tech1, changes: { status: { old: null, new: "OPEN" } } }),
      expect.objectContaining({ eventType: "UPDATED", actorId: tech1, changes: { title: { old: input.title, new: "New title" } } }),
      expect.objectContaining({ eventType: "UPDATED", actorId: admin, changes: { priority: { old: "MEDIUM", new: "HIGH" } } }),
      expect.objectContaining({ eventType: "DELETED", actorId: admin, changes: { deletedAt: { old: null, new: expect.any(String) } } }),
    ]));
  });

  it("filters by visibility, status and asset before pagination", async () => {
    const own = await makeTicket(tech1);
    const assigned = await makeTicket(tech2);
    const hidden = await makeTicket(tech2);
    await db.assignment.create({ data: { ticketId: assigned, technicianId: tech1, assignedById: admin } });
    await db.ticket.update({ where: { id: assigned }, data: { status: "IN_PROGRESS" } });
    const suffix = `?assetId=${asset}&status=IN_PROGRESS&page=1&pageSize=1`;
    const response = await handleListTickets(await request(tech1, "GET", undefined, suffix), db, key);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ page: 1, pageSize: 1, total: 1, items: [expect.objectContaining({ id: assigned, assignedTechnicianIds: [tech1] })] });
    expect((await handleGetTicket(await request(tech1), db, key, own)).status).toBe(200);
    expect((await handleGetTicket(await request(tech1), db, key, hidden)).status).toBe(404);
    expect((await handleGetTicket(await request(admin), db, key, hidden)).status).toBe(200);
    expect((await handleGetTicket(await request(tech1), db, key, assigned)).status).toBe(200);
  });

  it("enforces authentication, input validation and immutable fields", async () => {
    const id = await makeTicket();
    expect((await handleListTickets(await request(null), db, key)).status).toBe(401);
    expect((await handleCreateTicket(await request(admin, "POST", input), db, key)).status).toBe(403);
    expect((await handleCreateTicket(await request(tech1, "POST", { ...input, assetId: unknown }), db, key)).status).toBe(404);
    expect((await handleCreateTicket(await request(tech1, "POST", { ...input, reporterId: tech2 }), db, key)).status).toBe(422);
    expect((await handleCreateTicket(await request(tech1, "POST", { ...input, description: " " }), db, key)).status).toBe(422);
    expect((await handleUpdateTicket(await request(tech1, "PATCH", { status: "RESOLVED" }), db, key, id)).status).toBe(422);
    expect((await handleUpdateTicket(await request(tech2, "PATCH", { title: "Forbidden edit" }), db, key, id)).status).toBe(403);
    expect((await handleListTickets(await request(admin, "GET", undefined, "?status=BAD&pageSize=101"), db, key)).status).toBe(422);
    expect(await db.ticketEvent.count({ where: { ticketId: id } })).toBe(1);
  });

  it("rejects deletion of assigned tickets and edits of non-open tickets without events", async () => {
    const id = await makeTicket(tech2);
    await db.assignment.create({ data: { ticketId: id, technicianId: tech2, assignedById: admin } });
    expect((await handleDeleteTicket(await request(tech1, "DELETE"), db, key, id)).status).toBe(403);
    expect((await handleDeleteTicket(await request(admin, "DELETE"), db, key, id)).status).toBe(409);
    await db.ticket.update({ where: { id }, data: { status: "IN_PROGRESS" } });
    expect((await handleUpdateTicket(await request(admin, "PATCH", { title: "Blocked edit" }), db, key, id)).status).toBe(409);
    expect((await db.ticket.findUniqueOrThrow({ where: { id } })).deletedAt).toBeNull();
    expect(await db.ticketEvent.count({ where: { ticketId: id } })).toBe(1);
  });
});
