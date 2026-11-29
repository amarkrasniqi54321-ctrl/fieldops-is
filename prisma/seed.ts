import { pathToFileURL } from "node:url";
import { PrismaClient } from "@prisma/client";
import argon2 from "argon2";

// Fixed identifiers make the demo data repeatable and useful to both clients.
export const ids = {
  admin: "10000000-0000-4000-8000-000000000001",
  tech1: "10000000-0000-4000-8000-000000000002",
  tech2: "10000000-0000-4000-8000-000000000003",
  asset1: "20000000-0000-4000-8000-000000000001",
  asset2: "20000000-0000-4000-8000-000000000002",
  asset3: "20000000-0000-4000-8000-000000000003",
  open: "30000000-0000-4000-8000-000000000001",
  progress: "30000000-0000-4000-8000-000000000002",
  resolved: "30000000-0000-4000-8000-000000000003",
  assignment1: "40000000-0000-4000-8000-000000000001",
  assignment2: "40000000-0000-4000-8000-000000000002",
} as const;

export const userIds = [ids.admin, ids.tech1, ids.tech2];
export const assetIds = [ids.asset1, ids.asset2, ids.asset3];
export const ticketIds = [ids.open, ids.progress, ids.resolved];

type SeedPasswords = { admin: string; tech1: string; tech2: string };

export function assertLocalDatabase(url: string | undefined, expected: "fieldops_dev" | "fieldops_test") {
  if (!url) throw new Error("Database URL is required.");
  const parsed = new URL(url);
  if (!["postgresql:", "postgres:"].includes(parsed.protocol) ||
      !["localhost", "127.0.0.1", "[::1]"].includes(parsed.hostname) ||
      parsed.pathname !== `/${expected}`) {
    throw new Error(`Use the local ${expected} database.`);
  }
}

const created = new Date("2026-11-01T08:00:00Z");
const assigned = new Date("2026-11-01T09:00:00Z");
const started = new Date("2026-11-01T10:00:00Z");
const finished = new Date("2026-11-01T11:00:00Z");
const eventId = (n: number) => `50000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const change = (old: string | null, value: string) => ({ old, new: value });

export async function seedDatabase(db: PrismaClient, passwords: SeedPasswords): Promise<void> {
  for (const password of Object.values(passwords)) {
    if (!password || password.length < 12) throw new Error("Seed passwords must contain at least 12 characters.");
  }
  // Hash before entering the transaction. Existing rows are not overwritten.
  const hashPassword = (value: string) => argon2.hash(value, {
    type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1,
  });
  const adminHash = await hashPassword(passwords.admin);
  const tech1Hash = await hashPassword(passwords.tech1);
  const tech2Hash = await hashPassword(passwords.tech2);

  await db.$transaction(async (tx) => {
    await tx.user.createMany({ skipDuplicates: true, data: [
      { id: ids.admin, email: "admin@fieldops.test", displayName: "Skrbnik", passwordHash: adminHash, role: "admin", createdAt: created },
      { id: ids.tech1, email: "tehnik1@fieldops.test", displayName: "Tehnik 1", passwordHash: tech1Hash, role: "technician", createdAt: created },
      { id: ids.tech2, email: "tehnik2@fieldops.test", displayName: "Tehnik 2", passwordHash: tech2Hash, role: "technician", createdAt: created },
    ] });
    await tx.asset.createMany({ skipDuplicates: true, data: [
      { id: ids.asset1, inventoryCode: "M-001", name: "Elektromotor", location: "Delavnica A", description: "Pogon stroja", createdAt: created, updatedAt: created },
      { id: ids.asset2, inventoryCode: "M-002", name: "Kompresor", location: "Delavnica B", description: "Vir stisnjenega zraka", createdAt: created, updatedAt: created },
      { id: ids.asset3, inventoryCode: "M-003", name: "Ventilator", location: "Laboratorij", description: "Prezračevanje", createdAt: created, updatedAt: created },
    ] });
    await tx.ticket.createMany({ skipDuplicates: true, data: [
      { id: ids.open, assetId: ids.asset1, reporterId: ids.tech1, title: "Pregrevanje motorja", description: "Motor se med delovanjem pregreva.", priority: "HIGH", category: "ELECTRICAL", status: "OPEN", createdAt: created, updatedAt: created },
      { id: ids.progress, assetId: ids.asset2, reporterId: ids.tech1, title: "Nizek tlak", description: "Kompresor ne doseže zahtevanega tlaka.", priority: "MEDIUM", category: "MECHANICAL", status: "IN_PROGRESS", createdAt: created, updatedAt: started },
      { id: ids.resolved, assetId: ids.asset3, reporterId: ids.tech2, title: "Hrup ventilatorja", description: "Ventilator je oddajal nenavaden zvok.", priority: "LOW", category: "MECHANICAL", status: "RESOLVED", createdAt: created, updatedAt: finished, resolvedAt: finished },
    ] });
    await tx.assignment.createMany({ skipDuplicates: true, data: [
      { id: ids.assignment1, ticketId: ids.progress, technicianId: ids.tech2, assignedById: ids.admin, assignedAt: assigned },
      { id: ids.assignment2, ticketId: ids.resolved, technicianId: ids.tech2, assignedById: ids.admin, assignedAt: assigned },
    ] });
    await tx.ticketEvent.createMany({ skipDuplicates: true, data: [
      { id: eventId(1), ticketId: ids.open, actorId: ids.tech1, eventType: "CREATED", changes: { status: change(null, "OPEN") }, createdAt: created },
      { id: eventId(2), ticketId: ids.progress, actorId: ids.tech1, eventType: "CREATED", changes: { status: change(null, "OPEN") }, createdAt: created },
      { id: eventId(3), ticketId: ids.progress, actorId: ids.admin, eventType: "ASSIGNED", changes: { technicianId: change(null, ids.tech2) }, createdAt: assigned },
      { id: eventId(4), ticketId: ids.progress, actorId: ids.tech2, eventType: "STATUS_CHANGED", changes: { status: change("OPEN", "IN_PROGRESS") }, createdAt: started },
      { id: eventId(5), ticketId: ids.resolved, actorId: ids.tech2, eventType: "CREATED", changes: { status: change(null, "OPEN") }, createdAt: created },
      { id: eventId(6), ticketId: ids.resolved, actorId: ids.admin, eventType: "ASSIGNED", changes: { technicianId: change(null, ids.tech2) }, createdAt: assigned },
      { id: eventId(7), ticketId: ids.resolved, actorId: ids.tech2, eventType: "STATUS_CHANGED", changes: { status: change("OPEN", "IN_PROGRESS") }, createdAt: started },
      { id: eventId(8), ticketId: ids.resolved, actorId: ids.tech2, eventType: "STATUS_CHANGED", changes: { status: change("IN_PROGRESS", "RESOLVED") }, createdAt: finished },
    ] });
  });
}

async function main() {
  assertLocalDatabase(process.env.DATABASE_URL, "fieldops_dev");
  assertLocalDatabase(process.env.DIRECT_URL, "fieldops_dev");
  const db = new PrismaClient();
  try {
    await seedDatabase(db, {
      admin: process.env.SEED_ADMIN_PASSWORD ?? "",
      tech1: process.env.SEED_TECH1_PASSWORD ?? "",
      tech2: process.env.SEED_TECH2_PASSWORD ?? "",
    });
    console.log("Local demo data is ready.");
  } finally {
    await db.$disconnect();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(() => {
    console.error("Seed failed. Check local database configuration, migrations and seed passwords.");
    process.exitCode = 1;
  });
}
