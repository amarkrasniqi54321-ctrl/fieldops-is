import * as SecureStore from 'expo-secure-store';

const KEY = 'fieldops.accessToken';
export const session = {
  read: () => SecureStore.getItemAsync(KEY),
  save: (token: string) => SecureStore.setItemAsync(KEY, token),
  clear: () => SecureStore.deleteItemAsync(KEY),
};
