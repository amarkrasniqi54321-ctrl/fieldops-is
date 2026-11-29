import type { PrismaClient } from "@prisma/client";
import { requireUser } from "@/server/auth/service";
import { InputError, readJson, readPagination } from "@/server/http/request";
import { ticketIdSchema } from "@/server/services/tickets";
import { assignmentCreateSchema, assignTechnician, listTechnicians } from "@/server/services/assignments";
import { ticketErrorResponse } from "@/server/tickets/handlers";

export async function handleAssignTechnician(request: Request, db: PrismaClient, key: Uint8Array, id: string): Promise<Response> {
  try {
    const actor = await requireUser(request, db, key, "admin");
    const ticketId = ticketIdSchema.safeParse(id);
    if (!ticketId.success) throw new InputError(422);
    const input = assignmentCreateSchema.safeParse(await readJson(request));
    if (!input.success) throw new InputError(422);
    const assignment = await assignTechnician(db, actor, ticketId.data, input.data.technicianId);
    return Response.json(assignment, { status: 201, headers: { "cache-control": "no-store" } });
  } catch (error) { return ticketErrorResponse(error); }
}

export async function handleListTechnicians(request: Request, db: PrismaClient, key: Uint8Array): Promise<Response> {
  try {
    await requireUser(request, db, key, "admin");
    const { page, pageSize } = readPagination(request);
    return Response.json(await listTechnicians(db, page, pageSize), { headers: { "cache-control": "no-store" } });
  } catch (error) { return ticketErrorResponse(error); }
}
