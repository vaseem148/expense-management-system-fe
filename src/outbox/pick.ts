import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

import type { LocalFile } from './capture';
import { compression, fit, kindOf, type Picked, type Refused } from './kinds';

/** Any file of the phone: a PDF or a picture. */
export async function pickFiles(limit: number): Promise<Picked> {
  const chosen = await DocumentPicker.getDocumentAsync({
    type: ['application/pdf', 'image/*'],
    multiple: true,
  });
  return prepareAll(chosen.assets ?? [], limit);
}

/** The photos of the phone. No permission is needed: the system shows them, and the app gets only what was chosen. */
export async function pickPhotos(limit: number): Promise<Picked> {
  const chosen = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: true,
  });
  return prepareAll(chosen.assets ?? [], limit);
}

/** The camera of the system. The page has one of its own; this is for the way without it. */
export async function takePhoto(limit: number): Promise<Picked> {
  const { granted } = await ImagePicker.requestCameraPermissionsAsync();
  if (!granted) return { files: [], refused: [] };
  const chosen = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'] });
  return prepareAll(chosen.assets ?? [], limit);
}

export async function prepareAll(
  files: readonly { uri: string; name?: string; fileName?: string | null }[],
  limit: number,
): Promise<Picked> {
  const picked: Picked = { files: [], refused: [] };
  for (const { uri, name, fileName } of files) {
    const made = await prepare(uri, name ?? fileName ?? '', limit);
    if ('why' in made) picked.refused.push(made);
    else picked.files.push(made);
  }
  return picked;
}

async function prepare(uri: string, name: string, limit: number): Promise<LocalFile | Refused> {
  const file = new File(uri);
  if (!file.size) return { why: 'empty', size: 0 };
  const kind = kindOf(await firstBytes(file));
  if (kind === 'video') return { why: 'video', size: file.size };
  if (kind === 'other') return { why: 'wrong', size: file.size };
  if (kind === 'pdf')
    return file.size > limit
      ? { why: 'too_big', size: file.size }
      : { uri, name: name || 'receipt.pdf', type: 'application/pdf', size: file.size };
  try {
    const picture = await ImageManipulator.manipulate(uri).renderAsync();
    const small = await ImageManipulator.manipulate(picture)
      .resize(fit(picture.width, picture.height))
      .renderAsync();
    const saved = await small.saveAsync({ compress: compression, format: SaveFormat.JPEG });
    const size = new File(saved.uri).size;
    const jpeg = `${name.replace(/\.\w+$/, '') || 'receipt'}.jpg`;
    return { uri: saved.uri, name: jpeg, type: 'image/jpeg', size };
  } catch {
    return { why: 'wrong', size: file.size };
  }
}

async function firstBytes(file: File): Promise<Uint8Array> {
  const reader = file.open();
  try {
    return reader.readBytes(16);
  } finally {
    reader.close();
  }
}
