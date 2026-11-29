import type { PrismaClient, Role } from "@prisma/client";
import argon2 from "argon2";
import { z } from "zod";
import { issueToken, SESSION_SECONDS, verifyToken } from "./token";

export const loginSchema = z.strictObject({
  email: z.string().trim().max(254).email().transform((value) => value.toLowerCase()),
  password: z.string().min(1).max(128),
});
export type LoginInput = z.infer<typeof loginSchema>;
const publicSelect = { id: true, displayName: true, role: true } as const;
export type UserSummary = { id: string; displayName: string; role: Role };

// Dummy Argon2id hash for missing accounts; not a real account credential.
const dummyHash = "$argon2id$v=19$m=19456,t=2,p=1$Ra6B+xya53uB+xOP+3nOxg$rQWRgWfEg/8XLM1rVjzQ7szJKaXEOd6kEl3mGJxdTTQ";

export class AuthError extends Error {
  constructor(public readonly status: 401 | 403) {
    super(status === 401 ? "Unauthorized" : "Forbidden");
  }
}

export async function login(db: PrismaClient, input: LoginInput, key: Uint8Array) {
  const account = await db.user.findUnique({
    where: { email: input.email },
    select: { ...publicSelect, active: true, passwordHash: true },
  });
  const valid = await argon2.verify(account?.passwordHash ?? dummyHash, input.password);
  if (!account || !valid || !account.active) throw new AuthError(401);
  const user: UserSummary = { id: account.id, displayName: account.displayName, role: account.role };
  return { accessToken: await issueToken(user.id, key), tokenType: "Bearer" as const, expiresIn: SESSION_SECONDS, user };
}

// Call this at every protected route. The database, not the token, determines
// the current role and active status. Resource-level rules belong to services.
export async function requireUser(request: Request, db: PrismaClient, key: Uint8Array, requiredRole?: Role): Promise<UserSummary> {
  const authorization = request.headers.get("authorization") ?? "";
  const match = /^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/i.exec(authorization);
  const token = match?.[1];
  if (!token || token.length > 4096) throw new AuthError(401);
  const id = await verifyToken(token, key);
  if (!id) throw new AuthError(401);
  const account = await db.user.findUnique({ where: { id }, select: { ...publicSelect, active: true } });
  if (!account?.active) throw new AuthError(401);
  if (requiredRole && account.role !== requiredRole) throw new AuthError(403);
  return { id: account.id, displayName: account.displayName, role: account.role };
}
