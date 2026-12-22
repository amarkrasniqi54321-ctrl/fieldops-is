import { afterEach, describe, expect, it, vi } from "vitest";
import { FieldOpsApiError, HttpFieldOpsClient } from "./http-client";
import type { LoginResult, PageResult, Asset } from "./types";

const session: LoginResult = {
  accessToken: "signed-token",
  tokenType: "Bearer",
  expiresIn: 1800,
  user: { id: "f159a116-9697-4441-b5f5-587dbf783aa6", displayName: "Ana Kovač", role: "admin" },
};

const emptyAssets: PageResult<Asset> = { items: [], total: 0, page: 1, pageSize: 20 };

describe("HttpFieldOpsClient", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("privzetega brskalniškega fetch ne kliče kot metodo API odjemalca", async () => {
    const browserFetch = vi.fn(function (this: unknown) {
      if (this instanceof HttpFieldOpsClient) throw new TypeError("Illegal invocation");
      return Promise.resolve(new Response(JSON.stringify(emptyAssets), { status: 200 }));
    });
    vi.stubGlobal("fetch", browserFetch);
    const client = new HttpFieldOpsClient();

    await expect(client.listAssets()).resolves.toEqual(emptyAssets);
  });

  it("shrani prijavni žeton samo v pomnilnik in ga pošlje pri zaščitenem klicu", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(JSON.stringify(session), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(emptyAssets), { status: 200 }));
    const client = new HttpFieldOpsClient("https://fieldops.example", fetchMock);

    await client.login({ email: "admin@example.com", password: "secret" });
    await client.listAssets();

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      "https://fieldops.example/api/auth/login",
      expect.objectContaining({ method: "POST" }),
    );
    const secondRequest = fetchMock.mock.calls[1];
    expect(secondRequest?.[0]).toBe("https://fieldops.example/api/assets?page=1&pageSize=20");
    expect(new Headers(secondRequest?.[1]?.headers).get("Authorization")).toBe("Bearer signed-token");
  });

  it("odjava odstrani žeton iz naslednjih zahtev", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(JSON.stringify(session), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(emptyAssets), { status: 200 }));
    const client = new HttpFieldOpsClient("", fetchMock);

    await client.login({ email: "admin@example.com", password: "secret" });
    client.logout();
    await client.listAssets();

    expect(new Headers(fetchMock.mock.calls[1]?.[1]?.headers).has("Authorization")).toBe(false);
  });

  it("ohrani varno sporočilo Problem Details", async () => {
    const problem = {
      type: "about:blank",
      title: "Nepooblaščeno",
      status: 401,
      detail: "Napačen e-poštni naslov ali geslo.",
    };
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify(problem), {
        status: 401,
        headers: { "Content-Type": "application/problem+json" },
      }),
    );
    const client = new HttpFieldOpsClient("", fetchMock);

    const request = client.login({ email: "admin@example.com", password: "wrong" });
    await expect(request).rejects.toBeInstanceOf(FieldOpsApiError);
    await expect(request).rejects.toMatchObject({ status: 401, message: problem.detail });
  });

  it("pošlje Asset mutacije po pogodbenih poteh in sprejme odgovor 204", async () => {
    const asset: Asset = {
      id: "fc6e502f-3a89-414d-9831-667938c897c9",
      inventoryCode: "LAB-NEW-001",
      name: "Nova naprava",
      location: "Laboratorij",
      description: "",
      createdAt: "2026-11-28T20:00:00.000Z",
      updatedAt: "2026-11-28T20:00:00.000Z",
    };
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(JSON.stringify(asset), { status: 201 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    const client = new HttpFieldOpsClient("", fetchMock);

    await client.createAsset({ inventoryCode: asset.inventoryCode, name: asset.name, location: asset.location });
    await client.deleteAsset(asset.id);

    expect(fetchMock.mock.calls[0]?.[1]?.method).toBe("POST");
    expect(fetchMock.mock.calls[1]?.[0]).toBe(`/api/assets/${asset.id}`);
    expect(fetchMock.mock.calls[1]?.[1]?.method).toBe("DELETE");
  });

  it("pošlje Ticket create in delete brez reporterId ali statusa v vhodu", async () => {
    const ticket = {
      id: "e6294585-e139-4578-9a0c-a29506cb2731",
      assetId: "fc6e502f-3a89-414d-9831-667938c897c9",
      reporterId: "421b50a5-3e84-42f0-889a-2e098ca22a31",
      title: "Testna prijava",
      description: "Dovolj dolg opis testne prijave.",
      priority: "MEDIUM" as const,
      category: "OTHER" as const,
      status: "OPEN" as const,
      assignedTechnicianIds: [],
      createdAt: "2026-11-29T08:00:00.000Z",
      updatedAt: "2026-11-29T08:00:00.000Z",
      resolvedAt: null,
    };
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(JSON.stringify(ticket), { status: 201 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    const client = new HttpFieldOpsClient("", fetchMock);

    await client.createTicket({ assetId: ticket.assetId, title: ticket.title, description: ticket.description });
    await client.deleteTicket(ticket.id);

    const createBody = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body)) as Record<string, unknown>;
    expect(createBody).not.toHaveProperty("reporterId");
    expect(createBody).not.toHaveProperty("status");
    expect(fetchMock.mock.calls[1]?.[0]).toBe(`/api/tickets/${ticket.id}`);
  });

  it("pošlje opis na LLM pot z JWT in sprejme samo veljaven predlog", async () => {
    const suggestion = { title: "Motor se pregreva", priority: "HIGH", category: "MECHANICAL" };
    const fetchMock = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(JSON.stringify(session), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(suggestion), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ ...suggestion, priority: "URGENT" }), { status: 200 }));
    const client = new HttpFieldOpsClient("", fetchMock);
    await client.login({ email: "tech@example.com", password: "test" });

    await expect(client.suggestTicket("Motor se med delom močno pregreva.")).resolves.toEqual(suggestion);
    const request = fetchMock.mock.calls[1];
    expect(request?.[0]).toBe("/api/ai/ticket-suggestions");
    expect(request?.[1]?.method).toBe("POST");
    expect(new Headers(request?.[1]?.headers).get("Authorization")).toBe("Bearer signed-token");
    expect(JSON.parse(String(request?.[1]?.body))).toEqual({ description: "Motor se med delom močno pregreva." });
    await expect(client.suggestTicket("Motor se med delom močno pregreva.")).rejects.toThrow("Predlog ni veljaven");
  });

  it("prebere tehnike in pošlje dodelitev po OpenAPI pogodbi", async () => {
    const technician = {
      id: "421b50a5-3e84-42f0-889a-2e098ca22a31",
      displayName: "Tim Novak",
      activeTicketCount: 1,
    };
    const assignment = {
      id: "6752637f-e035-41b6-af24-1d784dfc1a4f",
      ticketId: "e6294585-e139-4578-9a0c-a29506cb2731",
      technicianId: technician.id,
      assignedById: session.user.id,
      assignedAt: "2026-11-29T10:00:00.000Z",
    };
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(JSON.stringify({ items: [technician], total: 1, page: 1, pageSize: 20 }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(assignment), { status: 201 }));
    const client = new HttpFieldOpsClient("", fetchMock);

    await client.listTechnicians();
    await client.assignTechnician(assignment.ticketId, { technicianId: technician.id });

    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/technicians?page=1&pageSize=20");
    expect(fetchMock.mock.calls[1]?.[0]).toBe(`/api/tickets/${assignment.ticketId}/assignments`);
    expect(JSON.parse(String(fetchMock.mock.calls[1]?.[1]?.body))).toEqual({ technicianId: technician.id });
  });

  it("pošlje statusni prehod po pogodbeni pod-poti", async () => {
    const ticket = {
      id: "e6294585-e139-4578-9a0c-a29506cb2731",
      assetId: "fc6e502f-3a89-414d-9831-667938c897c9",
      reporterId: "421b50a5-3e84-42f0-889a-2e098ca22a31",
      title: "Testna prijava",
      description: "Dovolj dolg opis testne prijave.",
      priority: "MEDIUM" as const,
      category: "OTHER" as const,
      status: "IN_PROGRESS" as const,
      assignedTechnicianIds: ["421b50a5-3e84-42f0-889a-2e098ca22a31"],
      createdAt: "2026-11-29T08:00:00.000Z",
      updatedAt: "2026-11-29T11:00:00.000Z",
      resolvedAt: null,
    };
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify(ticket), { status: 200 }),
    );
    const client = new HttpFieldOpsClient("", fetchMock);

    await client.changeTicketStatus(ticket.id, { status: "IN_PROGRESS" });

    expect(fetchMock.mock.calls[0]?.[0]).toBe(`/api/tickets/${ticket.id}/status-changes`);
    expect(fetchMock.mock.calls[0]?.[1]?.method).toBe("POST");
    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toEqual({ status: "IN_PROGRESS" });
  });

  it("sends recommendation and confirmation through separate agent routes", async () => {
    const ticketId = "b74a52e8-d732-4638-92f0-dd89d5584d12";
    const technician = { id: "421b50a5-3e84-42f0-889a-2e098ca22a31", displayName: "Tim", activeTicketCount: 0 };
    const fetchMock = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(JSON.stringify({ ticketId, technician, reason: "Low workload" })))
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: "a", ticketId, technicianId: technician.id }), { status: 201 }));
    const client = new HttpFieldOpsClient("", fetchMock);
    await client.recommendAssignment(ticketId);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/agent/assignment-recommendations");
    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toEqual({ ticketId });
    await client.confirmAssignment(ticketId, technician.id);
    expect(fetchMock.mock.calls[1]?.[0]).toBe("/api/agent/assignment-confirmations");
    expect(JSON.parse(String(fetchMock.mock.calls[1]?.[1]?.body))).toEqual({ ticketId, technicianId: technician.id, confirmed: true });
  });
});
