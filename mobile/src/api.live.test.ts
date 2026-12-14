import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FieldOpsApi, qrAssetId, User } from './api';

const live = process.env.FIELDOPS_LIVE === '1';
const baseUrl = process.env.FIELDOPS_LIVE_API_BASE_URL || 'https://fieldops-is.onrender.com';

type Account = { email: string; password: string; role: User['role']; token?: string; user?: User };

function demoAccounts(): Account[] {
  const path = process.env.FIELDOPS_LIVE_CREDENTIALS_FILE;
  if (!path) throw new Error('FIELDOPS_LIVE_CREDENTIALS_FILE is required');
  const lines = readFileSync(path, 'utf8').split(/\r?\n/);
  const accounts: Account[] = [];
  for (let index = 0; index < lines.length; index++) {
    const email = lines[index].match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0];
    if (!email) continue;
    const line = lines.slice(index + 1, index + 5).find(value => /^\s*(password|geslo)\s*:/i.test(value));
    if (!line) throw new Error('Missing password in private credentials file');
    accounts.push({ email, password: line.replace(/^\s*(password|geslo)\s*:\s*/i, '').trim(), role: accounts.length === 0 ? 'admin' : 'technician' });
  }
  if (accounts.length !== 3) throw new Error('Expected three demo accounts');
  return accounts;
}

const accounts = live ? demoAccounts() : [];
const client = (token?: string) => new FieldOpsApi(token, baseUrl);

describe.skipIf(!live)('public API through the Android client', () => {
  it('authenticates all three users and verifies JWT, roles and visible data', async () => {
    for (const account of accounts) {
      const login = await client().login(account.email, account.password);
      account.token = login.accessToken;
      account.user = login.user;
      expect(login.user.role).toBe(account.role);
      expect(await client(login.accessToken).me()).toEqual(login.user);
      const assets = await client(login.accessToken).allAssets();
      expect(assets.length).toBeGreaterThan(0);
      expect(qrAssetId(assets[0].id)).toBe(assets[0].id);
      expect((await client(login.accessToken).asset(assets[0].id)).id).toBe(assets[0].id);
      expect((await client(login.accessToken).allTickets()).length).toBeGreaterThan(0);
    }
    expect((await client(accounts[0].token).allTickets()).length)
      .toBeGreaterThanOrEqual((await client(accounts[1].token).allTickets()).length);
    await expect(client().me()).rejects.toMatchObject({ status: 401 });
    await expect(client('invalid.token.value').me()).rejects.toMatchObject({ status: 401 });
    expect((await client(accounts[0].token).allTechnicians()).length).toBe(2);
    await expect(client(accounts[1].token).allTechnicians()).rejects.toMatchObject({ status: 403 });
  }, 120_000);

  it.skipIf(process.env.FIELDOPS_LIVE_WRITES !== '1')('creates, assigns and resolves a dedicated demo ticket with server side role checks', async () => {
    const [admin, tech1, tech2] = accounts;
    const asset = (await client(tech1.token).allAssets())[0];
    const title = `Mobilni preizkus ${new Date().toISOString().slice(0, 16)}`;
    const input = { assetId: asset.id, title, description: 'Preizkus mobilnega odjemalca in dodelitve na javnem API.', priority: 'LOW' as const, category: 'OTHER' as const };
    await expect(client(admin.token).createTicket(input)).rejects.toMatchObject({ status: 403 });
    const created = await client(tech1.token).createTicket(input);
    console.log(`Dedicated live test ticket: ${created.id}`);
    expect(created.status).toBe('OPEN');
    expect(created.reporterId).toBe(tech1.user?.id);
    await expect(client(tech1.token).assignTechnician(created.id, tech2.user!.id)).rejects.toMatchObject({ status: 403 });
    await expect(client(admin.token).changeStatus(created.id, 'IN_PROGRESS')).rejects.toMatchObject({ status: 403 });
    await expect(client(tech2.token).changeStatus(created.id, 'IN_PROGRESS')).rejects.toMatchObject({ status: 403 });
    await client(admin.token).assignTechnician(created.id, tech2.user!.id);
    const assigned = await client(admin.token).ticket(created.id);
    expect(assigned.assignedTechnicianIds).toContain(tech2.user!.id);
    await expect(client(admin.token).assignTechnician(created.id, tech2.user!.id)).rejects.toMatchObject({ status: 409 });
    expect((await client(tech2.token).allTickets()).some(item => item.id === created.id)).toBe(true);
    const started = await client(tech2.token).changeStatus(created.id, 'IN_PROGRESS');
    expect(started.status).toBe('IN_PROGRESS');
    const resolved = await client(tech2.token).changeStatus(created.id, 'RESOLVED');
    expect(resolved.status).toBe('RESOLVED');
    await expect(client(tech2.token).changeStatus(created.id, 'RESOLVED')).rejects.toMatchObject({ status: 409 });
    expect((await client(admin.token).ticket(created.id)).status).toBe('RESOLVED');
  }, 120_000);
});
