import { getPrismaClient } from "@/server/db/client";
import { authErrorResponse, handleMe } from "@/server/auth/handlers";
import { getSigningKey } from "@/server/auth/token";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  try {
    return await handleMe(request, getPrismaClient(), getSigningKey());
  } catch (error) { return authErrorResponse(error); }
}
