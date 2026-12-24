/** Calls `work` when the tab is closed, loaded again or put away. Only a request with `keepalive` still gets through then. */
export function onLeaving(work: () => void): () => void {
  const hidden = () => {
    if (document.visibilityState === 'hidden') work();
  };
  document.addEventListener('visibilitychange', hidden);
  window.addEventListener('pagehide', work);
  return () => {
    document.removeEventListener('visibilitychange', hidden);
    window.removeEventListener('pagehide', work);
  };
}
