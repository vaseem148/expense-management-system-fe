/** Small things that this browser remembers: theme, who is signed in, the lists of the forms. Never a token. */
export function remember(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(`masroof.${key}`);
    else localStorage.setItem(`masroof.${key}`, value);
  } catch {
    // Storage can be full or switched off. That costs only comfort.
  }
}

export function recall(key: string): string | null {
  try {
    return localStorage.getItem(`masroof.${key}`);
  } catch {
    return null;
  }
}

/** Another tab changed something: it signed out, or in as somebody else. */
export function onRemembered(listener: (key: string, value: string | null) => void): () => void {
  const heard = (event: StorageEvent) => {
    if (event.key?.startsWith('masroof.')) listener(event.key.slice(8), event.newValue);
  };
  window.addEventListener('storage', heard);
  return () => window.removeEventListener('storage', heard);
}
