import { PrismaClient } from "@prisma/client";
import argon2 from "argon2";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { assertLocalDatabase } from "../../prisma/seed";
import { handleLogin, handleMe } from "@/server/auth/handlers";
import { createLoginLimiter } from "@/server/auth/rate-limit";
import { handleCreateAsset, handleDeleteAsset, handleGetAsset } from "@/server/assets/handlers";
import { handleAssignTechnician, handleListTechnicians } from "@/server/assignments/handlers";
import { handleCreateTicket, handleDeleteTicket, handleGetTicket, handleListTickets, handleUpdateTicket } from "@/server/tickets/handlers";
import { handleChangeTicketStatus, handleListTicketEvents } from "@/server/tickets/lifecycle-handlers";

// Both URLs must point to the isolated local test database, including in CI.
assertLocalDatabase(process.env.DATABASE_URL, "fieldops_test");
assertLocalDatabase(process.env.DIRECT_URL, "fieldops_test");
const db = new PrismaClient();
const key = Buffer.alloc(32, 12); // Synthetic test key only.
const admin = "76000000-0000-4000-8000-000000000001";
const reporter = "76000000-0000-4000-8000-000000000002";
const technician = "76000000-0000-4000-8000-000000000003";
const users = [admin, reporter, technician];
const prefix = "TEST-P8-760-";
const password = "synthetic-flow-fixture-only";
const email = (id: string) => `flow-${id}@fieldops.test`;
let created = false;
let constraintInstalled = false;

beforeAll(async () => {
  const passwordHash = await argon2.hash(password, {
    type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1,
  });
  await db.user.createMany({ data: users.map((id) => ({
    id, email: email(id), displayName: `Flow ${id.slice(-1)}`,
    role: id === admin ? "admin" as const : "technician" as const, passwordHash,
  })) });
  created = true;
});
// Test-only, short DDL transactions; no application migration is changed.
async function installFailureConstraint() {
  await db.$transaction(async (tx) => {
    await tx.$executeRaw`SET LOCAL lock_timeout = '5s'`;
    await tx.$executeRaw`ALTER TABLE "TicketEvent" ADD CONSTRAINT "phase8_fixture_event_failure" CHECK ("actorId" NOT IN ('76000000-0000-4000-8000-000000000001'::uuid, '76000000-0000-4000-8000-000000000002'::uuid, '76000000-0000-4000-8000-000000000003'::uuid)) NOT VALID`;
  });
  constraintInstalled = true;
}
async function removeFailureConstraint() {
  if (!constraintInstalled) return;
  await db.$transaction(async (tx) => {
    await tx.$executeRaw`SET LOCAL lock_timeout = '5s'`;
    await tx.$executeRaw`ALTER TABLE "TicketEvent" DROP CONSTRAINT "phase8_fixture_event_failure"`;
  });
  constraintInstalled = false;
}

afterAll(async () => {
  try {
    await removeFailureConstraint();
    if (created) await db.$transaction(async (tx) => {
      const assets = { inventoryCode: { startsWith: prefix } };
      const tickets = { asset: assets, reporterId: { in: users } };
      await tx.ticketEvent.deleteMany({ where: { ticket: tickets } });
      await tx.assignment.deleteMany({ where: { ticket: tickets } });
      await tx.ticket.deleteMany({ where: tickets });
      await tx.asset.deleteMany({ where: assets });
      await tx.user.deleteMany({ where: { id: { in: users } } });
    });
  } finally { await db.$disconnect(); }
}, 30_000);

