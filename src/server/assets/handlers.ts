import type { PrismaClient } from "@prisma/client";
import { requireUser } from "@/server/auth/service";
import { authErrorResponse } from "@/server/auth/handlers";
import { problemResponse } from "@/server/http/problem-details";
import { InputError, readJson, readPagination } from "@/server/http/request";
import { AssetError, assetCreateSchema, assetIdSchema, assetUpdateSchema, createAsset, deleteAsset, getAsset, listAssets, updateAsset } from "@/server/services/assets";

export function assetErrorResponse(error: unknown): Response {
  if (error instanceof AssetError) {
    const response = problemResponse({ type: "about:blank", status: error.status, title: error.status === 404 ? "Not Found" : "Conflict", detail: error.message });
    response.headers.set("cache-control", "no-store");
    return response;
  }
  return authErrorResponse(error);
}

function json(data: unknown, status = 200, location?: string): Response {
  const headers = new Headers({ "cache-control": "no-store" });
  if (location) headers.set("location", location);
  return Response.json(data, { status, headers });
}

function parseId(value: string) {
  const parsed = assetIdSchema.safeParse(value);
  if (!parsed.success) throw new InputError(422);
  return parsed.data;
}

export async function handleListAssets(request: Request, db: PrismaClient, key: Uint8Array): Promise<Response> {
  try {
    await requireUser(request, db, key);
    const { page, pageSize } = readPagination(request);
    return json(await listAssets(db, page, pageSize));
  } catch (error) { return assetErrorResponse(error); }
}

export async function handleGetAsset(request: Request, db: PrismaClient, key: Uint8Array, id: string): Promise<Response> {
  try {
    await requireUser(request, db, key);
    return json(await getAsset(db, parseId(id)));
  } catch (error) { return assetErrorResponse(error); }
}

export async function handleCreateAsset(request: Request, db: PrismaClient, key: Uint8Array): Promise<Response> {
  try {
    await requireUser(request, db, key, "admin");
    const parsed = assetCreateSchema.safeParse(await readJson(request));
    if (!parsed.success) throw new InputError(422);
    const asset = await createAsset(db, parsed.data);
    return json(asset, 201, `/api/assets/${asset.id}`);
  } catch (error) { return assetErrorResponse(error); }
}

export async function handleUpdateAsset(request: Request, db: PrismaClient, key: Uint8Array, id: string): Promise<Response> {
  try {
    await requireUser(request, db, key, "admin");
    const assetId = parseId(id);
    const parsed = assetUpdateSchema.safeParse(await readJson(request));
    if (!parsed.success) throw new InputError(422);
    return json(await updateAsset(db, assetId, parsed.data));
  } catch (error) { return assetErrorResponse(error); }
}

export async function handleDeleteAsset(request: Request, db: PrismaClient, key: Uint8Array, id: string): Promise<Response> {
  try {
    await requireUser(request, db, key, "admin");
    await deleteAsset(db, parseId(id));
    return new Response(null, { status: 204, headers: { "cache-control": "no-store" } });
  } catch (error) { return assetErrorResponse(error); }
}
