import type { LocalFile } from './capture';

/** Why a file cannot be a receipt. */
export type Refused = { why: 'video' | 'wrong' | 'empty' | 'too_big'; size: number };
/** What the server takes when it has not said another number yet. */
export const usualLimit = 10 * 1_048_576;

export type Picked = { files: LocalFile[]; refused: Refused[] };

export type Kind = 'image' | 'pdf' | 'video' | 'other';

/** The longest side of a picture that is sent. The server makes it smaller still; more would only cost time on the way. */
export const longest = 2_000;
export const compression = 0.85;

const text = (bytes: Uint8Array, from: number, to: number) =>
  String.fromCharCode(...bytes.slice(from, to));

const pictures = /^(heic|heix|hevc|heim|heis|mif1|msf1|avif)$/;

/** What a file is stands in its first bytes. Its name and its type may say anything. */
export function kindOf(bytes: Uint8Array): Kind {
  const start = text(bytes, 0, 4);
  if (start === '%PDF') return 'pdf';
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image';
  if (start === '\x89PNG' || start === 'GIF8' || start.startsWith('BM')) return 'image';
  if (start === 'RIFF') return text(bytes, 8, 12) === 'WEBP' ? 'image' : 'video';
  if (text(bytes, 4, 8) === 'ftyp') return pictures.test(text(bytes, 8, 12)) ? 'image' : 'video';
  if (start === '\x1aE\xdf\xa3') return 'video';
  return 'other';
}

/** How large a picture becomes, so that its longest side fits. Smaller ones stay as they are. */
export function fit(width: number, height: number): { width: number; height: number } {
  const scale = Math.min(1, longest / Math.max(width, height, 1));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}
