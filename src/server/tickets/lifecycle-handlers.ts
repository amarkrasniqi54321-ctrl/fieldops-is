import type { PrismaClient } from "@prisma/client";
import { requireUser } from "@/server/auth/service";
import { InputError, readJson, readPagination } from "@/server/http/request";
import { ticketIdSchema } from "@/server/services/tickets";
import { changeTicketStatus, listTicketEvents, statusChangeSchema } from "@/server/services/ticket-lifecycle";
import { ticketErrorResponse } from "./handlers";

function parseId(id: string) {
  const parsed = ticketIdSchema.safeParse(id);
  if (!parsed.success) throw new InputError(422);
  return parsed.data;
}

export async function handleChangeTicketStatus(request: Request, db: PrismaClient, key: Uint8Array, id: string): Promise<Response> {
  try {
    const actor = await requireUser(request, db, key, "technician");
    const ticketId = parseId(id);
    const parsed = statusChangeSchema.safeParse(await readJson(request));
    if (!parsed.success) throw new InputError(422);
    const ticket = await changeTicketStatus(db, actor, ticketId, parsed.data.status);
    return Response.json(ticket, { headers: { "cache-control": "no-store" } });
  } catch (error) { return ticketErrorResponse(error); }
}

export async function handleListTicketEvents(request: Request, db: PrismaClient, key: Uint8Array, id: string): Promise<Response> {
  try {
    const actor = await requireUser(request, db, key);
    const ticketId = parseId(id);
    const { page, pageSize } = readPagination(request);
    return Response.json(await listTicketEvents(db, actor, ticketId, page, pageSize), { headers: { "cache-control": "no-store" } });
  } catch (error) { return ticketErrorResponse(error); }
}
