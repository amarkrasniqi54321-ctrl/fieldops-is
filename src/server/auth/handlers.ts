import type { PrismaClient } from "@prisma/client";
import { problemResponse } from "@/server/http/problem-details";
import { createLoginLimiter, loginClientKey } from "./rate-limit";
import { AuthError, login, loginSchema, requireUser } from "./service";
import { InputError, readJson } from "@/server/http/request";

function problem(status: number, title: string, detail: string): Response {
  const response = problemResponse({ type: "about:blank", status, title, detail });
  response.headers.set("cache-control", "no-store");
  if (status === 401) response.headers.set("www-authenticate", 'Bearer realm="fieldops"');
  return response;
}

export function authErrorResponse(error: unknown): Response {
  if (error instanceof AuthError) {
    return error.status === 401
      ? problem(401, "Unauthorized", "Authentication failed.")
      : problem(403, "Forbidden", "This operation is not permitted.");
  }
  if (error instanceof InputError) {
    return error.status === 400
      ? problem(400, "Bad Request", "Invalid JSON request.")
      : problem(422, "Unprocessable Content", "Invalid request data.");
  }
  return problem(500, "Internal Server Error", "The request could not be completed.");
}

export async function handleLogin(request: Request, db: PrismaClient, key: Uint8Array,
  limiter: ReturnType<typeof createLoginLimiter>, trustedHops = 0): Promise<Response> {
  try {
    const retry = limiter.consume(loginClientKey(request.headers, trustedHops));
    if (retry !== null) {
      const response = problem(429, "Too Many Requests", "Try again later.");
      response.headers.set("retry-after", String(retry));
      return response;
    }
    const parsed = loginSchema.safeParse(await readJson(request));
    if (!parsed.success) throw new InputError(422);
    return Response.json(await login(db, parsed.data, key), { headers: { "cache-control": "no-store" } });
  } catch (error) { return authErrorResponse(error); }
}

export async function handleMe(request: Request, db: PrismaClient, key: Uint8Array): Promise<Response> {
  try {
    return Response.json(await requireUser(request, db, key), { headers: { "cache-control": "no-store" } });
  } catch (error) { return authErrorResponse(error); }
}
