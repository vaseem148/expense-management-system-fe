import type { Capture, LocalFile } from './capture';
import type { store as phone } from './store';

/** Receipts that are on their way, with their pictures: in the database of the browser, which all its tabs share. */

let opened: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  opened ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('masroof-outbox', 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore('captures', { keyPath: 'id' });
      request.result.createObjectStore('files');
    };
    request.onsuccess = () => {
      const database = request.result;
      // A newer version of the app in another tab, or the browser clearing up: open it again at the next use.
      database.onversionchange = () => {
        database.close();
        opened = null;
      };
      database.onclose = () => {
        opened = null;
      };
      resolve(database);
    };
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('The storage is in use by an older page'));
  });
  opened.catch(() => {
    opened = null;
  });
  return opened;
}

const answered = <T>(request: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

/** Everything inside happens or nothing does. It is written when the promise resolves. */
async function transact<T>(
  mode: IDBTransactionMode,
  work: (captures: IDBObjectStore, files: IDBObjectStore) => Promise<T>,
): Promise<T> {
  const transaction = (await open()).transaction(['captures', 'files'], mode);
  const written = new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error ?? new Error('Not written'));
  });
  written.catch(() => {});
  const result = await work(transaction.objectStore('captures'), transaction.objectStore('files'));
  await written;
  return result;
}

const channel =
  typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('masroof.outbox');

export const store = {
  all: async (owner) => {
    const all = await transact('readonly', (captures) =>
      answered<Capture[]>(captures.getAll() as IDBRequest<Capture[]>),
    );
    return all.filter((one) => one.owner === owner);
  },

  one: async (id) =>
    transact('readonly', async (captures) => (await answered(captures.get(id))) ?? null),

  add: async (capture, file) => {
    await transact('readwrite', async (captures, files) => {
      captures.put(capture);
      if (file) files.put(file, capture.id);
    });
    channel?.postMessage(capture.id);
  },

  change: async (id, how) => {
    const next = await transact('readwrite', async (captures, files) => {
      const now = (await answered(captures.get(id))) as Capture | undefined;
      const changed = now ? how(now) : null;
      if (changed) captures.put(changed);
      else {
        captures.delete(id);
        files.delete(id);
      }
      return changed;
    });
    channel?.postMessage(id);
    return next;
  },

  file: async (id) =>
    transact('readonly', async (_, files) => (await answered(files.get(id))) ?? null),

  watch: (changed) => {
    channel?.addEventListener('message', changed);
    return () => channel?.removeEventListener('message', changed);
  },
} satisfies typeof phone;

export const partOf = (file: LocalFile): Blob => file.blob ?? new Blob();

export function shown(file: LocalFile): { address: string; release: () => void } {
  const address = URL.createObjectURL(partOf(file));
  return { address, release: () => URL.revokeObjectURL(address) };
}
