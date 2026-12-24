import { getRandomValues } from 'expo-crypto';

/** Browsers have it built in, phones get it from Expo. */
const random = (bytes: Uint8Array<ArrayBuffer>): Uint8Array =>
  globalThis.crypto?.getRandomValues
    ? globalThis.crypto.getRandomValues(bytes)
    : getRandomValues(bytes);

/**
 * A UUIDv7: 48 bits of time, then chance. The device makes the ids of receipts and expenses and the Idempotency-Key of every
 * action itself, so that a request that is sent twice still does its work once.
 */
export function newId(now = Date.now()): string {
  const bytes = random(new Uint8Array(16));
  for (let at = 5, rest = now; at >= 0; at--, rest = Math.floor(rest / 256)) bytes[at] = rest % 256;
  bytes[6] = 0x70 | (bytes[6]! & 0x0f);
  bytes[8] = 0x80 | (bytes[8]! & 0x3f);
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join('-');
}
