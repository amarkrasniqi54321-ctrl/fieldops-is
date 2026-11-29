import { Prisma, type PrismaClient } from "@prisma/client";
import { z } from "zod";
import { AuthError, type UserSummary } from "@/server/auth/service";
import { currentActor, lockTicket, ticketSelect, toDto, TicketError } from "@/server/services/tickets";

export const statusChangeSchema = z.strictObject({ status: z.enum(["IN_PROGRESS", "RESOLVED"]) });
type NextStatus = z.infer<typeof statusChangeSchema>["status"];

export async function changeTicketStatus(db: PrismaClient, actor: UserSummary, id: string, status: NextStatus) {
  return db.$transaction(async (tx) => {
    await lockTicket(tx, id);
    const user = await currentActor(tx, actor.id);
    if (user.role !== "technician") throw new AuthError(403);
    const before = await tx.ticket.findFirst({ where: { id, deletedAt: null }, select: ticketSelect });
    if (!before) throw new TicketError(404, "Ticket not found.");
    if (!before.assignments.some((assignment) => assignment.technicianId === user.id)) throw new AuthError(403);
    if (!((before.status === "OPEN" && status === "IN_PROGRESS") ||
          (before.status === "IN_PROGRESS" && status === "RESOLVED"))) {
      throw new TicketError(409, "Invalid status transition.");
    }
    const now = new Date();
    const ticket = await tx.ticket.update({ where: { id }, data: {
      status, resolvedAt: status === "RESOLVED" ? now : null,
    }, select: ticketSelect });
    await tx.ticketEvent.create({ data: {
      ticketId: id, actorId: user.id, eventType: "STATUS_CHANGED", createdAt: now,
      changes: { status: { old: before.status, new: status } },
    } });
    return toDto(ticket);
  });
}

const eventSelect = {
  id: true, ticketId: true, actorId: true, eventType: true, changes: true, createdAt: true,
} satisfies Prisma.TicketEventSelect;

export async function listTicketEvents(db: PrismaClient, actor: UserSummary, id: string, page: number, pageSize: number) {
  return db.$transaction(async (tx) => {
    const user = await currentActor(tx, actor.id);
    const where: Prisma.TicketWhereInput = user.role === "admin" ? { id } : {
      id, deletedAt: null, OR: [{ reporterId: user.id }, { assignments: { some: { technicianId: user.id } } }],
    };
    if (!(await tx.ticket.findFirst({ where, select: { id: true } }))) {
      throw new TicketError(404, "Ticket not found.");
    }
    const eventWhere = { ticketId: id };
    const total = await tx.ticketEvent.count({ where: eventWhere });
    const skip = (page - 1) * pageSize;
    const items = skip >= total ? [] : await tx.ticketEvent.findMany({
      where: eventWhere, select: eventSelect, orderBy: [{ createdAt: "asc" }, { id: "asc" }], skip, take: pageSize,
    });
    return { items, total, page, pageSize };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });
}
