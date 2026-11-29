import { PrismaClient } from "@prisma/client";

import { getServerEnv } from "@/server/config/env";

const globalForPrisma = globalThis as unknown as {
  fieldOpsPrisma: PrismaClient | undefined;
};

export function getPrismaClient(): PrismaClient {
  if (!globalForPrisma.fieldOpsPrisma) {
    const { DATABASE_URL } = getServerEnv();
    globalForPrisma.fieldOpsPrisma = new PrismaClient({
      datasources: { db: { url: DATABASE_URL } },
    });
  }

  return globalForPrisma.fieldOpsPrisma;
}
