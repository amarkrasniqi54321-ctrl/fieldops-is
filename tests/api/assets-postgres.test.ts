import { PrismaClient } from "@prisma/client";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { assertLocalDatabase } from "../../prisma/seed";
import { issueToken } from "@/server/auth/token";
import { handleCreateAsset, handleDeleteAsset, handleGetAsset, handleListAssets, handleUpdateAsset } from "@/server/assets/handlers";

assertLocalDatabase(process.env.DATABASE_URL, "fieldops_test");
assertLocalDatabase(process.env.DIRECT_URL, "fieldops_test");
const db = new PrismaClient();
const key = Buffer.alloc(32, 9); // Synthetic test key only.
const adminId = randomUUID();
const techId = randomUUID();
const prefix = `TEST-${adminId.slice(0, 8).toUpperCase()}-`;
let adminToken: string;
let techToken: string;

beforeAll(async () => {
  // These fixtures exercise authorization, not password login (covered separately).
  await db.user.createMany({ data: [
    { id: adminId, email: `${adminId}@fieldops.test`, displayName: "Asset Test Admin", role: "admin", passwordHash: "unused-test-fixture" },
    { id: techId, email: `${techId}@fieldops.test`, displayName: "Asset Test Technician", role: "technician", passwordHash: "unused-test-fixture" },
  ] });
  adminToken = await issueToken(adminId, key);
  techToken = await issueToken(techId, key);
});
afterAll(async () => {
  try {
    await db.ticket.deleteMany({ where: { reporterId: techId } });
    await db.asset.deleteMany({ where: { inventoryCode: { startsWith: prefix } } });
    await db.user.deleteMany({ where: { id: { in: [adminId, techId] } } });
  } finally { await db.$disconnect(); }
});

