import { PrismaClient } from "@prisma/client";
import { seedDatabase, userIds } from "../prisma/seed.ts";
import { assertCloudDatabase } from "./check-cloud-db.mjs";

async function main() {
  if (process.env.FIELDOPS_CLOUD_SEED !== "initialize-demo") {
    throw new Error("Explicit cloud seed confirmation required.");
  }
  assertCloudDatabase(process.env.DIRECT_URL);
  if (process.env.DATABASE_URL !== process.env.DIRECT_URL) {
    throw new Error("Use the same direct connection for this one-time initialization.");
  }
  const passwords = {
    admin: process.env.SEED_ADMIN_PASSWORD ?? "",
    tech1: process.env.SEED_TECH1_PASSWORD ?? "",
    tech2: process.env.SEED_TECH2_PASSWORD ?? "",
  };
  if (Object.values(passwords).some((p) => p.length < 16 || p.length > 128) ||
      new Set(Object.values(passwords)).size !== 3) throw new Error("Provide three distinct strong demo passwords.");
  const db = new PrismaClient();
  try {
    // Cloud initialization is intentionally one-time, not part of a deploy.
    if (await db.user.count() !== 0 || await db.asset.count() !== 0 || await db.ticket.count() !== 0) {
      throw new Error("Cloud seed requires an empty demo database.");
    }
    await seedDatabase(db, passwords);
    if (await db.user.count({ where: { id: { in: userIds } } }) !== 3) throw new Error("Demo initialization incomplete.");
    console.log("Cloud demo accounts initialized.");
  } finally { await db.$disconnect(); }
}

main().catch(() => {
  console.error("Cloud initialization failed. Check the dedicated database, migrations and configuration; no credentials printed.");
  process.exitCode = 1;
});
