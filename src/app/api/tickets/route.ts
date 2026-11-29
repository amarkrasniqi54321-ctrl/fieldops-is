import { getPrismaClient } from "@/server/db/client";
import { getSigningKey } from "@/server/auth/token";
import { ticketErrorResponse, handleListTickets, handleCreateTicket } from "@/server/tickets/handlers";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(request: Request): Promise<Response> {
  try { return await handleListTickets(request, getPrismaClient(), getSigningKey()); }
  catch (error) { return ticketErrorResponse(error); }
}
export async function POST(request: Request): Promise<Response> {
  try { return await handleCreateTicket(request, getPrismaClient(), getSigningKey()); }
  catch (error) { return ticketErrorResponse(error); }
}
