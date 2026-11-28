import type {
  Asset,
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
  listTickets(filters?: TicketFilters): Promise<PageResult<Ticket>>;
  getTicket(ticketId: string): Promise<Ticket>;
  listTicketEvents(ticketId: string): Promise<PageResult<TicketEvent>>;
}
