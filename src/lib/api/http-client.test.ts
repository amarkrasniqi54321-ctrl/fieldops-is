import { describe, expect, it, vi } from "vitest";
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
});
