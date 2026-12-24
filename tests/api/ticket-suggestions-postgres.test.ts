import { PrismaClient } from "@prisma/client";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { assertLocalDatabase } from "../../prisma/seed";
import { issueToken } from "@/server/auth/token";
import { getPrismaClient } from "@/server/db/client";
import { POST } from "@/app/api/ai/ticket-suggestions/route";

assertLocalDatabase(process.env.DATABASE_URL, "fieldops_test");
assertLocalDatabase(process.env.DIRECT_URL, "fieldops_test");
const db = new PrismaClient();
const key = Buffer.alloc(32, 54); // Synthetic test key only.
const [admin, inactive, tech, limited, independent, failures, unconfigured, changedRole, timeoutTech, invalid] = [
  "77000000-0000-4000-8000-000000000001",
  "77000000-0000-4000-8000-000000000002",
  "77000000-0000-4000-8000-000000000003",
  "77000000-0000-4000-8000-000000000004",
  "77000000-0000-4000-8000-000000000005",
  "77000000-0000-4000-8000-000000000006",
  "77000000-0000-4000-8000-000000000007",
  "77000000-0000-4000-8000-000000000008",
  "77000000-0000-4000-8000-000000000009",
  "77000000-0000-4000-8000-000000000010",
] as const;
const ids = [admin, inactive, tech, limited, independent, failures, unconfigured, changedRole, timeoutTech, invalid];
const description = "Motor ob zagonu glasno ropota in se po nekaj minutah ustavi.";
const suggestion = { title: "Motor se med delom ustavi", priority: "HIGH", category: "MECHANICAL" };
const model = "fixture-model";
const fixtureKey = "fixture-provider-key";
const url = "http://localhost/api/ai/ticket-suggestions";
const provider = vi.fn<typeof fetch>();
let created = false;

function reply(content = JSON.stringify(suggestion), finish_reason = "stop") {
  return Response.json({ choices: [{ finish_reason, message: { content } }], usage: { prompt_tokens: 80, completion_tokens: 24 } });
}
async function request(actor?: string, body: unknown = { description }, raw?: string, signingKey = key) {
  const headers = new Headers({ "content-type": "application/json" });
  if (actor) headers.set("authorization", `Bearer ${await issueToken(actor, signingKey)}`);
  return new Request(url, { method: "POST", headers, body: raw ?? JSON.stringify(body) });
}
async function expectProblem(response: Response, status: number) {
  expect(response.status).toBe(status);
  expect(response.headers.get("content-type")).toContain("application/problem+json");
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(await response.json()).toEqual({ type: "about:blank", status, title: expect.any(String), detail: expect.any(String) });
}

