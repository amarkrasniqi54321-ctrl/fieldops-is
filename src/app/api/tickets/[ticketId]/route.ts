import { getPrismaClient } from "@/server/db/client";
import { getSigningKey } from "@/server/auth/token";
import { ticketErrorResponse, handleGetTicket, handleUpdateTicket, handleDeleteTicket } from "@/server/tickets/handlers";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ ticketId: string }> };
export async function GET(request: Request, context: Context): Promise<Response> {
  try { return await handleGetTicket(request, getPrismaClient(), getSigningKey(), (await context.params).ticketId); }
  catch (error) { return ticketErrorResponse(error); }
}
export async function PATCH(request: Request, context: Context): Promise<Response> {
  try { return await handleUpdateTicket(request, getPrismaClient(), getSigningKey(), (await context.params).ticketId); }
  catch (error) { return ticketErrorResponse(error); }
}
export async function DELETE(request: Request, context: Context): Promise<Response> {
  try { return await handleDeleteTicket(request, getPrismaClient(), getSigningKey(), (await context.params).ticketId); }
  catch (error) { return ticketErrorResponse(error); }
}
