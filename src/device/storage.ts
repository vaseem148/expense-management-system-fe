import Storage from 'expo-sqlite/kv-store';

/** Small things that this device remembers: theme, who is signed in, the lists of the forms. Never a token. */
export function remember(key: string, value: string | null): void {
  try {
    if (value === null) Storage.removeItemSync(`masroof.${key}`);
    else Storage.setItemSync(`masroof.${key}`, value);
  } catch {
    // A full or locked store costs only comfort.
  }
}

export function recall(key: string): string | null {
  try {
    return Storage.getItemSync(`masroof.${key}`);
  } catch {
    return null;
  }
}

/** Another tab changed something. Phones have no tabs. */
export function onRemembered(_listener: (key: string, value: string | null) => void): () => void {
  return () => {};
}
