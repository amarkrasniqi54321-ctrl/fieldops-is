import { z } from "zod";
import { POST as assignTechnician } from "@/app/api/tickets/[ticketId]/assignments/route";
import { authErrorResponse } from "@/server/auth/handlers";
import { requireUser } from "@/server/auth/service";
import { getSigningKey } from "@/server/auth/token";
import { getPrismaClient } from "@/server/db/client";
import { InputError, readJson } from "@/server/http/request";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const inputSchema = z.strictObject({ ticketId: z.uuid(), technicianId: z.uuid(), confirmed: z.literal(true) });

export async function POST(request: Request): Promise<Response> {
  try {
    await requireUser(request, getPrismaClient(), getSigningKey(), "admin");
    const parsed = inputSchema.safeParse(await readJson(request));
    if (!parsed.success) throw new InputError(422);
    const { ticketId, technicianId } = parsed.data;
    // Explicit confirmation is the only S3 write path. Reuse the normal REST
    // handler, current authorization and existing Assignment/ASSIGNED transaction.
    const assignmentRequest = new Request(`http://fieldops.internal/api/tickets/${ticketId}/assignments`, {
      method: "POST",
      headers: { authorization: request.headers.get("authorization")!, "content-type": "application/json" },
      body: JSON.stringify({ technicianId }),
    });
    return await assignTechnician(assignmentRequest, { params: Promise.resolve({ ticketId }) });
  } catch (error) {
    return authErrorResponse(error);
  }
}
