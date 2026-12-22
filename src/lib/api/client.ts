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
  TicketUpdate,
  Technician,
} from "./types";

export interface FieldOpsClient {
  login(input: LoginInput): Promise<LoginResult>;
  logout(): void;
  listAssets(): Promise<PageResult<Asset>>;
  createAsset(input: AssetCreate): Promise<Asset>;
  updateAsset(assetId: string, input: AssetUpdate): Promise<Asset>;
  deleteAsset(assetId: string): Promise<void>;
  listTickets(filters?: TicketFilters): Promise<PageResult<Ticket>>;
  createTicket(input: TicketCreate): Promise<Ticket>;
  getTicket(ticketId: string): Promise<Ticket>;
  updateTicket(ticketId: string, input: TicketUpdate): Promise<Ticket>;
  deleteTicket(ticketId: string): Promise<void>;
  listTicketEvents(ticketId: string): Promise<PageResult<TicketEvent>>;
  listTechnicians(): Promise<PageResult<Technician>>;
  assignTechnician(ticketId: string, input: AssignmentCreate): Promise<Assignment>;
  recommendAssignment(ticketId: string): Promise<AssignmentRecommendation>;
  confirmAssignment(ticketId: string, technicianId: string): Promise<Assignment>;
  changeTicketStatus(ticketId: string, input: StatusChange): Promise<Ticket>;
}
