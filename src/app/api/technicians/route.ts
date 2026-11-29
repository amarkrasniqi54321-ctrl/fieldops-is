import { getPrismaClient } from "@/server/db/client";
import { getSigningKey } from "@/server/auth/token";
import { handleListTechnicians } from "@/server/assignments/handlers";
import { ticketErrorResponse } from "@/server/tickets/handlers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  try { return await handleListTechnicians(request, getPrismaClient(), getSigningKey()); }
  catch (error) { return ticketErrorResponse(error); }
}
