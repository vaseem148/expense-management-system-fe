import * as SecureStore from 'expo-secure-store';

const key = 'masroof.refresh';

/** On a phone the refresh token lies in the keychain. `sent` is what the server wants to have of it. */
export const client = 'native' as const;

export async function keepRefreshToken(token: string | null): Promise<void> {
  if (token) await SecureStore.setItemAsync(key, token);
  else await SecureStore.deleteItemAsync(key);
}

export async function sent(): Promise<{ refreshToken?: string }> {
  const token = await SecureStore.getItemAsync(key);
  return token ? { refreshToken: token } : {};
}
