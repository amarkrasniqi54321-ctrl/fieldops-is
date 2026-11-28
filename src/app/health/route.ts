import { createDatabaseHealthCheck } from "@/server/db/health";
import { getPrismaClient } from "@/server/db/client";
import { createHealthHandler } from "@/server/http/health-handler";

export const runtime = "nodejs";

export async function GET(): Promise<Response> {
  const healthCheck = {
    async ping(): Promise<void> {
      await createDatabaseHealthCheck(getPrismaClient()).ping();
    },
  };

  return createHealthHandler(healthCheck)();
}
