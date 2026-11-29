// Local manual smoke test, outside mock Playwright suite and outside CI.
// Run only on a fresh isolated Compose project. No production writes or secrets.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { chromium, expect } from '@playwright/test';

const port = Number(process.env.FIELDOPS_WEB_PORT ?? '3000');
assert(Number.isInteger(port) && port > 0 && port < 65536, 'Invalid local port');
assert.equal(process.env.FIELDOPS_MIDTERM_SMOKE, 'isolated-local', 'Explicit local test opt-in required');
const base = `http://127.0.0.1:${port}`;
const passwords = [process.env.SEED_ADMIN_PASSWORD, process.env.SEED_TECH1_PASSWORD, process.env.SEED_TECH2_PASSWORD];
assert(passwords.every(p => p && p.length >= 12) && new Set(passwords).size === 3, 'Local demo passwords required');
const suffix = randomUUID().slice(0, 8).toUpperCase();
let stage = 'health';
let browser;

async function api(path, status, token, method = 'GET', body) {
  const headers = { Accept: 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const response = await fetch(`${base}${path}`, {
    method, headers, body: body === undefined ? undefined : JSON.stringify(body),
    redirect: 'error', signal: AbortSignal.timeout(15000),
  });
  assert.equal(response.status, status, `${method} ${path}`);
  if (status === 204) return undefined;
  if (status >= 400) assert.match(response.headers.get('content-type') ?? '', /application\/problem\+json/);
  return response.json();
}

async function action(page, method, path, status, click) {
  const [response] = await Promise.all([
    page.waitForResponse(r => r.url() === `${base}${path}` && r.request().method() === method),
    click(),
  ]);
  assert.equal(response.status(), status, `${method} ${path}`);
  return status === 204 ? undefined : response.json();
}

async function login(email, password, role) {
  const context = await browser.newContext({ baseURL: base });
  const page = await context.newPage();
  await page.goto('/login');
  await expect(page.getByRole('heading', { name: 'Prijava v FieldOps' })).toBeVisible();
  await expect(page.getByText('Trenutno je priklopljen mock odjemalec.', { exact: false })).toHaveCount(0);
  await page.getByLabel('E-poštni naslov').fill(email);
  await page.getByLabel('Geslo').fill(password);
  const result = await action(page, 'POST', '/api/auth/login', 200, () => page.getByRole('button', { name: 'Prijava', exact: true }).click());
  assert.equal(result.user.role, role);
  assert(result.accessToken);
  assert.equal((await api('/api/auth/me', 200, result.accessToken)).role, role);
  await expect(page).toHaveURL(/\/dashboard$/);
  return { page, token: result.accessToken, userId: result.user.id };
}

async function tickets(page) {
  // Use client-side navigation; the MVP keeps the token in memory.
  await page.getByRole('link', { name: 'Pregled', exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await page.getByRole('link', { name: 'Prijave', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Prijave okvar' })).toBeVisible();
}
const ticketLink = (page, title) => page.getByRole('link').filter({ hasText: title });
async function createTicket(page, title) {
  await tickets(page);
  await page.getByRole('link', { name: '+ Nova prijava' }).click();
  await page.getByLabel('Naslov').fill(title);
  await page.getByLabel('Opis težave').fill('Lokalni integracijski preizkus okvare naprave.');
  await page.getByLabel('Prioriteta').selectOption('HIGH');
  const result = await action(page, 'POST', '/api/tickets', 201, () => page.getByRole('button', { name: 'Oddaj prijavo' }).click());
  await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
  return result;
}

try {
  assert.equal((await api('/health', 200)).status, 'ok');
  await api('/api/assets', 401);
  browser = await chromium.launch({ ...(process.env.PLAYWRIGHT_CHANNEL ? { channel: process.env.PLAYWRIGHT_CHANNEL } : {}) });
  stage = 'M1: actual login and role checks';
  const admin = await login('admin@fieldops.test', passwords[0], 'admin');
  const tech1 = await login('tehnik1@fieldops.test', passwords[1], 'technician');
  const tech2 = await login('tehnik2@fieldops.test', passwords[2], 'technician');
  console.log('PASS M1: real HTTP login and current user for both roles; logout verified at end.');

  stage = 'M2: asset CRUD and forbidden technician write';
  const a = admin.page;
  const code = `MD-${suffix}`;
  await a.getByRole('link', { name: 'Oprema', exact: true }).click();
  await a.getByRole('button', { name: '+ Nova naprava' }).click();
  await a.getByLabel('Inventarna oznaka').fill(code);
  await a.getByLabel('Ime naprave').fill('Midterm merilnik');
  await a.getByLabel('Lokacija').fill('Testni laboratorij');
  await a.getByLabel('Opis').fill('Začasna lokalna demonstracijska naprava.');
  const asset = await action(a, 'POST', '/api/assets', 201, () => a.getByRole('button', { name: 'Dodaj napravo' }).click());
  const card = a.getByRole('article').filter({ hasText: code });
  await expect(card).toBeVisible();
  assert.equal((await api(`/api/assets/${asset.id}`, 200, tech1.token)).inventoryCode, code);
  await api(`/api/assets/${asset.id}`, 403, tech1.token, 'PATCH', { name: 'Prepovedana sprememba' });
  await card.getByRole('button', { name: 'Uredi' }).click();
  await a.getByLabel('Lokacija').fill('Posodobljen laboratorij');
  await action(a, 'PATCH', `/api/assets/${asset.id}`, 200, () => a.getByRole('button', { name: 'Shrani spremembe' }).click());
  await expect(card).toContainText('Posodobljen laboratorij');
  a.once('dialog', d => d.accept());
  await action(a, 'DELETE', `/api/assets/${asset.id}`, 204, () => card.getByRole('button', { name: 'Izbriši' }).click());
  await expect(card).toHaveCount(0);
  await api(`/api/assets/${asset.id}`, 404, admin.token);
  await tech1.page.getByRole('link', { name: 'Oprema', exact: true }).click();
  await expect(tech1.page.getByRole('heading', { name: 'Oprema' })).toBeVisible();
  await expect(tech1.page.getByRole('button', { name: '+ Nova naprava' })).toHaveCount(0);
  console.log('PASS M2: create/read/update/delete and server-side 403.');

  stage = 'M3: ticket creation and edit';
  const title = `Midterm okvara ${suffix}`;
  const updated = `${title} popravljena`;
  const ticket = await createTicket(tech1.page, title);
  assert.equal(ticket.reporterId, tech1.userId);
  await tech1.page.getByRole('button', { name: 'Uredi prijavo' }).click();
  await tech1.page.getByLabel('Naslov').fill(updated);
  await action(tech1.page, 'PATCH', `/api/tickets/${ticket.id}`, 200, () => tech1.page.getByRole('button', { name: 'Shrani prijavo' }).click());
  await expect(tech1.page.getByRole('heading', { name: updated, exact: true })).toBeVisible();
  const disposableTitle = `Midterm umik ${suffix}`;
  const disposable = await createTicket(tech1.page, disposableTitle);
  console.log('PASS M3: creation and update; withdrawal verified below.');

  stage = 'M4: visibility and status filter';
  await api(`/api/tickets/${ticket.id}`, 404, tech2.token);
  await api(`/api/tickets/${ticket.id}`, 403, tech2.token, 'PATCH', { title: 'Prepovedan popravek' });
  await tickets(tech2.page);
  // Wait for the loaded list before asserting absence.
  await expect(ticketLink(tech2.page, 'Nizek tlak')).toBeVisible();
  await expect(ticketLink(tech2.page, updated)).toHaveCount(0);
  await tickets(a);
  await expect(ticketLink(a, updated)).toBeVisible();
  await a.getByRole('button', { name: 'Rešene', exact: true }).click();
  await expect(ticketLink(a, updated)).toHaveCount(0);
  await a.getByRole('button', { name: 'Odprte', exact: true }).click();
  await expect(ticketLink(a, updated)).toBeVisible();
  const filtered = await api('/api/tickets?status=OPEN&page=1&pageSize=1', 200, admin.token);
  assert.equal(filtered.items.length, 1);
  assert(filtered.items.every(item => item.status === 'OPEN'));
  console.log('PASS M4: admin visibility, foreign-ticket restriction, filtering and pagination.');

  stage = 'M3: administrator withdrawal';
  await ticketLink(a, disposableTitle).click();
  await expect(a.getByRole('heading', { name: disposableTitle, exact: true })).toBeVisible();
  a.once('dialog', d => d.accept());
  await action(a, 'DELETE', `/api/tickets/${disposable.id}`, 204, () => a.getByRole('button', { name: 'Umakni prijavo' }).click());
  await api(`/api/tickets/${disposable.id}`, 404, admin.token);
  const removedEvents = await api(`/api/tickets/${disposable.id}/events`, 200, admin.token);
  assert(removedEvents.items.some(event => event.eventType === 'DELETED'));
  await expect(a.getByRole('heading', { name: 'Prijave okvar' })).toBeVisible();
  console.log('PASS M3: withdrawal and retained history.');

  stage = 'M5: administrator assignment';
  await ticketLink(a, updated).click();
  await a.getByLabel('Tehnik za dodelitev').selectOption(tech2.userId);
  await action(a, 'POST', `/api/tickets/${ticket.id}/assignments`, 201, () => a.getByRole('button', { name: 'Dodeli tehnika' }).click());
  await expect(a.getByRole('status')).toContainText('Dodelitev je dodana.');
  await expect(a.getByRole('button', { name: 'Začni obravnavo' })).toHaveCount(0);
  await api(`/api/tickets/${ticket.id}/assignments`, 409, admin.token, 'POST', { technicianId: tech2.userId });
  await api(`/api/tickets/${ticket.id}/status-changes`, 403, tech1.token, 'POST', { status: 'IN_PROGRESS' });
  console.log('PASS M5: assignment, duplicate rejection and server-side authorization.');

  stage = 'M6: assigned technician status changes';
  const t = tech2.page;
  await tickets(t);
  await ticketLink(t, updated).click();
  await action(t, 'POST', `/api/tickets/${ticket.id}/status-changes`, 200, () => t.getByRole('button', { name: 'Začni obravnavo' }).click());
  await expect(t.getByRole('status')).toContainText('Obravnava se je začela.');
  await action(t, 'POST', `/api/tickets/${ticket.id}/status-changes`, 200, () => t.getByRole('button', { name: 'Zaključi prijavo' }).click());
  await expect(t.getByRole('status')).toContainText('Prijava je zaključena.');
  const resolved = await api(`/api/tickets/${ticket.id}`, 200, tech2.token);
  assert.equal(resolved.status, 'RESOLVED');
  assert(resolved.resolvedAt);
  console.log('PASS M6: OPEN → IN_PROGRESS → RESOLVED.');

  stage = 'M7: actual persisted event history';
  await expect(t.getByRole('heading', { name: 'Časovnica' })).toBeVisible();
  await expect(t.getByText('Status spremenjen', { exact: true })).toHaveCount(2);
  const events = await api(`/api/tickets/${ticket.id}/events`, 200, admin.token);
  assert.deepEqual(events.items.map(event => event.eventType), ['CREATED', 'UPDATED', 'ASSIGNED', 'STATUS_CHANGED', 'STATUS_CHANGED']);
  console.log('PASS M7: five persisted events in chronological order.');

  stage = 'M1: logout and protected navigation';
  await t.getByRole('button', { name: 'Odjava' }).click();
  await expect(t).toHaveURL(/\/login$/);
  await t.goto('/dashboard');
  await expect(t).toHaveURL(/\/login$/);
  console.log('PASS: M1–M7 local browser/API smoke completed. No mock routes used.');
} catch (error) {
  // Never print browser request bodies, passwords, bearer tokens or traces.
  console.error(`FAIL at ${stage} (${error instanceof Error ? error.name : 'unknown error'}). Investigate locally; do not publish secrets.`);
  process.exitCode = 1;
} finally {
  await browser?.close();
}
