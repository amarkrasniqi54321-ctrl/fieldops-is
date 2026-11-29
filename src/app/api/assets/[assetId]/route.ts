import { getPrismaClient } from "@/server/db/client";
import { getSigningKey } from "@/server/auth/token";
import { assetErrorResponse, handleDeleteAsset, handleGetAsset, handleUpdateAsset } from "@/server/assets/handlers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ assetId: string }> };

export async function GET(request: Request, context: Context): Promise<Response> {
  try { return await handleGetAsset(request, getPrismaClient(), getSigningKey(), (await context.params).assetId); }
  catch (error) { return assetErrorResponse(error); }
}

export async function PATCH(request: Request, context: Context): Promise<Response> {
  try { return await handleUpdateAsset(request, getPrismaClient(), getSigningKey(), (await context.params).assetId); }
  catch (error) { return assetErrorResponse(error); }
}

export async function DELETE(request: Request, context: Context): Promise<Response> {
  try { return await handleDeleteAsset(request, getPrismaClient(), getSigningKey(), (await context.params).assetId); }
  catch (error) { return assetErrorResponse(error); }
}
