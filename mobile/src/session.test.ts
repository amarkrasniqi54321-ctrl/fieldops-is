import { beforeEach, describe, expect, it, vi } from 'vitest';

const deleteItemAsync = vi.hoisted(() => vi.fn());
vi.mock('expo-secure-store', () => ({
  deleteItemAsync,
  getItemAsync: vi.fn(),
  setItemAsync: vi.fn(),
}));

import { session } from './session';

describe('odstranitev žetona', () => {
  beforeEach(() => deleteItemAsync.mockReset());

  it('po napaki omogoči resničen ponovni poskus odstranitve', async () => {
    deleteItemAsync.mockRejectedValueOnce(new Error('SecureStore unavailable')).mockResolvedValueOnce(undefined);
    await expect(session.clear()).rejects.toThrow('SecureStore unavailable');
    await expect(session.clear()).resolves.toBeUndefined();
    expect(deleteItemAsync).toHaveBeenCalledTimes(2);
    expect(deleteItemAsync).toHaveBeenNthCalledWith(2, 'fieldops.accessToken');
  });
});
