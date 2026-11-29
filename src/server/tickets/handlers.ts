import type { PrismaClient } from "@prisma/client";
import { requireUser } from "@/server/auth/service";
import { authErrorResponse } from "@/server/auth/handlers";
import { problemResponse } from "@/server/http/problem-details";
import { InputError, readJson, readPagination } from "@/server/http/request";
import { TicketError, ticketIdSchema, ticketStatusSchema, ticketCreateSchema, ticketUpdateSchema, listTickets, getTicket, createTicket, updateTicket, deleteTicket } from "@/server/services/tickets";

export function ticketErrorResponse(error: unknown): Response {
  if (error instanceof TicketError) {
    const response = problemResponse({ type: "about:blank", status: error.status, title: error.status === 404 ? "Not Found" : "Conflict", detail: error.message });
    response.headers.set("cache-control", "no-store");
    return response;
  }
  return authErrorResponse(error);
}
function json(data: unknown, status = 200, location?: string) {
  const headers = new Headers({ "cache-control": "no-store" });
  if (location) headers.set("location", location);
  return Response.json(data, { status, headers });
}
function parseId(id: string) {
  const result = ticketIdSchema.safeParse(id);
  if (!result.success) throw new InputError(422);
  return result.data;
}
function readFilters(request: Request) {
  const params = new URL(request.url).searchParams;
  const status = params.getAll("status");
  const assetId = params.getAll("assetId");
  if (status.length > 1 || assetId.length > 1) throw new InputError(422);
  const result: { status?: "OPEN" | "IN_PROGRESS" | "RESOLVED"; assetId?: string } = {};
  if (status.length) {
    const parsed = ticketStatusSchema.safeParse(status[0]);
    if (!parsed.success) throw new InputError(422);
    result.status = parsed.data;
  }
  if (assetId.length) result.assetId = parseId(assetId[0] ?? "");
  return result;
}
export async function handleListTickets(request: Request, db: PrismaClient, key: Uint8Array) {
  try {
    const actor = await requireUser(request, db, key);
    const { page, pageSize } = readPagination(request);
    return json(await listTickets(db, actor, page, pageSize, readFilters(request)));
  } catch (error) { return ticketErrorResponse(error); }
}
export async function handleGetTicket(request: Request, db: PrismaClient, key: Uint8Array, id: string) {
  try { const actor = await requireUser(request, db, key); return json(await getTicket(db, actor, parseId(id))); }
  catch (error) { return ticketErrorResponse(error); }
}
export async function handleCreateTicket(request: Request, db: PrismaClient, key: Uint8Array) {
  try {
    const actor = await requireUser(request, db, key, "technician");
    const parsed = ticketCreateSchema.safeParse(await readJson(request));
    if (!parsed.success) throw new InputError(422);
    const ticket = await createTicket(db, actor, parsed.data);
    return json(ticket, 201, `/api/tickets/${ticket.id}`);
  } catch (error) { return ticketErrorResponse(error); }
}
export async function handleUpdateTicket(request: Request, db: PrismaClient, key: Uint8Array, id: string) {
  try {
    const actor = await requireUser(request, db, key);
    const ticketId = parseId(id);
    const parsed = ticketUpdateSchema.safeParse(await readJson(request));
    if (!parsed.success) throw new InputError(422);
    return json(await updateTicket(db, actor, ticketId, parsed.data));
  } catch (error) { return ticketErrorResponse(error); }
}
export async function handleDeleteTicket(request: Request, db: PrismaClient, key: Uint8Array, id: string) {
  try {
    const actor = await requireUser(request, db, key, "admin");
    await deleteTicket(db, actor, parseId(id));
    return new Response(null, { status: 204, headers: { "cache-control": "no-store" } });
  } catch (error) { return ticketErrorResponse(error); }
}
