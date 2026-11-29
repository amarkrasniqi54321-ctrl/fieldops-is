import { SignJWT, jwtVerify } from "jose";
import { z } from "zod";

export const SESSION_SECONDS = 1800;
const issuer = "fieldops";
const audience = "fieldops-api";
const subjectSchema = z.uuid();

// A randomly generated 32-byte key, encoded as unpadded base64url.
export function getSigningKey(value = process.env.JWT_SIGNING_KEY): Uint8Array {
  if (!value || !/^[A-Za-z0-9_-]{43}$/.test(value)) {
    throw new Error("JWT_SIGNING_KEY must be a base64url-encoded 32-byte key.");
  }
  const key = Buffer.from(value, "base64url");
  if (key.length !== 32 || key.toString("base64url") !== value) {
    throw new Error("Invalid JWT_SIGNING_KEY encoding.");
  }
  return key;
}

export async function issueToken(userId: string, key: Uint8Array): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(userId)
    .setIssuer(issuer)
    .setAudience(audience)
    .setIssuedAt(now)
    .setExpirationTime(now + SESSION_SECONDS)
    .sign(key);
}

export async function verifyToken(token: string, key: Uint8Array): Promise<string | null> {
  try {
    const { payload } = await jwtVerify(token, key, {
      algorithms: ["HS256"], typ: "JWT", issuer, audience,
      requiredClaims: ["sub", "iat", "exp"], maxTokenAge: SESSION_SECONDS,
    });
    const subject = subjectSchema.safeParse(payload.sub);
    if (!subject.success || typeof payload.iat !== "number" || typeof payload.exp !== "number" ||
        payload.exp <= payload.iat || payload.exp - payload.iat > SESSION_SECONDS) return null;
    return subject.data;
  } catch {
    return null;
  }
}
