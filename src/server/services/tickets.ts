import { Prisma, type PrismaClient } from "@prisma/client";
import { z } from "zod";
import { AuthError, type UserSummary } from "@/server/auth/service";

export const ticketIdSchema = z.uuid();
const fields = {
  title: z.string().max(120).trim().min(3),
  description: z.string().max(2000).trim().min(10),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]),
  category: z.enum(["MECHANICAL", "ELECTRICAL", "SOFTWARE", "OTHER"]),
};
export const ticketStatusSchema = z.enum(["OPEN", "IN_PROGRESS", "RESOLVED"]);
export const ticketCreateSchema = z.strictObject({
  assetId: z.uuid(), ...fields,
  priority: fields.priority.default("MEDIUM"), category: fields.category.default("OTHER"),
});
export const ticketUpdateSchema = z.strictObject(fields).partial().refine((value) => Object.keys(value).length > 0);
type CreateInput = z.infer<typeof ticketCreateSchema>;
type UpdateInput = z.infer<typeof ticketUpdateSchema>;
type Filters = { status?: z.infer<typeof ticketStatusSchema>; assetId?: string };

export class TicketError extends Error {
  constructor(public readonly status: 404 | 409, message: string) { super(message); }
}
const notFound = () => new TicketError(404, "Ticket not found.");
export const ticketSelect = {
  id: true, assetId: true, reporterId: true, title: true, description: true,
  priority: true, category: true, status: true, createdAt: true, updatedAt: true, resolvedAt: true,
  assignments: { select: { technicianId: true }, orderBy: { technicianId: "asc" } },
} satisfies Prisma.TicketSelect;
type TicketRow = Prisma.TicketGetPayload<{ select: typeof ticketSelect }>;
export function toDto({ assignments, ...ticket }: TicketRow) {
  return { ...ticket, assignedTechnicianIds: assignments.map((a) => a.technicianId) };
}
function visibleWhere(actor: UserSummary): Prisma.TicketWhereInput {
  return actor.role === "admin" ? { deletedAt: null } : {
    deletedAt: null, OR: [{ reporterId: actor.id }, { assignments: { some: { technicianId: actor.id } } }],
  };
}

// All later ticket mutations must acquire this same row lock before rechecking state.
export async function lockTicket(tx: Prisma.TransactionClient, id: string): Promise<void> {
  const rows = await tx.$queryRaw<{ id: string }[]>`SELECT "id" FROM "Ticket" WHERE "id" = ${id}::uuid FOR UPDATE`;
  if (rows.length === 0) throw notFound();
}
export async function currentActor(tx: Prisma.TransactionClient, actorId: string): Promise<UserSummary> {
  const user = await tx.user.findUnique({ where: { id: actorId }, select: { id: true, displayName: true, role: true, active: true } });
  if (!user?.active) throw new AuthError(401);
  return { id: user.id, displayName: user.displayName, role: user.role };
}

export async function listTickets(db: PrismaClient, actor: UserSummary, page: number, pageSize: number, filters: Filters) {
  const where: Prisma.TicketWhereInput = { ...visibleWhere(actor), ...filters };
  return db.$transaction(async (tx) => {
    const total = await tx.ticket.count({ where });
    const skip = (page - 1) * pageSize;
    const rows = skip >= total ? [] : await tx.ticket.findMany({ where, select: ticketSelect,
      orderBy: [{ createdAt: "desc" }, { id: "asc" }], skip, take: pageSize });
    return { items: rows.map(toDto), total, page, pageSize };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });
}
export async function getTicket(db: PrismaClient, actor: UserSummary, id: string) {
  const ticket = await db.ticket.findFirst({ where: { id, ...visibleWhere(actor) }, select: ticketSelect });
  if (!ticket) throw notFound();
  return toDto(ticket);
}
export async function createTicket(db: PrismaClient, actor: UserSummary, input: CreateInput) {
  try {
    return await db.$transaction(async (tx) => {
      const user = await currentActor(tx, actor.id);
      if (user.role !== "technician") throw new AuthError(403);
      const ticket = await tx.ticket.create({ data: { ...input, reporterId: user.id }, select: ticketSelect });
      await tx.ticketEvent.create({ data: { ticketId: ticket.id, actorId: user.id, eventType: "CREATED",
        changes: { status: { old: null, new: "OPEN" } } } });
      return toDto(ticket);
    });
  } catch (error) {
    // The FK also covers concurrent deletion of the asset.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003") {
      // A missing actor would be an auth failure, not a missing asset.
      const user = await db.user.findUnique({ where: { id: actor.id }, select: { active: true } });
      if (!user?.active) throw new AuthError(401);
      if (!(await db.asset.findUnique({ where: { id: input.assetId }, select: { id: true } }))) throw new TicketError(404, "Asset not found.");
    }
    throw error;
  }
}
export async function updateTicket(db: PrismaClient, actor: UserSummary, id: string, input: UpdateInput) {
  return db.$transaction(async (tx) => {
    await lockTicket(tx, id);
    const user = await currentActor(tx, actor.id);
    const before = await tx.ticket.findFirst({ where: { id, deletedAt: null }, select: ticketSelect });
    if (!before) throw notFound();
    if (user.role !== "admin" && before.reporterId !== user.id) throw new AuthError(403);
    if (before.status !== "OPEN") throw new TicketError(409, "Only open tickets can be edited.");
    const data: Prisma.TicketUpdateInput = {};
    const changes: Record<string, { old: string; new: string }> = {};
    if (input.title !== undefined) { data.title = input.title; if (input.title !== before.title) changes.title = { old: before.title, new: input.title }; }
    if (input.description !== undefined) { data.description = input.description; if (input.description !== before.description) changes.description = { old: before.description, new: input.description }; }
    if (input.priority !== undefined) { data.priority = input.priority; if (input.priority !== before.priority) changes.priority = { old: before.priority, new: input.priority }; }
    if (input.category !== undefined) { data.category = input.category; if (input.category !== before.category) changes.category = { old: before.category, new: input.category }; }
    const ticket = await tx.ticket.update({ where: { id }, data, select: ticketSelect });
    await tx.ticketEvent.create({ data: { ticketId: id, actorId: user.id, eventType: "UPDATED", changes } });
    return toDto(ticket);
  });
}
export async function deleteTicket(db: PrismaClient, actor: UserSummary, id: string): Promise<void> {
  await db.$transaction(async (tx) => {
    await lockTicket(tx, id);
    const user = await currentActor(tx, actor.id);
    if (user.role !== "admin") throw new AuthError(403);
    const ticket = await tx.ticket.findFirst({ where: { id, deletedAt: null }, select: ticketSelect });
    if (!ticket) throw notFound();
    if (ticket.status !== "OPEN" || ticket.assignments.length > 0) throw new TicketError(409, "Only unassigned open tickets can be withdrawn.");
    const deletedAt = new Date();
    await tx.ticket.update({ where: { id }, data: { deletedAt } });
    await tx.ticketEvent.create({ data: { ticketId: id, actorId: user.id, eventType: "DELETED",
      changes: { deletedAt: { old: null, new: deletedAt.toISOString() } } } });
  });
}
