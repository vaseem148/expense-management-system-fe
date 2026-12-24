import { File, Paths } from 'expo-file-system';
import { shareAsync } from 'expo-sharing';

import { addressOf } from './blobAddress';

/** Gives a file to the person: the phone asks where it should go (files, mail, another app). */
export async function saveFile(file: Blob, name: string): Promise<void> {
  // As bytes, not as text: the mark at the beginning that tells Excel about Arabic letters would be lost.
  const bytes = (await addressOf(file)).split(',')[1] ?? '';
  const place = new File(Paths.cache, name.replace(/[^\w.-]+/g, '-'));
  place.writeSync(bytes, { encoding: 'base64' });
  await shareAsync(place.uri, { mimeType: file.type || 'text/csv' });
}
