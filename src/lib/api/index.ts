import { mockFieldOpsClient } from "./mock-client";

// The web shell intentionally uses a contract-compatible mock until Luka's
// backend endpoints are merged. Replacing this export is the integration seam.
export const fieldOpsClient = mockFieldOpsClient;

export type { FieldOpsClient } from "./client";
export type * from "./types";
