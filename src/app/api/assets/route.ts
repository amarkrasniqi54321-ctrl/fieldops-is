import { getPrismaClient } from "@/server/db/client";
import { getSigningKey } from "@/server/auth/token";
import { assetErrorResponse, handleCreateAsset, handleListAssets } from "@/server/assets/handlers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  try { return await handleListAssets(request, getPrismaClient(), getSigningKey()); }
  catch (error) { return assetErrorResponse(error); }
}

export async function POST(request: Request): Promise<Response> {
  try { return await handleCreateAsset(request, getPrismaClient(), getSigningKey()); }
  catch (error) { return assetErrorResponse(error); }
}
