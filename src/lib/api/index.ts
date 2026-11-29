import { mockFieldOpsClient } from "./mock-client";
import { HttpFieldOpsClient } from "./http-client";

export const useMockApi = process.env.NEXT_PUBLIC_USE_MOCK_API === "true";

export const fieldOpsClient = useMockApi
  ? mockFieldOpsClient
  : new HttpFieldOpsClient(process.env.NEXT_PUBLIC_API_BASE_URL);

export type { FieldOpsClient } from "./client";
export { FieldOpsApiError, HttpFieldOpsClient } from "./http-client";
export type * from "./types";
