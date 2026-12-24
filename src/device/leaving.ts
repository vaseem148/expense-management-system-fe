import { AppState } from 'react-native';

/** Calls `work` when the app goes into the background: it may never come back. */
export function onLeaving(work: () => void): () => void {
  const watch = AppState.addEventListener('change', (state) => {
    if (state === 'background') work();
  });
  return () => watch.remove();
}
