import type { FieldOpsClient } from "./client";
import { z } from "zod";
import type {
  Assignment,
  AssignmentCreate,
  AssignmentRecommendation,
  Asset,
  AssetCreate,
  AssetUpdate,
  LoginInput,
  LoginResult,
  PageResult,
  ProblemDetails,
  StatusChange,
  Ticket,
  TicketCreate,
  TicketEvent,
  TicketFilters,
  TicketSuggestion,
  TicketUpdate,
  Technician,
} from "./types";

type FetchImplementation = typeof fetch;

const suggestionSchema = z.object({
  title: z.string().trim().min(3).max(120),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]),
  category: z.enum(["MECHANICAL", "ELECTRICAL", "SOFTWARE", "OTHER"]),
}).strict();

const trimTrailingSlash = (value: string) => value.replace(/\/$/, "");

const isProblemDetails = (value: unknown): value is ProblemDetails => {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<ProblemDetails>;
  return (
    typeof candidate.title === "string" &&
    typeof candidate.status === "number" &&
    typeof candidate.detail === "string"
  );
};

export class FieldOpsApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly problem?: ProblemDetails,
  ) {
    super(message);
    this.name = "FieldOpsApiError";
  }
}

export class HttpFieldOpsClient implements FieldOpsClient {
  private accessToken: string | null = null;
  private readonly baseUrl: string;

  constructor(
    baseUrl = "",
    private readonly fetchImplementation: FetchImplementation = (input, init) => fetch(input, init),
  ) {
    this.baseUrl = trimTrailingSlash(baseUrl);
  }

  async login(input: LoginInput): Promise<LoginResult> {
    const result = await this.request<LoginResult>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(input),
    }, false);
    this.accessToken = result.accessToken;
    return result;
  }

  logout(): void {
    this.accessToken = null;
  }

  listAssets(filters: { page?: number; pageSize?: number } = {}): Promise<PageResult<Asset>> {
    const query = new URLSearchParams({ page: String(filters.page ?? 1), pageSize: String(filters.pageSize ?? 20) });
    return this.request<PageResult<Asset>>(`/api/assets?${query.toString()}`);
  }

  createAsset(input: AssetCreate): Promise<Asset> {
    return this.request<Asset>("/api/assets", { method: "POST", body: JSON.stringify(input) });
  }

  updateAsset(assetId: string, input: AssetUpdate): Promise<Asset> {
    return this.request<Asset>(`/api/assets/${encodeURIComponent(assetId)}`, {
      method: "PATCH",
      body: JSON.stringify(input),
    });
  }

  deleteAsset(assetId: string): Promise<void> {
    return this.request<void>(`/api/assets/${encodeURIComponent(assetId)}`, { method: "DELETE" });
  }

  listTickets(filters: TicketFilters = {}): Promise<PageResult<Ticket>> {
    const query = new URLSearchParams({ page: String(filters.page ?? 1), pageSize: String(filters.pageSize ?? 20) });
    if (filters.status) query.set("status", filters.status);
    if (filters.assetId) query.set("assetId", filters.assetId);
    return this.request<PageResult<Ticket>>(`/api/tickets?${query.toString()}`);
  }

  createTicket(input: TicketCreate): Promise<Ticket> {
    return this.request<Ticket>("/api/tickets", { method: "POST", body: JSON.stringify(input) });
  }

  async suggestTicket(description: string): Promise<TicketSuggestion> {
    const response = await this.request<unknown>("/api/ai/ticket-suggestions", {
      method: "POST",
      body: JSON.stringify({ description }),
    });
    const result = suggestionSchema.safeParse(response);
    if (!result.success) throw new Error("Predlog ni veljaven. Prijavo lahko izpolniš ročno.");
    return result.data;
  }

  getTicket(ticketId: string): Promise<Ticket> {
    return this.request<Ticket>(`/api/tickets/${encodeURIComponent(ticketId)}`);
  }

  updateTicket(ticketId: string, input: TicketUpdate): Promise<Ticket> {
    return this.request<Ticket>(`/api/tickets/${encodeURIComponent(ticketId)}`, {
      method: "PATCH",
      body: JSON.stringify(input),
    });
  }

  deleteTicket(ticketId: string): Promise<void> {
    return this.request<void>(`/api/tickets/${encodeURIComponent(ticketId)}`, { method: "DELETE" });
  }

  listTicketEvents(ticketId: string, filters: { page?: number; pageSize?: number } = {}): Promise<PageResult<TicketEvent>> {
    const query = new URLSearchParams({ page: String(filters.page ?? 1), pageSize: String(filters.pageSize ?? 20) });
    return this.request<PageResult<TicketEvent>>(
      `/api/tickets/${encodeURIComponent(ticketId)}/events?${query.toString()}`,
    );
  }

  listTechnicians(filters: { page?: number; pageSize?: number } = {}): Promise<PageResult<Technician>> {
    const query = new URLSearchParams({ page: String(filters.page ?? 1), pageSize: String(filters.pageSize ?? 20) });
    return this.request<PageResult<Technician>>(`/api/technicians?${query.toString()}`);
  }

  assignTechnician(ticketId: string, input: AssignmentCreate): Promise<Assignment> {
    return this.request<Assignment>(`/api/tickets/${encodeURIComponent(ticketId)}/assignments`, {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  recommendAssignment(ticketId: string): Promise<AssignmentRecommendation> {
    return this.request<AssignmentRecommendation>("/api/agent/assignment-recommendations", {
      method: "POST", body: JSON.stringify({ ticketId }),
    });
  }

  confirmAssignment(ticketId: string, technicianId: string): Promise<Assignment> {
    return this.request<Assignment>("/api/agent/assignment-confirmations", {
      method: "POST", body: JSON.stringify({ ticketId, technicianId, confirmed: true }),
    });
  }

  changeTicketStatus(ticketId: string, input: StatusChange): Promise<Ticket> {
    return this.request<Ticket>(`/api/tickets/${encodeURIComponent(ticketId)}/status-changes`, {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  private async request<T>(path: string, init: RequestInit = {}, authenticated = true): Promise<T> {
    const headers = new Headers(init.headers);
    headers.set("Accept", "application/json");
    if (init.body) headers.set("Content-Type", "application/json");
    if (authenticated && this.accessToken) headers.set("Authorization", `Bearer ${this.accessToken}`);

    const response = await this.fetchImplementation(`${this.baseUrl}${path}`, { ...init, headers });
    if (!response.ok) {
      const payload = await this.readJson(response);
      const problem = isProblemDetails(payload) ? payload : undefined;
      throw new FieldOpsApiError(problem?.detail ?? `API je vrnil napako ${response.status}.`, response.status, problem);
    }

    if (response.status === 204) return undefined as T;
    return (await response.json()) as T;
  }

  private async readJson(response: Response): Promise<unknown> {
    try {
      return await response.json();
    } catch {
      return undefined;
    }
  }
}
