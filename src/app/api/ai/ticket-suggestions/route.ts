import { z } from "zod";
import { createSuggestionLimiter } from "@/server/ai/rate-limit";
import { suggestTicket, type TokenUsage } from "@/server/ai/ticket-suggestions";
import { authErrorResponse } from "@/server/auth/handlers";
import { AuthError, requireUser } from "@/server/auth/service";
import { getSigningKey } from "@/server/auth/token";
import { getPrismaClient } from "@/server/db/client";
import { problemResponse } from "@/server/http/problem-details";
import { InputError, readJson } from "@/server/http/request";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// One sliding window per authenticated user, shared by requests in this instance.
// A restart resets the in-memory limiter; it is not a distributed quota.
const limiter = createSuggestionLimiter(5, 60_000);
const inputSchema = z.strictObject({
  description: z.string().max(2000).trim().min(10),
});

function problem(status: 429 | 503): Response {
  const response = problemResponse({
    type: "about:blank", status,
    title: status === 429 ? "Too Many Requests" : "Service Unavailable",
    detail: status === 429
      ? "Počakaj pred naslednjim predlogom."
      : "Predloga trenutno ni mogoče pripraviti. Prijavo lahko izpolniš ročno.",
  });
  response.headers.set("cache-control", "no-store");
  // The adapter returns only a boolean; 60 seconds is a conservative retry delay.
  if (status === 429) response.headers.set("retry-after", "60");
  return response;
}

export async function POST(request: Request): Promise<Response> {
  let userId: string | undefined;
  let model: string | undefined;
  let usage: TokenUsage | undefined;
  let outcome: "success" | "invalid_input" | "rate_limited" | "unavailable" = "unavailable";

  try {
    const user = await requireUser(request, getPrismaClient(), getSigningKey(), "technician");
    userId = user.id;
    model = process.env.GROQ_MODEL?.trim();
    const parsed = inputSchema.safeParse(await readJson(request));
    if (!parsed.success) throw new InputError(422);

    if (!limiter.allow(user.id)) {
      outcome = "rate_limited";
      return problem(429);
    }

    const apiKey = process.env.GROQ_API_KEY?.trim();
    if (!apiKey || !model) return problem(503);

    const baseUrl = process.env.GROQ_BASE_URL?.trim();
    const { title, priority, category } = await suggestTicket(parsed.data.description, {
      apiKey,
      model,
      ...(baseUrl ? { baseUrl } : {}),
      onUsage: (value) => { usage = value; },
    });
    outcome = "success";
    return Response.json({ title, priority, category }, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    if (error instanceof AuthError || error instanceof InputError) {
      outcome = "invalid_input";
      return authErrorResponse(error);
    }
    // Do not expose provider errors, database errors, input, or credentials.
    return problem(503);
  } finally {
    if (userId) {
      console.info({
        userId, outcome, model: model || null,
        promptTokens: usage?.promptTokens ?? null,
        completionTokens: usage?.completionTokens ?? null,
      });
    }
  }
}
