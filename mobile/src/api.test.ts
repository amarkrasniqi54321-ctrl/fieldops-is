import { describe, expect, it, vi } from 'vitest';
import { FieldOpsApi, qrAssetId } from './api';

const id = '123e4567-e89b-42d3-a456-426614174000';
const response = (body: unknown, status = 200) => ({ ok: status < 400, status, json: async () => body }) as Response;

describe('QR naprave', () => {
  it('sprejme samo UUID, ki ga pošlje GET asset', () => {
    expect(qrAssetId(`  ${id.toUpperCase()}  `)).toBe(id);
    expect(qrAssetId(`https://example.test/asset/${id}`)).toBeNull();
    expect(qrAssetId('neveljavna-koda')).toBeNull();
  });
});

describe('FieldOps API', () => {
  it('pošlje JWT v Authorization in pravilno sestavi pot opreme', async () => {
    const fetcher = vi.fn(async () => response({ id })) as unknown as typeof fetch;
    await new FieldOpsApi('secret', 'https://fieldops.test', fetcher).asset(id);
    expect(fetcher).toHaveBeenCalledWith(`https://fieldops.test/api/assets/${id}`, expect.objectContaining({ headers: expect.objectContaining({ Authorization: 'Bearer secret' }) }));
  });
  it('uporabi POST login brez žetona', async () => {
    const fetcher = vi.fn(async () => response({ accessToken: 'token' })) as unknown as typeof fetch;
    await new FieldOpsApi(undefined, 'https://fieldops.test', fetcher).login(' user@example.test ', 'pass');
    expect(fetcher).toHaveBeenCalledWith('https://fieldops.test/api/auth/login', expect.objectContaining({ method: 'POST', body: JSON.stringify({ email: 'user@example.test', password: 'pass' }) }));
  });
  it('vrne status za poteklo prijavo in strežniški problem za validacijo', async () => {
    const unauthorized = new FieldOpsApi('old', 'https://fieldops.test', async () => response({}, 401));
    await expect(unauthorized.me()).rejects.toMatchObject({ status: 401 });
    const invalid = new FieldOpsApi('token', 'https://fieldops.test', async () => response({ detail: 'Opis je prekratek.' }, 422));
    await expect(invalid.createTicket({ assetId: id, title: 'Test', description: 'Kratek opis', priority: 'LOW', category: 'OTHER' })).rejects.toThrow('Opis je prekratek.');
  });
  it('omrežno napako pri POST označi kot negotov izid, brez samodejnega ponavljanja', async () => {
    const fetcher = vi.fn(async () => { throw new Error('offline'); }) as unknown as typeof fetch;
    const api = new FieldOpsApi('token', 'https://fieldops.test', fetcher);
    await expect(api.changeStatus(id, 'IN_PROGRESS')).rejects.toMatchObject({ uncertain: true });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it('5xx pri pisanju zahteva osvežitev, tudi če strežnik vrne odgovor', async () => {
    const fetcher = vi.fn(async () => response({ detail: 'Storitev trenutno ni dosegljiva.' }, 503)) as unknown as typeof fetch;
    const api = new FieldOpsApi('token', 'https://fieldops.test', fetcher);
    await expect(api.createTicket({ assetId: id, title: 'Preizkus', description: 'Daljši opis napake', priority: 'LOW', category: 'OTHER' }))
      .rejects.toMatchObject({ status: 503, uncertain: true });
    expect(fetcher).toHaveBeenCalledTimes(1);
    await expect(api.asset(id)).rejects.toMatchObject({ status: 503, uncertain: false });
  });
  it('prebere vse strani dovoljenih prijav', async () => {
    const fetcher = vi.fn(async (url: string) => response(url.includes('page=1')
      ? { items: [{ id: 'one' }], total: 2, page: 1, pageSize: 1 }
      : { items: [{ id: 'two' }], total: 2, page: 2, pageSize: 1 })) as unknown as typeof fetch;
    const items = await new FieldOpsApi('token', 'https://fieldops.test', fetcher).allTickets();
    expect(items.map(item => item.id)).toEqual(['one', 'two']);
  });
  it('prebere tehnike in pošlje skrbniško dodelitev po pogodbi API', async () => {
    const fetcher = vi.fn(async () => response({ items: [], total: 0, page: 1, pageSize: 100 })) as unknown as typeof fetch;
    const api = new FieldOpsApi('jwt', 'https://fieldops.test', fetcher);
    await api.allTechnicians();
    await api.assignTechnician(id, id);
    expect(fetcher).toHaveBeenNthCalledWith(1, 'https://fieldops.test/api/technicians?page=1&pageSize=100', expect.objectContaining({ headers: expect.objectContaining({ Authorization: 'Bearer jwt' }) }));
    expect(fetcher).toHaveBeenNthCalledWith(2, `https://fieldops.test/api/tickets/${id}/assignments`, expect.objectContaining({ method: 'POST', body: JSON.stringify({ technicianId: id }) }));
  });
  it('osveži posamezno prijavo z JWT', async () => {
    const fetcher = vi.fn(async () => response({ id })) as unknown as typeof fetch;
    await new FieldOpsApi('jwt', 'https://fieldops.test', fetcher).ticket(id);
    expect(fetcher).toHaveBeenCalledWith(`https://fieldops.test/api/tickets/${id}`, expect.objectContaining({ headers: expect.objectContaining({ Authorization: 'Bearer jwt' }) }));
  });
  it('omeji čakanje na počasen strežnik in pri POST ohrani negotov izid', async () => {
    vi.useFakeTimers();
    try {
      const fetcher = vi.fn((_url: string, init?: RequestInit) => new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new Error('aborted')));
      })) as unknown as typeof fetch;
      const api = new FieldOpsApi('jwt', 'https://fieldops.test', fetcher);
      const read = expect(api.assets()).rejects.toMatchObject({ uncertain: false });
      const write = expect(api.changeStatus(id, 'IN_PROGRESS')).rejects.toMatchObject({ uncertain: true });
      await vi.advanceTimersByTimeAsync(90_000);
      await Promise.all([read, write]);
      expect(fetcher).toHaveBeenCalledTimes(2);
    } finally { vi.useRealTimers(); }
  });
  it('omejitev velja tudi med branjem telesa odgovora', async () => {
    vi.useFakeTimers();
    try {
      const fetcher = vi.fn(async () => ({ ok: true, status: 200, json: () => new Promise<never>(() => {}) }) as unknown as Response) as unknown as typeof fetch;
      const api = new FieldOpsApi('jwt', 'https://fieldops.test', fetcher);
      const read = expect(api.asset(id)).rejects.toMatchObject({ uncertain: false });
      const write = expect(api.changeStatus(id, 'IN_PROGRESS')).rejects.toMatchObject({ uncertain: true });
      await vi.advanceTimersByTimeAsync(90_000);
      await Promise.all([read, write]);
      expect(fetcher).toHaveBeenCalledTimes(2);
    } finally { vi.useRealTimers(); }
  });
});