function request(path: string, method = "GET", token?: string, body?: unknown): Request {
  const headers = new Headers();
  if (token) headers.set("authorization", `Bearer ${token}`);
  if (body !== undefined) headers.set("content-type", "application/json");
  return new Request(`http://localhost${path}`, {
    method, headers, ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

async function loginAs(id: string): Promise<string> {
  const response = await handleLogin(request("/api/auth/login", "POST", undefined, {
    email: email(id), password,
  }), db, key, createLoginLimiter());
  expect(response.status).toBe(200);
  const result = await response.json() as { accessToken: string; user: { id: string; role: string; displayName: string }; tokenType: string; expiresIn: number };
  expect(result).toEqual({ accessToken: expect.any(String), tokenType: "Bearer", expiresIn: 1800,
    user: { id, displayName: `Flow ${id.slice(-1)}`, role: id === admin ? "admin" : "technician" } });
  return result.accessToken;
}

async function createAsset(token: string, code: string): Promise<string> {
  const response = await handleCreateAsset(request("/api/assets", "POST", token, {
    inventoryCode: `${prefix}${code}`, name: "Flow motor", location: "Test workshop",
  }), db, key);
  expect(response.status).toBe(201);
  const id = (await response.json() as { id: string }).id;
  expect(response.headers.get("location")).toBe(`/api/assets/${id}`);
  return id;
}

const ticketInput = (assetId: string) => ({ assetId, title: "Flow motor fault", description: "The motor requires a maintenance check." });
async function createTicket(token: string, assetId: string): Promise<string> {
  const response = await handleCreateTicket(request("/api/tickets", "POST", token, ticketInput(assetId)), db, key);
  expect(response.status).toBe(201);
  const id = (await response.json() as { id: string }).id;
  expect(response.headers.get("location")).toBe(`/api/tickets/${id}`);
  return id;
}
const assign = (ticketId: string, token: string) => handleAssignTechnician(
  request(`/api/tickets/${ticketId}/assignments`, "POST", token, { technicianId: technician }), db, key, ticketId,
);
const change = (ticketId: string, token: string, status: "IN_PROGRESS" | "RESOLVED") => handleChangeTicketStatus(
  request(`/api/tickets/${ticketId}/status-changes`, "POST", token, { status }), db, key, ticketId,
);
const edit = (ticketId: string, token: string) => handleUpdateTicket(
  request(`/api/tickets/${ticketId}`, "PATCH", token, { title: "Updated flow fault" }), db, key, ticketId,
);
const withdraw = (ticketId: string, token: string) => handleDeleteTicket(
  request(`/api/tickets/${ticketId}`, "DELETE", token), db, key, ticketId,
);

async function expectSanitizedFailure(response: Response) {
  expect(response.status).toBe(500);
  expect(response.headers.get("content-type")).toContain("application/problem+json");
  expect(await response.json()).toEqual({ type: "about:blank", status: 500,
    title: "Internal Server Error", detail: "The request could not be completed." });
}

describe("backend acceptance flows with PostgreSQL", () => {
  it("connects real login, Asset, Ticket, assignment, resolution and history handlers", async () => {
    const adminToken = await loginAs(admin);
    const reporterToken = await loginAs(reporter);
    const techToken = await loginAs(technician);
    const me = await handleMe(request("/api/auth/me", "GET", techToken), db, key);
    expect(me.status).toBe(200);
    expect(await me.json()).toEqual({ id: technician, displayName: "Flow 3", role: "technician" });
    const assetId = await createAsset(adminToken, "FLOW");
    expect((await handleGetAsset(request(`/api/assets/${assetId}`, "GET", reporterToken), db, key, assetId)).status).toBe(200);
    const ticketId = await createTicket(reporterToken, assetId);
    const path = `/api/tickets/${ticketId}`;
    expect((await handleGetTicket(request(path, "GET", techToken), db, key, ticketId)).status).toBe(404);
    expect((await edit(ticketId, reporterToken)).status).toBe(200);
    expect((await assign(ticketId, adminToken)).status).toBe(201);
    const visible = await handleListTickets(request(`/api/tickets?assetId=${assetId}&status=OPEN`, "GET", techToken), db, key);
    expect(visible.status).toBe(200);
    expect(await visible.json()).toMatchObject({ total: 1, items: [{ id: ticketId, reporterId: reporter, assignedTechnicianIds: [technician] }] });
    expect((await change(ticketId, techToken, "IN_PROGRESS")).status).toBe(200);
    const resolved = await change(ticketId, techToken, "RESOLVED");
    expect(resolved.status).toBe(200);
    const final = await resolved.json();
    expect(final).toMatchObject({ id: ticketId, status: "RESOLVED", resolvedAt: expect.any(String) });
    const detail = await handleGetTicket(request(path, "GET", reporterToken), db, key, ticketId);
    expect(detail.status).toBe(200);
    expect(await detail.json()).toEqual(final);
    const events = await handleListTicketEvents(request(`${path}/events`, "GET", adminToken), db, key, ticketId);
    expect(events.status).toBe(200);
    const history = await events.json() as { total: number; items: { eventType: string; actorId: string; changes: unknown }[] };
    expect(history.total).toBe(5);
    expect(history.items).toHaveLength(5);
    expect(history.items).toEqual(expect.arrayContaining([
      expect.objectContaining({ eventType: "CREATED", actorId: reporter }),
      expect.objectContaining({ eventType: "UPDATED", actorId: reporter, changes: { title: { old: "Flow motor fault", new: "Updated flow fault" } } }),
      expect.objectContaining({ eventType: "ASSIGNED", actorId: admin, changes: { technicianId: { old: null, new: technician } } }),
      expect.objectContaining({ eventType: "STATUS_CHANGED", actorId: technician, changes: { status: { old: "OPEN", new: "IN_PROGRESS" } } }),
      expect.objectContaining({ eventType: "STATUS_CHANGED", actorId: technician, changes: { status: { old: "IN_PROGRESS", new: "RESOLVED" } } }),
    ]));
    const candidates = await handleListTechnicians(request("/api/technicians?pageSize=100", "GET", adminToken), db, key);
    expect(candidates.status).toBe(200);
    expect(await candidates.json()).toMatchObject({ items: expect.arrayContaining([expect.objectContaining({ id: technician, activeTicketCount: 0 })]) });
    expect((await handleDeleteAsset(request(`/api/assets/${assetId}`, "DELETE", adminToken), db, key, assetId)).status).toBe(409);
  });

  it("rolls back all five mutation types when PostgreSQL rejects the event insert", async () => {
    const adminToken = await loginAs(admin);
    const reporterToken = await loginAs(reporter);
    const techToken = await loginAs(technician);
    const assetId = await createAsset(adminToken, "ROLLBACK");
    const unassigned = await createTicket(reporterToken, assetId);
    const inProgress = await createTicket(reporterToken, assetId);
    expect((await assign(inProgress, adminToken)).status).toBe(201);
    expect((await change(inProgress, techToken, "IN_PROGRESS")).status).toBe(200);
    const snapshot = async () => ({
      tickets: await db.ticket.findMany({ where: { assetId }, orderBy: { id: "asc" } }),
      assignments: await db.assignment.findMany({ where: { ticket: { assetId } }, orderBy: { id: "asc" } }),
      events: await db.ticketEvent.findMany({ where: { ticket: { assetId } }, orderBy: { id: "asc" } }),
    });
    const before = await snapshot();
    // PostgreSQL enforces this NOT VALID CHECK for new rows, but existing
    // history and other test files' actors are unaffected. No mock is used.
    await installFailureConstraint();
    try {
      // Prove the fault injection actually targets the event insert itself.
      await expect(db.$executeRaw`INSERT INTO "TicketEvent" ("id", "ticketId", "actorId", "eventType", "changes") VALUES ('76000000-0000-4000-8000-000000000099'::uuid, ${unassigned}::uuid, ${reporter}::uuid, 'CREATED', '{}'::jsonb)`).rejects.toMatchObject({ code: "P2010", meta: { code: "23514" } });
      await expectSanitizedFailure(await handleCreateTicket(request("/api/tickets", "POST", reporterToken, ticketInput(assetId)), db, key));
      expect(await snapshot()).toEqual(before);
      await expectSanitizedFailure(await edit(unassigned, reporterToken));
      expect(await snapshot()).toEqual(before);
      await expectSanitizedFailure(await assign(unassigned, adminToken));
      expect(await snapshot()).toEqual(before);
      await expectSanitizedFailure(await change(inProgress, techToken, "RESOLVED"));
      expect(await snapshot()).toEqual(before);
      await expectSanitizedFailure(await withdraw(unassigned, adminToken));
      expect(await snapshot()).toEqual(before);
    } finally { await removeFailureConstraint(); }
    // Same requests now succeed: no persistent change to the test schema.
    expect((await change(inProgress, techToken, "RESOLVED")).status).toBe(200);
    expect((await withdraw(unassigned, adminToken)).status).toBe(204);
    expect(await db.ticketEvent.count({ where: { ticket: { assetId } } })).toBe(before.events.length + 2);
  }, 30_000);
});
