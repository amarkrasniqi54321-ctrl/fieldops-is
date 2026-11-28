import type {
  Asset,
  AssetCreate,
  AssetUpdate,
  LoginInput,
  LoginResult,
  PageResult,
  Ticket,
  TicketEvent,
  TicketFilters,
} from "./types";

export interface FieldOpsClient {
  login(input: LoginInput): Promise<LoginResult>;
  logout(): void;
  listAssets(): Promise<PageResult<Asset>>;
  createAsset(input: AssetCreate): Promise<Asset>;
  updateAsset(assetId: string, input: AssetUpdate): Promise<Asset>;
  deleteAsset(assetId: string): Promise<void>;
  listTickets(filters?: TicketFilters): Promise<PageResult<Ticket>>;
  getTicket(ticketId: string): Promise<Ticket>;
  listTicketEvents(ticketId: string): Promise<PageResult<TicketEvent>>;
}
