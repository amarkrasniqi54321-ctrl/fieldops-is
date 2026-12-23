import * as SecureStore from 'expo-secure-store';

const KEY = 'fieldops.accessToken';
const LOGOUT_PENDING_KEY = 'fieldops.logoutPending';

export class SessionRecoveryError extends Error {
  constructor() { super('Shranjene seje ni mogoče varno obnoviti. Ponovi odjavo.'); }
}

export const session = {
  async read() {
    try {
      if (await SecureStore.getItemAsync(LOGOUT_PENDING_KEY)) {
        await session.clear();
        return null;
      }
      return await SecureStore.getItemAsync(KEY);
    } catch { throw new SessionRecoveryError(); }
  },
  save: (token: string) => SecureStore.setItemAsync(KEY, token),
  async clear() {
    // Mark first so a restart cannot restore a token if its removal fails.
    try { await SecureStore.setItemAsync(LOGOUT_PENDING_KEY, '1'); }
    catch {
      // If marking failed, successful token removal is still safe.
      await SecureStore.deleteItemAsync(KEY);
      return;
    }
    await SecureStore.deleteItemAsync(KEY);
    await SecureStore.deleteItemAsync(LOGOUT_PENDING_KEY);
  },
};
