import { getPrismaClient } from "@/server/db/client";
import { getSigningKey } from "@/server/auth/token";
import { handleAssignTechnician } from "@/server/assignments/handlers";
import { ticketErrorResponse } from "@/server/tickets/handlers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ ticketId: string }> };

export async function POST(request: Request, context: Context): Promise<Response> {
  try { return await handleAssignTechnician(request, getPrismaClient(), getSigningKey(), (await context.params).ticketId); }
  catch (error) { return ticketErrorResponse(error); }
}
