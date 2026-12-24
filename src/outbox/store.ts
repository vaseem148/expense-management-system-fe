import { Directory, File, Paths } from 'expo-file-system';
import { openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite';

import type { Capture, LocalFile } from './capture';

/** Receipts that are on their way, with their pictures. On the phone a small database and a folder of the app. */
let opened: SQLiteDatabase | null = null;
function database(): SQLiteDatabase {
  if (!opened) {
    opened = openDatabaseSync('outbox.db');
    opened.execSync(
      'create table if not exists capture (id text primary key not null, owner text not null, content text not null)',
    );
  }
  return opened;
}

function folder(): Directory {
  const place = new Directory(Paths.document, 'receipts');
  if (!place.exists) place.create({ intermediates: true });
  return place;
}
const endings: Record<string, string> = { 'application/pdf': 'pdf', 'image/png': 'png' };
const placeOf = (id: string, type: string) => new File(folder(), `${id}.${endings[type] ?? 'jpg'}`);

function read(id: string): Capture | null {
  const row = database().getFirstSync<{ content: string }>(
    'select content from capture where id = ?',
    id,
  );
  return row ? (JSON.parse(row.content) as Capture) : null;
}

export const store = {
  all: async (owner: string): Promise<Capture[]> =>
    database()
      .getAllSync<{ content: string }>('select content from capture where owner = ?', owner)
      .map((row) => JSON.parse(row.content) as Capture),

  one: async (id: string): Promise<Capture | null> => read(id),

  /** The picture first: a row without its picture would be worthless. */
  add: async (capture: Capture, file: LocalFile | null): Promise<void> => {
    if (file) {
      const place = placeOf(capture.id, file.type);
      if (file.uri && !place.exists) await new File(file.uri).copy(place);
    }
    database().runSync(
      'insert or ignore into capture (id, owner, content) values (?, ?, ?)',
      capture.id,
      capture.owner,
      JSON.stringify(capture),
    );
  },

  /** Reads and writes in one go, so that the page and the sender never write over each other. Null takes it away with its picture. */
  change: async (id: string, how: (now: Capture) => Capture | null): Promise<Capture | null> => {
    const now = read(id);
    const next = now && how(now);
    if (next)
      database().runSync('update capture set content = ? where id = ?', JSON.stringify(next), id);
    else if (now) {
      database().runSync('delete from capture where id = ?', id);
      const place = now.picture && placeOf(id, now.picture.type);
      if (place?.exists) place.delete();
    }
    return next;
  },

  file: async (id: string): Promise<LocalFile | null> => {
    const picture = read(id)?.picture;
    const place = picture && placeOf(id, picture.type);
    return place?.exists ? { ...picture!, uri: place.uri } : null;
  },

  /** Tells when another tab has changed something. A phone has none. */
  watch:
    (_changed: () => void): (() => void) =>
    () => {},
};

/** The picture as a part of a form. */
export const partOf = (file: LocalFile): Blob => new File(file.uri ?? '');

/** An address under which an image shows it, and how to let go of it. */
export const shown = (file: LocalFile): { address: string; release: () => void } => ({
  address: file.uri ?? '',
  release: () => {},
});
