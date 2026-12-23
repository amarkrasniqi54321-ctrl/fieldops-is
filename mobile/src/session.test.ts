import { beforeEach, describe, expect, it, vi } from 'vitest';

const storage = vi.hoisted(() => new Map<string, string>());
const getItemAsync = vi.hoisted(() => vi.fn(async (key: string) => storage.get(key) ?? null));
const setItemAsync = vi.hoisted(() => vi.fn(async (key: string, value: string) => { storage.set(key, value); }));
const deleteItemAsync = vi.hoisted(() => vi.fn(async (key: string) => { storage.delete(key); }));

vi.mock('expo-secure-store', () => ({ getItemAsync, setItemAsync, deleteItemAsync }));

import { session, SessionRecoveryError } from './session';

const tokenKey = 'fieldops.accessToken';
const pendingKey = 'fieldops.logoutPending';

describe('session persistence', () => {
  beforeEach(() => {
    storage.clear();
    getItemAsync.mockReset().mockImplementation(async key => storage.get(key) ?? null);
    setItemAsync.mockReset().mockImplementation(async (key, value) => { storage.set(key, value); });
    deleteItemAsync.mockReset().mockImplementation(async key => { storage.delete(key); });
  });

  it('stores the token and removes it on logout', async () => {
    await session.save('old-token');
    await expect(session.read()).resolves.toBe('old-token');
    await session.clear();
    await expect(session.read()).resolves.toBeNull();
    expect(storage.has(tokenKey)).toBe(false);
    expect(storage.has(pendingKey)).toBe(false);
  });

  it('does not restore an old token after a failed logout and restart', async () => {
    await session.save('old-token');
    deleteItemAsync.mockRejectedValueOnce(new Error('SecureStore unavailable'));
    await expect(session.clear()).rejects.toThrow('SecureStore unavailable');
    expect(storage.get(tokenKey)).toBe('old-token');
    expect(storage.get(pendingKey)).toBe('1');

    // A new app instance reads the same secure storage; cleanup succeeds now.
    await expect(session.read()).resolves.toBeNull();
    expect(storage.has(tokenKey)).toBe(false);
    expect(storage.has(pendingKey)).toBe(false);
  });

  it('blocks restoration while token removal still fails on restart', async () => {
    await session.save('old-token');
    deleteItemAsync.mockImplementation(async key => {
      if (key === tokenKey) throw new Error('SecureStore unavailable');
      storage.delete(key);
    });
    await expect(session.clear()).rejects.toThrow('SecureStore unavailable');
    await expect(session.read()).rejects.toBeInstanceOf(SessionRecoveryError);
    expect(storage.get(tokenKey)).toBe('old-token');
    expect(storage.get(pendingKey)).toBe('1');
    expect(getItemAsync).not.toHaveBeenCalledWith(tokenKey);
  });

  it('keeps restoration blocked when the logout marker cannot be read', async () => {
    await session.save('old-token');
    getItemAsync.mockRejectedValueOnce(new Error('SecureStore unavailable'));
    await expect(session.read()).rejects.toBeInstanceOf(SessionRecoveryError);
    expect(getItemAsync).not.toHaveBeenCalledWith(tokenKey);
  });
});
