import type { FieldOpsClient } from "./client";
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
  UserSummary,
} from "./types";

const ADMIN_ID = "f159a116-9697-4441-b5f5-587dbf783aa6";
const TECHNICIAN_ID = "421b50a5-3e84-42f0-889a-2e098ca22a31";
const SECOND_TECHNICIAN_ID = "d9600c82-7a54-4ca5-93c6-610f55f9700f";

const technicianDirectory = [
  { id: TECHNICIAN_ID, displayName: "Tim Novak" },
  { id: SECOND_TECHNICIAN_ID, displayName: "Maja Zupan" },
];

const assets: Asset[] = [
  {
    id: "fc6e502f-3a89-414d-9831-667938c897c9",
    inventoryCode: "LAB-CEN-014",
    name: "Laboratorijska centrifuga",
    location: "Laboratorij 2.18",
    description: "Namizna centrifuga za vzorce.",
    createdAt: "2026-11-20T08:00:00.000Z",
    updatedAt: "2026-11-20T08:00:00.000Z",
  },
  {
    id: "25a477a6-a583-41c2-a9c0-715baea8d178",
    inventoryCode: "DEL-CNC-003",
    name: "CNC rezkalnik",
    location: "Delavnica A",
    description: "Triosni rezkalnik za prototipe.",
    createdAt: "2026-11-18T10:30:00.000Z",
    updatedAt: "2026-11-24T09:15:00.000Z",
  },
  {
    id: "7848b04f-8914-4bf4-9944-b9b531c12867",
    inventoryCode: "LAB-OSC-008",
    name: "Digitalni osciloskop",
    location: "Elektronski laboratorij",
    description: "Štirikanalni merilni osciloskop.",
    createdAt: "2026-11-15T12:00:00.000Z",
    updatedAt: "2026-11-15T12:00:00.000Z",
  },
];

const tickets: Ticket[] = [
  {
    id: "e6294585-e139-4578-9a0c-a29506cb2731",
    assetId: assets[0]!.id,
    reporterId: TECHNICIAN_ID,
    title: "Močne vibracije pri visokih obratih",
    description: "Naprava se pri hitrosti nad 8.000 RPM močno trese in se samodejno ustavi.",
    priority: "HIGH",
    category: "MECHANICAL",
    status: "IN_PROGRESS",
    assignedTechnicianIds: [TECHNICIAN_ID],
    createdAt: "2026-11-27T08:45:00.000Z",
    updatedAt: "2026-11-28T09:20:00.000Z",
    resolvedAt: null,
  },
  {
    id: "b74a52e8-d732-4638-92f0-dd89d5584d12",
    assetId: assets[1]!.id,
    reporterId: TECHNICIAN_ID,
    title: "Krmilnik ne zazna ničelne točke",
    description: "Po ponovnem zagonu se os X ne vrne v izhodiščni položaj in prikaže alarm.",
    priority: "HIGH",
    category: "ELECTRICAL",
    status: "OPEN",
    assignedTechnicianIds: [],
    createdAt: "2026-11-28T11:10:00.000Z",
    updatedAt: "2026-11-28T11:10:00.000Z",
    resolvedAt: null,
  },
  {
    id: "1f49e29c-5f98-4b86-a15d-13cf3512eada",
    assetId: assets[2]!.id,
    reporterId: TECHNICIAN_ID,
    title: "Posodobitev programske opreme ni uspela",
    description: "Namestitev različice 4.2 se ustavi pri preverjanju paketa in povrne staro različico.",
    priority: "MEDIUM",
    category: "SOFTWARE",
    status: "RESOLVED",
    assignedTechnicianIds: [TECHNICIAN_ID],
    createdAt: "2026-11-22T13:00:00.000Z",
    updatedAt: "2026-11-25T15:40:00.000Z",
    resolvedAt: "2026-11-25T15:40:00.000Z",
  },
];

const events: Record<string, TicketEvent[]> = {
  [tickets[0]!.id]: [
    {
      id: "8b925470-f11c-448a-b42e-7d7ab14167c9",
      ticketId: tickets[0]!.id,
      actorId: TECHNICIAN_ID,
      eventType: "CREATED",
      changes: {},
      createdAt: "2026-11-27T08:45:00.000Z",
    },
    {
      id: "da586086-94ea-4acc-8652-09dd72157d4e",
      ticketId: tickets[0]!.id,
      actorId: ADMIN_ID,
      eventType: "ASSIGNED",
      changes: { technicianId: { old: null, new: TECHNICIAN_ID } },
      createdAt: "2026-11-27T10:15:00.000Z",
    },
    {
      id: "de721a48-25a2-45ac-90f4-1053778427e2",
      ticketId: tickets[0]!.id,
      actorId: TECHNICIAN_ID,
      eventType: "STATUS_CHANGED",
      changes: { status: { old: "OPEN", new: "IN_PROGRESS" } },
      createdAt: "2026-11-28T09:20:00.000Z",
    },
  ],
};

