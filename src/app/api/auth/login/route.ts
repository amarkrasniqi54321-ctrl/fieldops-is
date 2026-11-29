import { getPrismaClient } from "@/server/db/client";
import { authErrorResponse, handleLogin } from "@/server/auth/handlers";
import { loginLimiter } from "@/server/auth/rate-limit";
import { getSigningKey } from "@/server/auth/token";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response> {
  try {
    return await handleLogin(request, getPrismaClient(), getSigningKey(), loginLimiter,
      Number(process.env.AUTH_TRUST_PROXY_HOPS ?? "0"));
  } catch (error) { return authErrorResponse(error); }
}
