import { mockFieldOpsClient } from "./mock-client";
import { HttpFieldOpsClient } from "./http-client";

const useMockApi = process.env.NEXT_PUBLIC_USE_MOCK_API !== "false";

// Mock ostane privzet, dokler Lukove poti niso združene. Za integracijo nastavi
// NEXT_PUBLIC_USE_MOCK_API=false in po potrebi NEXT_PUBLIC_API_BASE_URL.
export const fieldOpsClient = useMockApi
  ? mockFieldOpsClient
  : new HttpFieldOpsClient(process.env.NEXT_PUBLIC_API_BASE_URL);

export type { FieldOpsClient } from "./client";
export { FieldOpsApiError, HttpFieldOpsClient } from "./http-client";
export type * from "./types";
