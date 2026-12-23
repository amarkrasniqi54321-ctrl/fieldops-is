import { randomUUID } from "node:crypto";
import { z } from "zod";
import { AssignmentAgentError, recommendAssignment } from "@/server/ai/assignment-agent";
import { createGroqAgentModel } from "@/server/ai/groq-agent-model";
import { createSuggestionLimiter } from "@/server/ai/rate-limit";
import { GET as getTicket } from "@/app/api/tickets/[ticketId]/route";
import { GET as listTechnicians } from "@/app/api/technicians/route";
import { authErrorResponse } from "@/server/auth/handlers";
import { AuthError, requireUser } from "@/server/auth/service";
import { getSigningKey } from "@/server/auth/token";
import { getPrismaClient } from "@/server/db/client";
import { problemResponse } from "@/server/http/problem-details";
import { InputError, readJson } from "@/server/http/request";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const inputSchema = z.strictObject({ ticketId: z.uuid() });
// Separate process-local quota for S3, not shared with S2.
const limiter = createSuggestionLimiter(5, 60_000);

function problem(status: 404 | 409 | 429 | 503): Response {
  const messages = {
    404: ["Not Found", "Ticket not found."],
    409: ["Conflict", "Prijava ali seznam tehnikov ni primeren za priporočilo. Osveži stanje."],
    429: ["Too Many Requests", "Počakaj pred naslednjim priporočilom."],
    503: ["Service Unavailable", "Priporočila trenutno ni mogoče pripraviti. Tehnika lahko dodeliš ročno."],
  } as const;
  const [title, detail] = messages[status];
  const response = problemResponse({ type: "about:blank", status, title, detail });
  response.headers.set("cache-control", "no-store");
  if (status === 429) response.headers.set("retry-after", "60");
  return response;
}

export async function POST(request: Request): Promise<Response> {
  const correlationId = randomUUID();
  let toolAuthFailure: 401 | 403 | undefined;
  try {
    const db = getPrismaClient();
    const signingKey = getSigningKey();
    const user = await requireUser(request, db, signingKey, "admin");
    const parsed = inputSchema.safeParse(await readJson(request));
    if (!parsed.success) throw new InputError(422);
    const { ticketId } = parsed.data;
    if (!limiter.allow(user.id)) return problem(429);
    const apiKey = process.env.GROQ_API_KEY?.trim();
    const model = process.env.GROQ_MODEL?.trim();
    if (!apiKey || !model) return problem(503);

    // Invoke the existing REST Route Handlers in-process. No self-fetch, no
    // client-supplied Host/URL, no service token, and no credentials sent to LLM.
    const headers = { authorization: request.headers.get("authorization")! };
    const makeRequest = (path: string, signal: AbortSignal) =>
      new Request(`http://fieldops.internal${path}`, { headers, signal });
    const authFailure = (status: 401 | 403): never => {
      toolAuthFailure = status;
      throw new AssignmentAgentError(403, "Access no longer permitted.");
    };
    async function readTool(toolRequest: Request, call: () => Promise<Response>) {
      // Even if the role changes during the model loop, GET /tickets is
      // otherwise readable by technicians with ownership. Keep S3 admin-only.
      try { await requireUser(toolRequest, db, signingKey, "admin"); }
      catch (error) {
        if (error instanceof AuthError) authFailure(error.status);
        throw error;
      }
      const response = await call();
      if (response.status === 401 || response.status === 403) authFailure(response.status);
      if (response.status === 404 || response.status === 409) {
        throw new AssignmentAgentError(response.status, "Read tool rejected the request.");
      }
      if (!response.ok) throw new AssignmentAgentError(503, "Read tool unavailable.");
      return response.json() as Promise<unknown>;
    }
    const result = await recommendAssignment(ticketId, {
      complete: createGroqAgentModel({ apiKey, model }),
      getTicket: (id, signal) => {
        if (id !== ticketId) throw new AssignmentAgentError(503, "Unexpected ticket ID.");
        const req = makeRequest(`/api/tickets/${ticketId}`, signal);
        return readTool(req, () => getTicket(req, { params: Promise.resolve({ ticketId }) }));
      },
      listTechnicians: (page, pageSize, signal) => {
        if (page !== 1 || pageSize !== 100) throw new AssignmentAgentError(503, "Unexpected pagination.");
        const req = makeRequest("/api/technicians?page=1&pageSize=100", signal);
        return readTool(req, () => listTechnicians(req));
      },
      onStep: ({ tool, status, durationMs }) => console.info({ correlationId, tool, status: toolAuthFailure ?? status, durationMs }),
    });
    // Never return a recommendation to an account whose access was revoked
    // while the external model was generating its final answer.
    await requireUser(request, db, signingKey, "admin");
    return Response.json(result, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    if (toolAuthFailure) return authErrorResponse(new AuthError(toolAuthFailure));
    if (error instanceof AuthError || error instanceof InputError) return authErrorResponse(error);
    if (error instanceof AssignmentAgentError) {
      return error.status === 403 ? authErrorResponse(new AuthError(403)) : problem(error.status);
    }
    return problem(503);
  }
}
