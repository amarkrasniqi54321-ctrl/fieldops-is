export type User = { id: string; displayName: string; role: 'admin' | 'technician' };
export type Asset = { id: string; inventoryCode: string; name: string; location: string; description: string };
export type Technician = { id: string; displayName: string; activeTicketCount: number };
export type Ticket = {
  id: string; assetId: string; reporterId: string; title: string; description: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH'; category: 'MECHANICAL' | 'ELECTRICAL' | 'SOFTWARE' | 'OTHER';
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED'; assignedTechnicianIds: string[];
  createdAt: string; updatedAt: string;
};
type Page<T> = { items: T[]; total: number; page: number; pageSize: number };
type LoginResult = { accessToken: string; user: User };
type Problem = { detail?: string; title?: string };

export class ApiError extends Error {
  constructor(message: string, public readonly status?: number, public readonly uncertain = false) { super(message); }
}

export const API_BASE_URL = (process.env.EXPO_PUBLIC_API_BASE_URL || 'https://fieldops-is.onrender.com').replace(/\/$/, '');

export class FieldOpsApi {
  constructor(private readonly token?: string, private readonly baseUrl = API_BASE_URL, private readonly fetcher: typeof fetch = fetch) {}

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    const writing = Boolean(init?.method && init.method !== 'GET');
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    const timeout = new Promise<never>((_resolve, reject) => {
      timer = setTimeout(() => {
        controller.abort();
        reject(new Error('timeout'));
      }, 90_000);
    });
    try {
      return await Promise.race([timeout, (async () => {
        const response = await this.fetcher(`${this.baseUrl}${path}`, {
          ...init,
          signal: controller.signal,
          headers: {
            Accept: 'application/json',
            ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
            ...(this.token ? { Authorization: `Bearer ${this.token}` } : {}),
          },
        });
        if (!response.ok) {
          let problem: Problem | undefined;
          try { problem = await response.json() as Problem; } catch { /* Response may be empty. */ }
          const message = response.status === 401 ? 'Prijava je potekla. Prijavi se znova.'
            : response.status === 403 ? 'Za to dejanje nimaš dovoljenja.'
            : response.status === 404 ? 'Zapis ne obstaja ali do njega nimaš dostopa.'
            : response.status === 409 ? 'Stanje se je medtem spremenilo. Osveži podatke.'
            : response.status === 429 ? 'Preveč poskusov. Počakaj in poskusi znova.'
            : problem?.detail || 'Zahteva ni uspela. Poskusi znova.';
          throw new ApiError(message, response.status, writing && response.status >= 500);
        }
        try { return await response.json() as T; }
        catch { throw new ApiError('Strežnik je vrnil neveljaven odgovor. Preveri seznam pred ponovnim pošiljanjem.', response.status, writing); }
      })()]);
    } catch (reason) {
      if (reason instanceof ApiError) throw reason;
      throw new ApiError(controller.signal.aborted
        ? writing ? 'Strežnik se ni odzval. Pred ponovnim pošiljanjem preveri trenutno stanje.' : 'Strežnik se ni odzval. Poskusi znova.'
        : writing ? 'Povezava je prekinjena. Preveri seznam pred ponovnim pošiljanjem.' : 'Ni povezave s strežnikom. Preveri internetno povezavo.', undefined, writing);
    } finally { clearTimeout(timer!); }
  }

  login(email: string, password: string) {
    return this.request<LoginResult>('/api/auth/login', { method: 'POST', body: JSON.stringify({ email: email.trim(), password }) });
  }
  me() { return this.request<User>('/api/auth/me'); }
  assets(page = 1) { return this.request<Page<Asset>>(`/api/assets?page=${page}&pageSize=100`); }
  asset(id: string) { return this.request<Asset>(`/api/assets/${encodeURIComponent(id)}`); }
  tickets(page = 1) { return this.request<Page<Ticket>>(`/api/tickets?page=${page}&pageSize=100`); }
  ticket(id: string) { return this.request<Ticket>(`/api/tickets/${encodeURIComponent(id)}`); }
  technicians(page = 1) { return this.request<Page<Technician>>(`/api/technicians?page=${page}&pageSize=100`); }
  private async all<T>(read: (page: number) => Promise<Page<T>>): Promise<T[]> {
    const first = await read(1);
    const items = [...first.items];
    for (let page = 2; page <= Math.ceil(first.total / first.pageSize); page++) {
      const next = await read(page);
      if (next.items.length === 0) break;
      items.push(...next.items);
    }
    return items;
  }
  allAssets() { return this.all(page => this.assets(page)); }
  allTickets() { return this.all(page => this.tickets(page)); }
  allTechnicians() { return this.all(page => this.technicians(page)); }
  createTicket(input: { assetId: string; title: string; description: string; priority: Ticket['priority']; category: Ticket['category'] }) {
    return this.request<Ticket>('/api/tickets', { method: 'POST', body: JSON.stringify(input) });
  }
  updateTicket(id: string, input: { title: string; description: string; priority: Ticket['priority']; category: Ticket['category'] }) {
    return this.request<Ticket>(`/api/tickets/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(input) });
  }
  changeStatus(id: string, status: 'IN_PROGRESS' | 'RESOLVED') {
    return this.request<Ticket>(`/api/tickets/${encodeURIComponent(id)}/status-changes`, { method: 'POST', body: JSON.stringify({ status }) });
  }
  assignTechnician(id: string, technicianId: string) {
    return this.request<{ id: string }>(`/api/tickets/${encodeURIComponent(id)}/assignments`, { method: 'POST', body: JSON.stringify({ technicianId }) });
  }
}

export function qrAssetId(value: string): string | null {
  const id = value.trim();
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id) ? id.toLowerCase() : null;
}
