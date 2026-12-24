export type UserRole = "admin" | "technician";

export interface UserSummary {
  id: string;
  displayName: string;
  role: UserRole;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface LoginResult {
  accessToken: string;
  tokenType: "Bearer";
  expiresIn: 1800;
  user: UserSummary;
}

export interface Asset {
  id: string;
  inventoryCode: string;
  name: string;
  location: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface AssetCreate {
  inventoryCode: string;
  name: string;
  location: string;
  description?: string;
}

export type AssetUpdate = Partial<AssetCreate>;

export type TicketStatus = "OPEN" | "IN_PROGRESS" | "RESOLVED";
export type Priority = "LOW" | "MEDIUM" | "HIGH";
export type Category = "MECHANICAL" | "ELECTRICAL" | "SOFTWARE" | "OTHER";

export interface TicketSuggestion {
  title: string;
  priority: Priority;
  category: Category;
}

export interface Ticket {
  id: string;
  assetId: string;
  reporterId: string;
  title: string;
  description: string;
  priority: Priority;
  category: Category;
  status: TicketStatus;
  assignedTechnicianIds: string[];
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
}

export interface TicketCreate {
  assetId: string;
  title: string;
  description: string;
  priority?: Priority;
  category?: Category;
}

export interface TicketUpdate {
  title?: string;
  description?: string;
  priority?: Priority;
  category?: Category;
}

export interface Technician {
  id: string;
  displayName: string;
  activeTicketCount: number;
}

export interface AssignmentCreate {
  technicianId: string;
}

export interface AssignmentRecommendation {
  ticketId: string;
  technician: Technician;
  reason: string;
}

export interface Assignment {
  id: string;
  ticketId: string;
  technicianId: string;
  assignedById: string;
  assignedAt: string;
}

export interface StatusChange {
  status: "IN_PROGRESS" | "RESOLVED";
}

export type TicketEventType =
  | "CREATED"
  | "UPDATED"
  | "ASSIGNED"
  | "STATUS_CHANGED"
  | "DELETED";

export interface ChangeValue {
  old: string | null;
  new: string | null;
}

export interface TicketEvent {
  id: string;
  ticketId: string;
  actorId: string;
  eventType: TicketEventType;
  changes: Partial<
    Record<
      | "title"
      | "description"
      | "priority"
      | "category"
      | "status"
      | "technicianId"
      | "deletedAt",
      ChangeValue
    >
  >;
  createdAt: string;
}

export interface PageResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ProblemDetails {
  type: string;
  title: string;
  status: number;
  detail: string;
  instance?: string;
  errors?: Record<string, string[]>;
}

export interface TicketFilters {
  status?: TicketStatus;
  assetId?: string;
  page?: number;
  pageSize?: number;
}
