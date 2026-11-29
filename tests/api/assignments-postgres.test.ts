import { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { assertLocalDatabase } from "../../prisma/seed";
import { issueToken } from "@/server/auth/token";
import { handleAssignTechnician, handleListTechnicians } from "@/server/assignments/handlers";
import { handleGetTicket, handleDeleteTicket } from "@/server/tickets/handlers";

assertLocalDatabase(process.env.DATABASE_URL, "fieldops_test");
assertLocalDatabase(process.env.DIRECT_URL, "fieldops_test");
const db = new PrismaClient();
const key = Buffer.alloc(32, 10); // Synthetic test key only.
const id = (n: number) => `74000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const admin = id(1), tech1 = id(2), tech2 = id(3), inactive = id(4), asset = id(5), missing = id(99);
const users = [admin, tech1, tech2, inactive];
let created = false;

beforeAll(async () => {
  await db.$transaction(async (tx) => {
    await tx.user.createMany({ data: users.map((userId, i) => ({ id: userId, email: `assignment-fixture-${i}@fieldops.test`, displayName: `Assignment test ${i}`, role: i === 0 ? "admin" as const : "technician" as const, active: userId !== inactive, passwordHash: "not-a-login-fixture" })) });
    await tx.asset.create({ data: { id: asset, inventoryCode: "TEST-ASSIGNMENTS-740", name: "Test device", location: "Test lab" } });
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
async function request(actor: string | null, path: string, method = "GET", body?: unknown) {
  const headers = new Headers();
  if (actor) headers.set("authorization", `Bearer ${await issueToken(actor, key)}`);
  if (body === undefined) return new Request(`http://localhost${path}`, { method, headers });
  headers.set("content-type", "application/json");
  return new Request(`http://localhost${path}`, { method, headers, body: JSON.stringify(body) });
}
async function ticket(status: "OPEN" | "IN_PROGRESS" | "RESOLVED" = "OPEN", withdrawn = false) {
  return db.ticket.create({ data: { assetId: asset, reporterId: tech1, title: "Assignment test", description: "Test equipment needs maintenance.", status, resolvedAt: status === "RESOLVED" ? new Date() : null, deletedAt: withdrawn ? new Date() : null } });
}
async function assign(ticketId: string, technicianId: string, actor: string | null = admin) {
  return handleAssignTechnician(await request(actor, `/api/tickets/${ticketId}/assignments`, "POST", { technicianId }), db, key, ticketId);
}

describe("assignment API with PostgreSQL", () => {
  it("creates M:N assignments and history; the newly assigned technician can read the ticket", async () => {
    const t = await ticket();
    expect((await handleGetTicket(await request(tech2, `/api/tickets/${t.id}`), db, key, t.id)).status).toBe(404);
    const first = await assign(t.id, tech2);
    expect(first.status).toBe(201);
    expect(await first.json()).toEqual({ id: expect.any(String), ticketId: t.id, technicianId: tech2, assignedById: admin, assignedAt: expect.any(String) });
    expect((await assign(t.id, tech1)).status).toBe(201);
    expect((await assign(t.id, tech2)).status).toBe(409);
    const events = await db.ticketEvent.findMany({ where: { ticketId: t.id } });
    expect(events).toHaveLength(2);
    expect(events).toEqual(expect.arrayContaining([tech1, tech2].map(technicianId => expect.objectContaining({ actorId: admin, eventType: "ASSIGNED", changes: { technicianId: { old: null, new: technicianId } } }))));
    const read = await handleGetTicket(await request(tech2, `/api/tickets/${t.id}`), db, key, t.id);
    expect(read.status).toBe(200);
    expect(await read.json()).toMatchObject({ assignedTechnicianIds: [tech1, tech2] });
    expect((await handleDeleteTicket(await request(admin, `/api/tickets/${t.id}`, "DELETE"), db, key, t.id)).status).toBe(409);
  });

  it("rejects unauthorized calls, invalid candidates, closed and withdrawn tickets", async () => {
    const t = await ticket();
    expect((await assign(t.id, tech2, null)).status).toBe(401);
    expect((await assign(t.id, tech2, tech1)).status).toBe(403);
    for (const candidate of [admin, inactive, missing]) expect((await assign(t.id, candidate)).status).toBe(409);
    expect((await assign(t.id, "invalid-id")).status).toBe(422);
    expect((await assign(missing, tech2)).status).toBe(404);
    const resolved = await ticket("RESOLVED");
    const withdrawn = await ticket("OPEN", true);
    expect((await assign(resolved.id, tech2)).status).toBe(409);
    expect((await assign(withdrawn.id, tech2)).status).toBe(404);
    expect(await db.assignment.count({ where: { ticketId: { in: [t.id, resolved.id, withdrawn.id] } } })).toBe(0);
    expect(await db.ticketEvent.count({ where: { ticketId: { in: [t.id, resolved.id, withdrawn.id] } } })).toBe(0);
  });

  it("serializes concurrent duplicate assignments into one write and one event", async () => {
    const t = await ticket("IN_PROGRESS");
    const responses = await Promise.all([assign(t.id, tech2), assign(t.id, tech2)]);
    expect(responses.map(r => r.status).sort()).toEqual([201, 409]);
    expect(await db.assignment.count({ where: { ticketId: t.id } })).toBe(1);
    expect(await db.ticketEvent.count({ where: { ticketId: t.id, eventType: "ASSIGNED" } })).toBe(1);
  });

  it("lists only active technicians with filtered workload, sorted before pagination", async () => {
    const list = async (actor: string | null, suffix = "") => handleListTechnicians(await request(actor, `/api/technicians${suffix}`), db, key);
    const baseline = await list(admin);
    expect(baseline.status).toBe(200);
    const existing = await baseline.json() as { items: { id: string; activeTicketCount: number }[]; total: number };
    // These are unique test users. Compute baseline directly, so the test is
    // independent of the order of the other tests and other fixture accounts.
    const prior = await db.assignment.count({ where: { technicianId: tech2, ticket: { status: { in: ["OPEN", "IN_PROGRESS"] }, deletedAt: null } } });
    const open = await ticket();
    const progress = await ticket("IN_PROGRESS");
    const resolved = await ticket("RESOLVED");
    const withdrawn = await ticket("OPEN", true);
    await db.assignment.createMany({ data: [open, progress, resolved, withdrawn].map(t => ({ ticketId: t.id, technicianId: tech2, assignedById: admin })) });
    expect((await list(null)).status).toBe(401);
    expect((await list(tech1)).status).toBe(403);
    expect((await list(admin, "?pageSize=101")).status).toBe(422);
    // Other test files may create temporary users in parallel. Check page
    // ordering and count relationships within one response, not global totals.
    const response = await list(admin, "?pageSize=100");
    expect(response.status).toBe(200);
    const data = await response.json() as { items: { id: string; displayName: string; activeTicketCount: number }[]; total: number; page: number; pageSize: number };
    expect(data.items).toContainEqual({ id: tech2, displayName: "Assignment test 2", activeTicketCount: prior + 2 });
    expect(data.items.some(u => u.id === inactive || u.id === admin)).toBe(false);
    expect(data.items).toEqual([...data.items].sort((a,b) => a.activeTicketCount - b.activeTicketCount || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)));
    expect(data.items.length).toBe(Math.min(data.total, 100));
    expect(data.page).toBe(1);
    expect(data.pageSize).toBe(100);
    expect(existing.total).toBeGreaterThanOrEqual(2);
    const far = await list(admin, "?page=9007199254740991&pageSize=100");
    expect(await far.json()).toMatchObject({ items: [], page: 9007199254740991, pageSize: 100 });
  });
});