const deletedTicketIds = new Set<string>();

const delay = (milliseconds = 180) =>
  new Promise<void>((resolve) => setTimeout(resolve, milliseconds));

const page = <T>(items: T[], pageNumber = 1, pageSize = 20): PageResult<T> => ({
  items: items.slice((pageNumber - 1) * pageSize, pageNumber * pageSize),
  total: items.length,
  page: pageNumber,
  pageSize,
});

const copy = <T>(value: T): T => structuredClone(value);

export class MockFieldOpsClient implements FieldOpsClient {
  private currentUser: UserSummary | null = null;

  async suggestTicket(): Promise<TicketSuggestion> {
    throw new Error("Predlog ni na voljo v vzorčnem načinu. Prijavo lahko izpolniš ročno.");
  }

  async login(input: LoginInput): Promise<LoginResult> {
    await delay();
    const normalizedEmail = input.email.trim().toLowerCase();
    const isAdmin = normalizedEmail === "admin@fieldops.local";
    const isTechnician = normalizedEmail === "tech@fieldops.local";

    if ((!isAdmin && !isTechnician) || input.password !== "demo") {
      throw new Error("Napačen e-poštni naslov ali geslo.");
    }

    const user: UserSummary = {
      id: isAdmin ? ADMIN_ID : TECHNICIAN_ID,
      displayName: isAdmin ? "Ana Kovač" : "Tim Novak",
      role: isAdmin ? "admin" : "technician",
    };
    this.currentUser = user;

    return {
      accessToken: `mock-${isAdmin ? "admin" : "technician"}-token`,
      tokenType: "Bearer",
      expiresIn: 1800,
      user,
    };
  }

  logout(): void {
    this.currentUser = null;
  }

  async listAssets(filters: { page?: number; pageSize?: number } = {}): Promise<PageResult<Asset>> {
    await delay();
    return page(assets.map(copy), filters.page, filters.pageSize);
  }

  async createAsset(input: AssetCreate): Promise<Asset> {
    await delay();
    const inventoryCode = input.inventoryCode.trim().toUpperCase();
    if (assets.some((asset) => asset.inventoryCode === inventoryCode)) {
      throw new Error("Inventarna oznaka že obstaja.");
    }
    const now = new Date().toISOString();
    const asset: Asset = {
      id: crypto.randomUUID(),
      inventoryCode,
      name: input.name.trim(),
      location: input.location.trim(),
      description: input.description?.trim() ?? "",
      createdAt: now,
      updatedAt: now,
    };
    assets.push(asset);
    assets.sort((left, right) => left.inventoryCode.localeCompare(right.inventoryCode, "sl"));
    return copy(asset);
  }

