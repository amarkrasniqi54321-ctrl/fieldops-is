import { problemResponse } from "@/server/http/problem-details";

export interface DatabaseHealthCheck {
  ping(): Promise<void>;
}

export function createHealthHandler(healthCheck: DatabaseHealthCheck) {
  return async function healthHandler(): Promise<Response> {
    try {
      await healthCheck.ping();

      return Response.json({ status: "ok" });
    } catch {
      return problemResponse({
        type: "about:blank",
        title: "Service Unavailable",
        status: 503,
        detail: "Database is unavailable.",
      });
    }
  };
}
