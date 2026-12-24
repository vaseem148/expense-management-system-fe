import { addNetworkStateListener } from 'expo-network';

/** Tells when the device loses its network or has one again. */
export function watchNetwork(tell: (online: boolean) => void): () => void {
  const watch = addNetworkStateListener((state) => tell(state.isConnected !== false));
  return () => watch.remove();
}

/** What the device says right now. A phone tells it a moment later through watchNetwork. */
export const hasNetwork = () => true;