function req(method: string, token?: string, body?: unknown, path = "/api/assets"): Request {
  const headers = new Headers();
  if (token) headers.set("authorization", `Bearer ${token}`);
  if (body !== undefined) headers.set("content-type", "application/json");
  return new Request(`http://localhost${path}`, { method, headers, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
}
function input(code: string) { return { inventoryCode: `${prefix}${code}`, name: "Test device", location: "Workshop" }; }

async function create(code: string) {
  const response = await handleCreateAsset(req("POST", adminToken, input(code)), db, key);
  expect(response.status).toBe(201);
  return await response.json() as { id: string; inventoryCode: string };
}

describe("asset CRUD with PostgreSQL", () => {
  it("creates, normalizes, lists, reads, updates and deletes an asset", async () => {
    const response = await handleCreateAsset(req("POST", adminToken, { ...input("crud"), inventoryCode: `${" ".repeat(30)}${prefix.toLowerCase()}crud${" ".repeat(30)}` }), db, key);
    expect(response.status).toBe(201);
    const asset = await response.json();
    expect(asset).toEqual({ id: expect.any(String), inventoryCode: `${prefix}CRUD`, name: "Test device", location: "Workshop", description: "", createdAt: expect.any(String), updatedAt: expect.any(String) });
    expect(response.headers.get("location")).toBe(`/api/assets/${asset.id}`);
    const details = await handleGetAsset(req("GET", techToken), db, key, asset.id);
    expect(details.status).toBe(200);
    await expect(details.json()).resolves.toEqual(asset);
    const list = await handleListAssets(req("GET", techToken, undefined, "/api/assets?page=1&pageSize=100"), db, key);
    expect(list.status).toBe(200);
    const page = await list.json();
    expect(page).toMatchObject({ page: 1, pageSize: 100, total: expect.any(Number), items: expect.any(Array) });
    const single = await handleListAssets(req("GET", techToken, undefined, "/api/assets?page=1&pageSize=1"), db, key);
    expect(single.status).toBe(200);
    expect(await single.json()).toMatchObject({ page: 1, pageSize: 1, items: [expect.objectContaining({ id: expect.any(String) })] });
    const empty = await handleListAssets(req("GET", techToken, undefined, "/api/assets?page=9007199254740991&pageSize=100"), db, key);
    expect(empty.status).toBe(200);
    expect(await empty.json()).toMatchObject({ items: [], page: 9007199254740991, pageSize: 100 });
    const update = await handleUpdateAsset(req("PATCH", adminToken, { name: "Updated device" }), db, key, asset.id);
    expect(update.status).toBe(200);
    expect(await update.json()).toMatchObject({ id: asset.id, name: "Updated device", location: "Workshop" });
    const deleted = await handleDeleteAsset(req("DELETE", adminToken), db, key, asset.id);
    expect(deleted.status).toBe(204);
    expect(await deleted.text()).toBe("");
    expect((await handleGetAsset(req("GET", techToken), db, key, asset.id)).status).toBe(404);
  });

  it("requires authentication and denies technician writes without modifying data", async () => {
    const asset = await create("AUTH");
    expect((await handleListAssets(req("GET"), db, key)).status).toBe(401);
    expect((await handleGetAsset(req("GET", "a.b.c"), db, key, asset.id)).status).toBe(401);
    expect((await handleCreateAsset(req("POST", techToken, input("DENIED")), db, key)).status).toBe(403);
    expect((await handleUpdateAsset(req("PATCH", techToken, { name: "Denied" }), db, key, asset.id)).status).toBe(403);
    expect((await handleDeleteAsset(req("DELETE", techToken), db, key, asset.id)).status).toBe(403);
    expect(await db.asset.findUnique({ where: { id: asset.id } })).toMatchObject({ name: "Test device" });
    expect(await db.asset.findUnique({ where: { inventoryCode: `${prefix}DENIED` } })).toBeNull();
  });

  it("rejects malformed JSON, unknown fields, invalid IDs and pagination", async () => {
    const asset = await create("VALIDATION");
    const invalidJson = new Request("http://localhost/api/assets", { method: "POST", headers: { authorization: `Bearer ${adminToken}` }, body: "{" });
    expect((await handleCreateAsset(invalidJson, db, key)).status).toBe(400);
    for (const body of [{ ...input("INVALID"), id: randomUUID() }, { ...input("INVALID"), inventoryCode: " " }, { ...input("INVALID"), name: "x".repeat(101) }, { ...input("INVALID"), description: "x".repeat(17000) }]) {
      expect((await handleCreateAsset(req("POST", adminToken, body), db, key)).status).toBe(422);
    }
    expect((await handleUpdateAsset(req("PATCH", adminToken, {}), db, key, asset.id)).status).toBe(422);
    expect((await handleGetAsset(req("GET", adminToken), db, key, "not-a-uuid")).status).toBe(422);
    for (const query of ["page=0", "pageSize=101", "page=1.5", "page=1&page=2"]) {
      expect((await handleListAssets(req("GET", adminToken, undefined, `/api/assets?${query}`), db, key)).status).toBe(422);
    }
    const absent = randomUUID();
    expect((await handleUpdateAsset(req("PATCH", adminToken, { name: "Missing" }), db, key, absent)).status).toBe(404);
    expect((await handleDeleteAsset(req("DELETE", adminToken), db, key, absent)).status).toBe(404);
  });

  it("rejects duplicate codes and deletion of assets referenced by even a withdrawn ticket", async () => {
    const asset = await create("LINKED");
    const other = await create("OTHER");
    const duplicate = await handleCreateAsset(req("POST", adminToken, { ...input("linked"), inventoryCode: ` ${prefix.toLowerCase()}linked ` }), db, key);
    expect(duplicate.status).toBe(409);
    expect(duplicate.headers.get("content-type")).toContain("application/problem+json");
    expect((await handleUpdateAsset(req("PATCH", adminToken, { inventoryCode: asset.inventoryCode }), db, key, other.id)).status).toBe(409);
    const ticket = await db.ticket.create({ data: { assetId: asset.id, reporterId: techId, title: "Asset test ticket", description: "Linked ticket fixture" } });
    expect((await handleDeleteAsset(req("DELETE", adminToken), db, key, asset.id)).status).toBe(409);
    await db.ticket.update({ where: { id: ticket.id }, data: { deletedAt: new Date() } });
    expect((await handleDeleteAsset(req("DELETE", adminToken), db, key, asset.id)).status).toBe(409);
    expect(await db.asset.findUnique({ where: { id: asset.id } })).not.toBeNull();
  });
});
