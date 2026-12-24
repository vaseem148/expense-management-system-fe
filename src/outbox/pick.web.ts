import type { LocalFile } from './capture';
import { compression, fit, kindOf, type Picked, type Refused } from './kinds';
import type * as phone from './pick';

const kinds = 'image/*,.heic,.heif,application/pdf';

/** Opens the window of the browser. It has to be called by a click. `camera` opens the camera of a phone at once. */
function ask({ camera = false }: { camera?: boolean }): Promise<File[]> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = camera ? 'image/*' : kinds;
    input.multiple = !camera;
    if (camera) input.setAttribute('capture', 'environment');
    input.addEventListener('change', () => resolve([...(input.files ?? [])]));
    input.addEventListener('cancel', () => resolve([]));
    input.click();
  });
}

export const pickFiles: typeof phone.pickFiles = async (limit) => prepareAll(await ask({}), limit);
export const pickPhotos: typeof phone.pickPhotos = pickFiles;
export const takePhoto = async (limit: number): Promise<Picked> =>
  prepareAll(await ask({ camera: true }), limit);

/** Files that were chosen, dropped or pasted. */
export async function prepareAll(files: readonly unknown[], limit: number): Promise<Picked> {
  const picked: Picked = { files: [], refused: [] };
  for (const file of files) {
    if (!(file instanceof File)) continue;
    const made = await prepare(file, limit);
    if ('why' in made) picked.refused.push(made);
    else picked.files.push(made);
  }
  return picked;
}

async function prepare(file: File, limit: number): Promise<LocalFile | Refused> {
  if (file.size === 0) return { why: 'empty', size: 0 };
  const start = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  const kind = kindOf(start);
  if (kind === 'video') return { why: 'video', size: file.size };
  if (kind === 'other') return { why: 'wrong', size: file.size };
  const blob = kind === 'pdf' ? file.slice(0, file.size, 'application/pdf') : await asJpeg(file);
  if (!blob) return { why: 'wrong', size: file.size };
  if (blob.size > limit) return { why: 'too_big', size: blob.size };
  const name = kind === 'pdf' ? file.name : file.name.replace(/\.\w+$/, '') + '.jpg';
  return { name, type: blob.type, size: blob.size, blob };
}

/** Upright, at most 2000 pixels long, as JPEG: then it is up in a moment. Null when this browser cannot open it (HEIC in Chrome). */
async function asJpeg(file: Blob): Promise<Blob | null> {
  try {
    const picture = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const { width, height } = fit(picture.width, picture.height);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const pen = canvas.getContext('2d');
    if (!pen) return null;
    // What is transparent in a PNG would become black.
    pen.fillStyle = 'white';
    pen.fillRect(0, 0, width, height);
    pen.imageSmoothingQuality = 'high';
    pen.drawImage(picture, 0, 0, width, height);
    picture.close();
    return await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', compression));
  } catch {
    return null;
  }
}
