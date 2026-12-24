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
  StatusChange,
  Ticket,
  TicketCreate,
  TicketEvent,
  TicketFilters,
  TicketSuggestion,
  TicketUpdate,
  Technician,
} from "./types";

export interface FieldOpsClient {
  login(input: LoginInput): Promise<LoginResult>;
  logout(): void;
  listAssets(filters?: { page?: number; pageSize?: number }): Promise<PageResult<Asset>>;
  createAsset(input: AssetCreate): Promise<Asset>;
  updateAsset(assetId: string, input: AssetUpdate): Promise<Asset>;
  deleteAsset(assetId: string): Promise<void>;
  listTickets(filters?: TicketFilters): Promise<PageResult<Ticket>>;
  createTicket(input: TicketCreate): Promise<Ticket>;
  suggestTicket(description: string): Promise<TicketSuggestion>;
  getTicket(ticketId: string): Promise<Ticket>;
  updateTicket(ticketId: string, input: TicketUpdate): Promise<Ticket>;
  deleteTicket(ticketId: string): Promise<void>;
  listTicketEvents(ticketId: string, filters?: { page?: number; pageSize?: number }): Promise<PageResult<TicketEvent>>;
  listTechnicians(filters?: { page?: number; pageSize?: number }): Promise<PageResult<Technician>>;
  assignTechnician(ticketId: string, input: AssignmentCreate): Promise<Assignment>;
  recommendAssignment(ticketId: string): Promise<AssignmentRecommendation>;
  confirmAssignment(ticketId: string, technicianId: string): Promise<Assignment>;
  changeTicketStatus(ticketId: string, input: StatusChange): Promise<Ticket>;
}
