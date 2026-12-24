import { create } from 'zustand';

import { hasNetwork, watchNetwork } from '@/device/network';

type Connection = {
  /** False when the device has no network, or when the last request did not get through. */
  online: boolean;
  /** Since when it is lost: "No network. This is from 14:05." */
  lostAt: number | null;
  /** The free server sleeps when nobody visits it. The first answer then takes up to a minute, and the app says so. */
  waking: boolean;
};

export const useConnection = create<Connection>(() => {
  const online = hasNetwork();
  return { online, lostAt: online ? null : Date.now(), waking: false };
});

export function reached(): void {
  const now = useConnection.getState();
  if (!now.online || now.waking)
    useConnection.setState({ online: true, lostAt: null, waking: false });
}

export function lost(): void {
  if (useConnection.getState().online)
    useConnection.setState({ online: false, lostAt: Date.now(), waking: false });
}

/**
 * Follows the device and, while the connection is lost, tries every few seconds whether it is back: a browser that is in a
 * network without a way out says that it is online.
 */
export function watchConnection(knock: () => Promise<unknown>, every = 8_000): () => void {
  const stopWatching = watchNetwork((online) => (online ? reached() : lost()));
  const timer = setInterval(() => {
    if (!useConnection.getState().online) knock().catch(() => {});
  }, every);
  return () => {
    stopWatching();
    clearInterval(timer);
  };
}