beforeAll(async () => {
  await db.user.createMany({ data: ids.map((id, i) => ({
    id, email: `suggestion-fixture-${i}@fieldops.test`, displayName: `Suggestion test ${i}`,
    role: id === admin ? "admin" as const : "technician" as const,
    active: id !== inactive, passwordHash: "not-a-login-fixture",
  })) });
  created = true;
});
beforeEach(() => {
  vi.stubEnv("JWT_SIGNING_KEY", key.toString("base64url"));
  vi.stubEnv("GROQ_API_KEY", fixtureKey);
  vi.stubEnv("GROQ_MODEL", model);
  vi.stubEnv("GROQ_BASE_URL", "https://llm.example.invalid/v1");
  provider.mockReset();
  provider.mockImplementation(async () => reply());
  vi.stubGlobal("fetch", provider);
  vi.spyOn(console, "info").mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
afterAll(async () => {
  try {
    if (created) {
      const where = { reporterId: { in: ids } };
      await db.$transaction(async tx => {
        await tx.ticketEvent.deleteMany({ where: { ticket: where } });
        await tx.assignment.deleteMany({ where: { ticket: where } });
        await tx.ticket.deleteMany({ where });
        await tx.user.deleteMany({ where: { id: { in: ids } } });
      });
    }
  } finally {
    await db.$disconnect();
    await getPrismaClient().$disconnect();
  }
});

describe("ticket suggestions Route Handler with PostgreSQL and a fake provider", () => {
  it("returns only the validated suggestion, logs metadata and creates no Ticket", async () => {
    const response = await POST(await request(tech));
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual(suggestion);
    expect(provider).toHaveBeenCalledTimes(1);
    const [endpoint, init] = provider.mock.calls[0]!;
    expect(endpoint).toBe("https://llm.example.invalid/v1/chat/completions");
    expect(init?.headers).toMatchObject({ Authorization: `Bearer ${fixtureKey}` });
    const sent = JSON.parse(String(init?.body));
    expect(sent.model).toBe(model);
    expect(sent.messages[1]).toEqual({ role: "user", content: description });
    expect(sent.tools).toBeUndefined();
    expect(console.info).toHaveBeenCalledTimes(1);
    expect(console.info).toHaveBeenCalledWith({ userId: tech, outcome: "success", model, promptTokens: 80, completionTokens: 24 });
    expect(await db.ticket.count({ where: { reporterId: tech } })).toBe(0);
    expect(await db.ticketEvent.count({ where: { actorId: tech } })).toBe(0);
  });

  it("rejects missing, invalid and inactive JWTs without calling the provider", async () => {
    const missing = await POST(await request());
    expect(missing.headers.get("www-authenticate")).toContain("Bearer");
    await expectProblem(missing, 401);
    await expectProblem(await POST(await request(tech, { description }, undefined, Buffer.alloc(32, 55))), 401);
    await expectProblem(await POST(await request(inactive)), 401);
    expect(provider).not.toHaveBeenCalled();
    expect(console.info).not.toHaveBeenCalled();
  });

  it("rejects admin and uses the current database role even for an already issued JWT", async () => {
    const issuedBeforeChange = await request(changedRole);
    await db.user.update({ where: { id: changedRole }, data: { role: "admin" } });
    await expectProblem(await POST(await request(admin)), 403);
    await expectProblem(await POST(issuedBeforeChange), 403);
    expect(provider).not.toHaveBeenCalled();
  });

  it("rejects malformed JSON and invalid, excess or additional input before spending quota", async () => {
    await expectProblem(await POST(await request(invalid, undefined, "{")), 400);
    for (const body of [null, {}, { description: 123 }, { description: "short" }, { description: "          " },
      { description: "x".repeat(2001) }, { description: "x".repeat(2000) + " " }, { description, role: "admin" }, { description: "x".repeat(17_000) }]) {
      await expectProblem(await POST(await request(invalid, body)), 422);
    }
    expect(provider).not.toHaveBeenCalled();
    expect((await POST(await request(invalid))).status).toBe(200);
    expect(provider).toHaveBeenCalledTimes(1);
  });

  it("allows five concurrent requests per user and denies the sixth before calling the provider", async () => {
    const requests = await Promise.all(Array.from({ length: 6 }, () => request(limited)));
    const responses = await Promise.all(requests.map(POST));
    expect(responses.map(response => response.status).sort()).toEqual([200, 200, 200, 200, 200, 429]);
    const denied = responses.find(response => response.status === 429)!;
    expect(denied.headers.get("retry-after")).toBe("60");
    await expectProblem(denied, 429);
    expect(provider).toHaveBeenCalledTimes(5);
    expect((await POST(await request(independent))).status).toBe(200);
    expect(provider).toHaveBeenCalledTimes(6);
  });

  it("maps provider rejection, invalid JSON, truncated and invalid-schema output to 503 without leaking contents", async () => {
    provider.mockResolvedValueOnce(new Response("private provider data", { status: 429 }))
      .mockResolvedValueOnce(reply("private invalid JSON"))
      .mockResolvedValueOnce(reply(JSON.stringify(suggestion), "length"))
      .mockResolvedValueOnce(reply(JSON.stringify({ ...suggestion, priority: "URGENT" })))
      .mockRejectedValueOnce(new Error("private provider exception"));
    for (let i = 0; i < 5; i++) await expectProblem(await POST(await request(failures)), 503);
    expect(provider).toHaveBeenCalledTimes(5);
    await expectProblem(await POST(await request(failures)), 429);
    expect(provider).toHaveBeenCalledTimes(5);
    expect(console.info).toHaveBeenCalledWith({ userId: failures, outcome: "unavailable", model, promptTokens: 80, completionTokens: 24 });
    expect(JSON.stringify(vi.mocked(console.info).mock.calls)).not.toMatch(/private|fixture-provider-key|Motor/);
    expect(await db.ticket.count({ where: { reporterId: failures } })).toBe(0);
  });

  it("returns 503 without a provider call when server configuration is missing", async () => {
    vi.stubEnv("GROQ_API_KEY", "");
    await expectProblem(await POST(await request(unconfigured)), 503);
    expect(provider).not.toHaveBeenCalled();
  });

  it("returns a safe 503 at the adapter timeout", async () => {
    const req = await request(timeoutTech);
    const started = Promise.withResolvers<void>();
    provider.mockImplementationOnce((_url, init) => new Promise((_resolve, reject) => {
      init?.signal?.addEventListener("abort", () => reject(new Error("private timeout")), { once: true });
      started.resolve();
    }));
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const pending = POST(req);
    await started.promise;
    await vi.advanceTimersByTimeAsync(15_000);
    await expectProblem(await pending, 503);
    expect(provider).toHaveBeenCalledTimes(1);
  });
});
