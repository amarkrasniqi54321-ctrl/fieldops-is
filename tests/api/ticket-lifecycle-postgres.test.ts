import { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { assertLocalDatabase } from "../../prisma/seed";
import { issueToken } from "@/server/auth/token";
import { handleAssignTechnician } from "@/server/assignments/handlers";
import { handleCreateTicket, handleDeleteTicket, handleGetTicket, handleUpdateTicket } from "@/server/tickets/handlers";
import { handleChangeTicketStatus, handleListTicketEvents } from "@/server/tickets/lifecycle-handlers";

assertLocalDatabase(process.env.DATABASE_URL, "fieldops_test");
assertLocalDatabase(process.env.DIRECT_URL, "fieldops_test");
const db = new PrismaClient();
const key = Buffer.alloc(32, 11); // Test key only.
const admin = "75000000-0000-4000-8000-000000000001";
const reporter = "75000000-0000-4000-8000-000000000002";
const technician = "75000000-0000-4000-8000-000000000003";
const outsider = "75000000-0000-4000-8000-000000000004";
const asset = "75000000-0000-4000-8000-000000000005";
const unknown = "75000000-0000-4000-8000-000000000099";
const users = [admin, reporter, technician, outsider];
let created = false;

beforeAll(async () => {
  await db.$transaction(async (tx) => {
    await tx.user.createMany({ data: users.map((id, i) => ({
      id, email: `lifecycle-fixture-${i}@fieldops.test`, displayName: `Lifecycle test ${i}`,
      role: i === 0 ? "admin" as const : "technician" as const, passwordHash: "not-a-login-fixture",
    })) });
    await tx.asset.create({ data: { id: asset, inventoryCode: "TEST-LIFECYCLE-750", name: "Test device", location: "Test lab" } });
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
async function makeTicket(assign = true) {
  const response = await handleCreateTicket(await request(reporter, "POST", {
    assetId: asset, title: "Lifecycle fault", description: "The device requires maintenance.",
  }), db, key);
  expect(response.status).toBe(201);
  const id = (await response.json()).id as string;
  if (assign) expect((await handleAssignTechnician(await request(admin, "POST", { technicianId: technician }), db, key, id)).status).toBe(201);
  return id;
}
async function change(id: string, actor: string | null, status: string) {
  return handleChangeTicketStatus(await request(actor, "POST", { status }), db, key, id);
}
async function history(id: string, actor: string | null, query = "") {
  return handleListTicketEvents(await request(actor, "GET", undefined, `/${id}/events${query}`), db, key, id);
}

describe("ticket lifecycle with PostgreSQL", () => {
  it("completes both transitions and returns the same public DTO and history", async () => {
    const id = await makeTicket();
    const started = await change(id, technician, "IN_PROGRESS");
    expect(started.status).toBe(200);
    expect(await started.json()).toMatchObject({ id, status: "IN_PROGRESS", resolvedAt: null, assignedTechnicianIds: [technician] });
    const finished = await change(id, technician, "RESOLVED");
    expect(finished.status).toBe(200);
    const dto = await finished.json();
    expect(dto).toMatchObject({ status: "RESOLVED", resolvedAt: expect.any(String) });
    expect(await (await handleGetTicket(await request(reporter), db, key, id)).json()).toEqual(dto);
    const page = await history(id, technician);
    expect(page.status).toBe(200);
    const result = await page.json();
    expect(result).toMatchObject({ total: 4, page: 1, pageSize: 20 });
    expect(result.items).toEqual(expect.arrayContaining([
      expect.objectContaining({ eventType: "CREATED", actorId: reporter }),
      expect.objectContaining({ eventType: "ASSIGNED", actorId: admin }),
      expect.objectContaining({ eventType: "STATUS_CHANGED", actorId: technician, changes: { status: { old: "OPEN", new: "IN_PROGRESS" } } }),
      expect.objectContaining({ eventType: "STATUS_CHANGED", actorId: technician, createdAt: dto.resolvedAt, changes: { status: { old: "IN_PROGRESS", new: "RESOLVED" } } }),
    ]));
    expect(await db.ticketEvent.count({ where: { ticketId: id, eventType: "STATUS_CHANGED" } })).toBe(2);
    expect((await change(id, technician, "IN_PROGRESS")).status).toBe(409);
  });

  it("denies invalid transitions and actors without creating events", async () => {
    const id = await makeTicket();
    expect((await change(id, null, "IN_PROGRESS")).status).toBe(401);
    expect((await change(id, admin, "IN_PROGRESS")).status).toBe(403);
    expect((await change(id, reporter, "IN_PROGRESS")).status).toBe(403);
    expect((await change(id, outsider, "IN_PROGRESS")).status).toBe(403);
    expect((await change(id, technician, "RESOLVED")).status).toBe(409);
    expect((await change(id, technician, "OPEN")).status).toBe(422);
    expect((await change(unknown, technician, "IN_PROGRESS")).status).toBe(404);
    const invalid = await handleChangeTicketStatus(await request(technician, "POST", { status: "IN_PROGRESS", actorId: admin }), db, key, id);
    expect(invalid.status).toBe(422);
    expect(await db.ticketEvent.count({ where: { ticketId: id } })).toBe(2);
    expect(await db.ticket.findUniqueOrThrow({ where: { id } })).toMatchObject({ status: "OPEN", resolvedAt: null });
  });

  it("serializes concurrent identical transitions and creates exactly one event", async () => {
    const id = await makeTicket();
    const responses = await Promise.all([change(id, technician, "IN_PROGRESS"), change(id, technician, "IN_PROGRESS")]);
    expect(responses.map((response) => response.status).sort()).toEqual([200, 409]);
    expect(await db.ticketEvent.count({ where: { ticketId: id, eventType: "STATUS_CHANGED" } })).toBe(1);
    expect((await change(id, technician, "IN_PROGRESS")).status).toBe(409);
    expect(await db.ticket.findUniqueOrThrow({ where: { id } })).toMatchObject({ status: "IN_PROGRESS", resolvedAt: null });
  });

  it("paginates history, hides unauthorized tickets and preserves withdrawn history for admin", async () => {
    const id = await makeTicket(false);
    expect((await history(id, outsider)).status).toBe(404);
    expect((await history(id, null)).status).toBe(401);
    expect((await history(id, reporter)).status).toBe(200);
    expect((await history(id, admin, "?pageSize=101")).status).toBe(422);
    expect((await handleUpdateTicket(await request(reporter, "PATCH", { title: "Updated lifecycle fault" }), db, key, id)).status).toBe(200);
    expect((await handleDeleteTicket(await request(admin, "DELETE"), db, key, id)).status).toBe(204);
    expect((await history(id, reporter)).status).toBe(404);
    expect((await history(id, outsider)).status).toBe(404);
    expect((await change(id, technician, "IN_PROGRESS")).status).toBe(404);
    const response = await history(id, admin, "?page=2&pageSize=1");
    expect(response.status).toBe(200);
    const ordered = await db.ticketEvent.findMany({ where: { ticketId: id }, orderBy: [{ createdAt: "asc" }, { id: "asc" }] });
    const result = await response.json();
    expect(result).toEqual({ items: [JSON.parse(JSON.stringify(ordered[1]))], total: 3, page: 2, pageSize: 1 });
    expect(ordered.map((event) => event.eventType).sort()).toEqual(["CREATED", "DELETED", "UPDATED"]);
    expect(result.items[0]).not.toHaveProperty("passwordHash");
    expect(await (await history(id, admin, "?page=99&pageSize=1")).json()).toEqual({ items: [], total: 3, page: 99, pageSize: 1 });
  });
});
