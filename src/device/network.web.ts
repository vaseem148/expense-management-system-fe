/** Tells when the browser loses its network or has one again. */
export function watchNetwork(tell: (online: boolean) => void): () => void {
  const found = () => tell(true);
  const lost = () => tell(false);
  window.addEventListener('online', found);
  window.addEventListener('offline', lost);
  return () => {
    window.removeEventListener('online', found);
    window.removeEventListener('offline', lost);
  };
}

export const hasNetwork = () => navigator.onLine !== false;
