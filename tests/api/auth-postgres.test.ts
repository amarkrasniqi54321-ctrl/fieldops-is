import { PrismaClient } from "@prisma/client";
import argon2 from "argon2";
import { SignJWT } from "jose";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { assertLocalDatabase } from "../../prisma/seed";
import { handleLogin, handleMe, authErrorResponse } from "@/server/auth/handlers";
import { createLoginLimiter, loginClientKey } from "@/server/auth/rate-limit";
import { requireUser } from "@/server/auth/service";
import { getSigningKey, issueToken } from "@/server/auth/token";

assertLocalDatabase(process.env.DATABASE_URL, "fieldops_test");
assertLocalDatabase(process.env.DIRECT_URL, "fieldops_test");
const db = new PrismaClient();
const adminId = "71000000-0000-4000-8000-000000000001";
const techId = "71000000-0000-4000-8000-000000000002";
const email = "auth-test-admin@fieldops.test";
const password = "synthetic-fixture-only";
const key = getSigningKey(Buffer.alloc(32, 7).toString("base64url"));
let fixturesCreated = false;

beforeAll(async () => {
  const passwordHash = await argon2.hash(password, { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 });
  await db.user.createMany({ data: [
    { id: adminId, email, displayName: "Test Admin", role: "admin", passwordHash },
    { id: techId, email: "auth-test-tech@fieldops.test", displayName: "Test Technician", role: "technician", passwordHash },
  ] });
  fixturesCreated = true;
});
afterAll(async () => {
  try { if (fixturesCreated) await db.user.deleteMany({ where: { id: { in: [adminId, techId] } } }); }
  finally { await db.$disconnect(); }
});

function loginRequest(input: unknown, headers: HeadersInit = {}): Request {
  return new Request("http://localhost/api/auth/login", { method: "POST", headers, body: JSON.stringify(input) });
}
function meRequest(token?: string): Request {
  return new Request("http://localhost/api/auth/me", token ? { headers: { authorization: `Bearer ${token}` } } : {});
}

describe("auth with PostgreSQL", () => {
  it("logs in, returns the exact public DTO and accepts the issued token", async () => {
    const response = await handleLogin(loginRequest({ email: ` ${email.toUpperCase()} `, password }), db, key, createLoginLimiter());
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const result = await response.json();
    expect(result).toEqual({ accessToken: expect.any(String), tokenType: "Bearer", expiresIn: 1800, user: { id: adminId, displayName: "Test Admin", role: "admin" } });
    const profile = await handleMe(meRequest(result.accessToken), db, key);
    expect(profile.status).toBe(200);
    await expect(profile.json()).resolves.toEqual(result.user);
  });

  it("rejects malformed or oversized input and returns indistinguishable credential failures", async () => {
    const limit = createLoginLimiter();
    const badJson = new Request("http://localhost/api/auth/login", { method: "POST", body: "{" });
    expect((await handleLogin(badJson, db, key, limit)).status).toBe(400);
    expect((await handleLogin(loginRequest({ email, password, role: "admin" }), db, key, limit)).status).toBe(422);
    expect((await handleLogin(loginRequest({ email, password: "x".repeat(17_000) }), db, key, limit)).status).toBe(422);
    const wrong = await handleLogin(loginRequest({ email, password: "wrong" }), db, key, limit);
    const missing = await handleLogin(loginRequest({ email: "no-such-auth-user@fieldops.test", password: "wrong" }), db, key, limit);
    expect(wrong.status).toBe(401);
    expect(missing.status).toBe(401);
    expect(await wrong.json()).toEqual(await missing.json());
  });

  it("limits the sixth attempt and does not trust spoofed proxy headers by default", async () => {
    const limit = createLoginLimiter();
    for (let i = 0; i < 5; i++) {
      const response = await handleLogin(loginRequest({}, { "x-forwarded-for": `192.0.2.${i+1}` }), db, key, limit);
      expect(response.status).toBe(422);
    }
    const response = await handleLogin(loginRequest({}, { "x-forwarded-for": "192.0.2.99" }), db, key, limit);
    expect(response.status).toBe(429);
    expect(Number(response.headers.get("retry-after"))).toBeGreaterThan(0);
    expect(loginClientKey(new Headers({ "x-forwarded-for": "192.0.2.1, 198.51.100.2" }), 1)).toBe("198.51.100.2");
    const clocked = createLoginLimiter();
    for (let i = 0; i < 5; i++) expect(clocked.consume("client", 0)).toBeNull();
    expect(clocked.consume("client", 0)).toBe(60);
    expect(clocked.consume("client", 60_000)).toBeNull();
  });

  it("rejects missing, invalid, expired or wrongly scoped tokens", async () => {
    const now = Math.floor(Date.now() / 1000);
    const sign = (aud: string, exp: number, iat: number) => new SignJWT({}).setProtectedHeader({ alg: "HS256", typ: "JWT" })
      .setSubject(adminId).setIssuer("fieldops").setAudience(aud).setIssuedAt(iat).setExpirationTime(exp).sign(key);
    const otherKey = Buffer.alloc(32, 8);
    const tokens = [undefined, "a.b.c", await issueToken(adminId, otherKey), await sign("fieldops-api", now - 1, now - 1801), await sign("wrong-audience", now + 60, now)];
    for (const token of tokens) expect((await handleMe(meRequest(token), db, key)).status).toBe(401);
  });

  it("uses current database roles and rejects deactivated accounts immediately", async () => {
    const token = await issueToken(techId, key);
    const denied = await requireUser(meRequest(token), db, key, "admin").catch(authErrorResponse);
    expect(denied).toBeInstanceOf(Response);
    expect((denied as Response).status).toBe(403);
    try {
      await db.user.update({ where: { id: techId }, data: { role: "admin" } });
      await expect(requireUser(meRequest(token), db, key, "admin")).resolves.toMatchObject({ role: "admin" });
      await db.user.update({ where: { id: techId }, data: { active: false } });
      expect((await handleMe(meRequest(token), db, key)).status).toBe(401);
      expect((await handleLogin(loginRequest({ email: "auth-test-tech@fieldops.test", password }), db, key, createLoginLimiter())).status).toBe(401);
    } finally { await db.user.update({ where: { id: techId }, data: { role: "technician", active: true } }); }
  });
});
