import { Prisma, type PrismaClient } from "@prisma/client";
import { z } from "zod";
import { AuthError, type UserSummary } from "@/server/auth/service";
import { currentActor, lockTicket, TicketError } from "@/server/services/tickets";

export const assignmentCreateSchema = z.strictObject({ technicianId: z.uuid() });

export async function assignTechnician(db: PrismaClient, actor: UserSummary, ticketId: string, technicianId: string) {
  try {
    return await db.$transaction(async (tx) => {
      await lockTicket(tx, ticketId);
      const user = await currentActor(tx, actor.id);
      if (user.role !== "admin") throw new AuthError(403);
      const ticket = await tx.ticket.findUnique({ where: { id: ticketId }, select: { status: true, deletedAt: true } });
      if (!ticket || ticket.deletedAt !== null) throw new TicketError(404, "Ticket not found.");
      if (ticket.status === "RESOLVED") throw new TicketError(409, "Resolved tickets cannot be assigned.");
      const technician = await tx.user.findUnique({ where: { id: technicianId }, select: { role: true, active: true } });
      if (!technician || !technician.active || technician.role !== "technician") {
        throw new TicketError(409, "An active technician is required.");
      }
      const assignment = await tx.assignment.create({ data: { ticketId, technicianId, assignedById: user.id } });
      await tx.ticketEvent.create({ data: { ticketId, actorId: user.id, eventType: "ASSIGNED",
        changes: { technicianId: { old: null, new: technicianId } } } });
      return assignment;
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new TicketError(409, "Technician is already assigned.");
    }
    throw error;
  }
}

export async function listTechnicians(db: PrismaClient, page: number, pageSize: number) {
  // In the MVP accounts are seed-only. Fetch the filtered relation counts in
  // one query, then sort the small candidate list before taking the page.
  const rows = await db.user.findMany({
    where: { role: "technician", active: true },
    select: { id: true, displayName: true, _count: { select: { assignments: {
      where: { ticket: { deletedAt: null, status: { in: ["OPEN", "IN_PROGRESS"] } } },
    } } } },
  });
  const sorted = rows.map(({ id, displayName, _count }) => ({ id, displayName, activeTicketCount: _count.assignments }))
    .sort((a, b) => a.activeTicketCount - b.activeTicketCount || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const skip = (page - 1) * pageSize;
  return { items: skip >= sorted.length ? [] : sorted.slice(skip, skip + pageSize), total: sorted.length, page, pageSize };
}
