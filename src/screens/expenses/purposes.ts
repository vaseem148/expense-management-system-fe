import { useSession } from '@/api/session';
import { recall, remember } from '@/device/storage';

const key = () => `purposes.${useSession.getState().me?.person.id ?? ''}`;

/** What this person wrote last under "What was it for?": the three newest answers, on this device only. */
export function lastPurposes(): string[] {
  try {
    const kept: unknown = JSON.parse(recall(key()) ?? '[]');
    return Array.isArray(kept) ? kept.filter((one) => typeof one === 'string') : [];
  } catch {
    return [];
  }
}

export function rememberPurpose(purpose: string): void {
  const text = purpose.trim();
  if (!text) return;
  const others = lastPurposes().filter((one) => one !== text);
  remember(key(), JSON.stringify([text, ...others].slice(0, 3)));
}