  async updateAsset(assetId: string, input: AssetUpdate): Promise<Asset> {
    await delay();
    const asset = assets.find((item) => item.id === assetId);
    if (!asset) throw new Error("Naprava ne obstaja.");
    const inventoryCode = input.inventoryCode?.trim().toUpperCase();
    if (inventoryCode && assets.some((item) => item.id !== assetId && item.inventoryCode === inventoryCode)) {
      throw new Error("Inventarna oznaka že obstaja.");
    }
    Object.assign(asset, {
      ...(inventoryCode ? { inventoryCode } : {}),
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.location !== undefined ? { location: input.location.trim() } : {}),
      ...(input.description !== undefined ? { description: input.description.trim() } : {}),
      updatedAt: new Date().toISOString(),
    });
    assets.sort((left, right) => left.inventoryCode.localeCompare(right.inventoryCode, "sl"));
    return copy(asset);
  }

  async deleteAsset(assetId: string): Promise<void> {
    await delay();
    const index = assets.findIndex((asset) => asset.id === assetId);
    if (index < 0) throw new Error("Naprava ne obstaja.");
    if (tickets.some((ticket) => ticket.assetId === assetId)) {
      throw new Error("Naprave s povezanimi prijavami ni mogoče izbrisati.");
    }
    assets.splice(index, 1);
  }

  async listTickets(filters: TicketFilters = {}): Promise<PageResult<Ticket>> {
    await delay();
    const filtered = tickets.filter(
      (ticket) =>
        !deletedTicketIds.has(ticket.id) &&
        (!filters.status || ticket.status === filters.status) &&
        (!filters.assetId || ticket.assetId === filters.assetId),
    );
    return page(filtered.map(copy), filters.page, filters.pageSize);
  }

  async createTicket(input: TicketCreate): Promise<Ticket> {
    await delay();
    if (this.currentUser?.role !== "technician") throw new Error("Samo tehnik lahko prijavi okvaro.");
    if (!assets.some((asset) => asset.id === input.assetId)) throw new Error("Izbrana naprava ne obstaja.");
    const now = new Date().toISOString();
    const ticket: Ticket = {
      id: crypto.randomUUID(),
      assetId: input.assetId,
      reporterId: this.currentUser.id,
      title: input.title.trim(),
      description: input.description.trim(),
      priority: input.priority ?? "MEDIUM",
      category: input.category ?? "OTHER",
      status: "OPEN",
      assignedTechnicianIds: [],
      createdAt: now,
      updatedAt: now,
      resolvedAt: null,
    };
    tickets.unshift(ticket);
    events[ticket.id] = [{
      id: crypto.randomUUID(),
      ticketId: ticket.id,
      actorId: this.currentUser.id,
      eventType: "CREATED",
      changes: {},
      createdAt: now,
    }];
    return copy(ticket);
  }

  async getTicket(ticketId: string): Promise<Ticket> {
    await delay();
    const ticket = tickets.find((item) => item.id === ticketId && !deletedTicketIds.has(item.id));
    if (!ticket) {
      throw new Error("Prijava ne obstaja ali do nje nimaš dostopa.");
    }
    return copy(ticket);
  }

  async updateTicket(ticketId: string, input: TicketUpdate): Promise<Ticket> {
    await delay();
    const ticket = tickets.find((item) => item.id === ticketId && !deletedTicketIds.has(item.id));
    if (!ticket) throw new Error("Prijava ne obstaja ali do nje nimaš dostopa.");
    if (ticket.status !== "OPEN") throw new Error("Urejati je mogoče samo odprto prijavo.");
    const mayEdit = this.currentUser?.role === "admin" || this.currentUser?.id === ticket.reporterId;
    if (!mayEdit) throw new Error("Za urejanje te prijave nimaš dovoljenja.");

    const changes: TicketEvent["changes"] = {};
    const setChange = (field: "title" | "description" | "priority" | "category", next: string | undefined) => {
      if (next === undefined) return;
      const normalized = field === "title" || field === "description" ? next.trim() : next;
      if (ticket[field] !== normalized) {
        changes[field] = { old: ticket[field], new: normalized };
        Object.assign(ticket, { [field]: normalized });
      }
    };
    setChange("title", input.title);
    setChange("description", input.description);
    setChange("priority", input.priority);
    setChange("category", input.category);
    ticket.updatedAt = new Date().toISOString();
    events[ticket.id] = [...(events[ticket.id] ?? []), {
      id: crypto.randomUUID(),
      ticketId: ticket.id,
      actorId: this.currentUser?.id ?? TECHNICIAN_ID,
      eventType: "UPDATED",
      changes,
      createdAt: ticket.updatedAt,
    }];
    return copy(ticket);
  }

  async deleteTicket(ticketId: string): Promise<void> {
    await delay();
    const ticket = tickets.find((item) => item.id === ticketId && !deletedTicketIds.has(item.id));
    if (!ticket) throw new Error("Prijava ne obstaja ali do nje nimaš dostopa.");
    if (this.currentUser?.role !== "admin") throw new Error("Samo skrbnik lahko umakne prijavo.");
    if (ticket.status !== "OPEN" || ticket.assignedTechnicianIds.length > 0) {
      throw new Error("Umakniti je mogoče samo odprto prijavo brez dodelitev.");
    }
    deletedTicketIds.add(ticket.id);
    const now = new Date().toISOString();
    events[ticket.id] = [...(events[ticket.id] ?? []), {
      id: crypto.randomUUID(),
      ticketId: ticket.id,
      actorId: this.currentUser.id,
      eventType: "DELETED",
      changes: { deletedAt: { old: null, new: now } },
      createdAt: now,
    }];
  }

  async listTicketEvents(ticketId: string, filters: { page?: number; pageSize?: number } = {}): Promise<PageResult<TicketEvent>> {
    await delay();
    return page((events[ticketId] ?? []).map(copy), filters.page, filters.pageSize);
  }

  async listTechnicians(filters: { page?: number; pageSize?: number } = {}): Promise<PageResult<Technician>> {
    await delay();
    if (this.currentUser?.role !== "admin") throw new Error("Samo skrbnik lahko pregleda tehnike.");
    const items = technicianDirectory
      .map((technician) => ({
        ...technician,
        activeTicketCount: tickets.filter(
          (ticket) =>
            !deletedTicketIds.has(ticket.id) &&
            ticket.status !== "RESOLVED" &&
            ticket.assignedTechnicianIds.includes(technician.id),
        ).length,
      }))
      .sort((left, right) => left.activeTicketCount - right.activeTicketCount || left.id.localeCompare(right.id));
    return page(items.map(copy), filters.page, filters.pageSize);
  }

  async assignTechnician(ticketId: string, input: AssignmentCreate): Promise<Assignment> {
    await delay();
    if (this.currentUser?.role !== "admin") throw new Error("Samo skrbnik lahko dodeli tehnika.");
    const ticket = tickets.find((item) => item.id === ticketId && !deletedTicketIds.has(item.id));
    if (!ticket) throw new Error("Prijava ne obstaja ali do nje nimaš dostopa.");
    if (ticket.status === "RESOLVED") throw new Error("Zaključeni prijavi ni mogoče dodati dodelitve.");
    if (!technicianDirectory.some((technician) => technician.id === input.technicianId)) {
      throw new Error("Izbrani tehnik ni aktiven.");
    }
    if (ticket.assignedTechnicianIds.includes(input.technicianId)) {
      throw new Error("Tehnik je tej prijavi že dodeljen.");
    }

    const assignedAt = new Date().toISOString();
    ticket.assignedTechnicianIds.push(input.technicianId);
    ticket.updatedAt = assignedAt;
    events[ticket.id] = [...(events[ticket.id] ?? []), {
      id: crypto.randomUUID(),
      ticketId: ticket.id,
      actorId: this.currentUser.id,
      eventType: "ASSIGNED",
      changes: { technicianId: { old: null, new: input.technicianId } },
      createdAt: assignedAt,
    }];
    return {
      id: crypto.randomUUID(),
      ticketId: ticket.id,
      technicianId: input.technicianId,
      assignedById: this.currentUser.id,
      assignedAt,
    };
  }

  async recommendAssignment(ticketId: string): Promise<AssignmentRecommendation> {
    if (this.currentUser?.role !== "admin") throw new Error("Samo skrbnik lahko pridobi predlog.");
    const ticket = await this.getTicket(ticketId);
    if (ticket.status === "RESOLVED") throw new Error("Prijava je zaključena.");
    const technicians = (await this.listTechnicians()).items
      .filter((item) => !ticket.assignedTechnicianIds.includes(item.id))
      .sort((a, b) => a.activeTicketCount - b.activeTicketCount || a.id.localeCompare(b.id));
    const technician = technicians[0];
    if (!technician) throw new Error("Ni razpoložljivega tehnika.");
    return { ticketId, technician, reason: "Tehnik ima najmanj aktivnih prijav." };
  }

  confirmAssignment(ticketId: string, technicianId: string): Promise<Assignment> {
    return this.assignTechnician(ticketId, { technicianId });
  }

  async changeTicketStatus(ticketId: string, input: StatusChange): Promise<Ticket> {
    await delay();
    const ticket = tickets.find((item) => item.id === ticketId && !deletedTicketIds.has(item.id));
    if (!ticket) throw new Error("Prijava ne obstaja ali do nje nimaš dostopa.");
    if (this.currentUser?.role !== "technician" || !ticket.assignedTechnicianIds.includes(this.currentUser.id)) {
      throw new Error("Status lahko spremeni samo dodeljeni tehnik.");
    }
    const expectedStatus = ticket.status === "OPEN"
      ? "IN_PROGRESS"
      : ticket.status === "IN_PROGRESS"
        ? "RESOLVED"
        : null;
    if (input.status !== expectedStatus) throw new Error("Ta prehod statusa ni dovoljen.");

    const previousStatus = ticket.status;
    const changedAt = new Date().toISOString();
    ticket.status = input.status;
    ticket.updatedAt = changedAt;
    ticket.resolvedAt = input.status === "RESOLVED" ? changedAt : null;
    events[ticket.id] = [...(events[ticket.id] ?? []), {
      id: crypto.randomUUID(),
      ticketId: ticket.id,
      actorId: this.currentUser.id,
      eventType: "STATUS_CHANGED",
      changes: { status: { old: previousStatus, new: input.status } },
      createdAt: changedAt,
    }];
    return copy(ticket);
  }
}

export const mockFieldOpsClient = new MockFieldOpsClient();
export const mockAssets = assets;
export const mockTickets = tickets;
