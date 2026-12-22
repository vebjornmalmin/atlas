// Where the copies are kept on the phone: a database of their own, so damage to the main one does not reach them,
// and the two newest once more in Cache Storage, which is stored apart from both.
import {openDatabase as openStore} from '../storage.js';

export const VAULT = 'atlas-safety';
const STORES = ['copies', 'contents', 'aside', 'notes'];
const PLACE = 'atlas-copies', SLOTS = ['/atlas-copies/1', '/atlas-copies/2'], ABOUT = 'X-Atlas-Copy';
export const ASIDE_MAX = 500;

const build = db => { for (const name of STORES) if (!db.objectStoreNames.contains(name)) db.createObjectStore(name, {keyPath: 'id'}); };
const wait = request => new Promise((resolve, reject) => { request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); });

export async function openVault(name = VAULT) {
  const db = await openStore(name, {version: 1, build});
  const read = (store, id) => wait(db.transaction(store).objectStore(store).get(id));
  const write = (stores, change) => new Promise((resolve, reject) => {
    const tx = db.transaction(stores, 'readwrite');
    tx.oncomplete = () => resolve(); tx.onerror = () => {};
    tx.onabort = () => reject(tx.error || new Error('Kopien ble ikke lagret.'));
    try { change(tx); } catch (error) { reject(error); tx.abort(); }
  });
  return {
    close: () => db.close(),
    list: async () => (await wait(db.transaction('copies').objectStore('copies').getAll())).filter(copy => copy && typeof copy.at === 'string' && typeof copy.id === 'string' && copy.summary),
    bytes: async id => { const saved = await read('contents', id); return saved?.bytes ? new Uint8Array(saved.bytes) : null; },
    /** The description, the contents and the clearing of old copies happen together or not at all. */
    save: ({place, ...meta}, bytes, drop = []) => write(['copies', 'contents'], tx => {
      tx.objectStore('contents').put({id: meta.id, bytes: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)});
      tx.objectStore('copies').put(meta);
      for (const id of drop) { tx.objectStore('copies').delete(id); tx.objectStore('contents').delete(id); }
    }),
    drop: ids => write(['copies', 'contents'], tx => { for (const id of ids) { tx.objectStore('copies').delete(id); tx.objectStore('contents').delete(id); } }),
    note: async id => (await read('notes', id))?.value,
    setNote: (id, value) => write(['notes'], tx => { tx.objectStore('notes').put({id, value}); }),
    aside: () => wait(db.transaction('aside').objectStore('aside').getAll()),
    setAside: rows => write(['aside'], tx => { for (const row of rows) tx.objectStore('aside').put(row); })
  };
}

/** The second place. Every call works without it: the phone may refuse, and nothing depends on it alone. */
export function secondPlace(storage = globalThis.caches) {
  const about = response => { try { return JSON.parse(decodeURIComponent(response.headers.get(ABOUT))); } catch { return null; } };
  const slots = async () => {
    const cache = await storage.open(PLACE);
    return Promise.all(SLOTS.map(async url => { const response = await cache.match(url); return {url, response, meta: response ? about(response) : null}; }));
  };
  return {
    async list() { try { return (await slots()).map(slot => slot.meta).filter(Boolean); } catch { return []; } },
    async bytes(id) { try { const slot = (await slots()).find(item => item.meta?.id === id); return slot ? new Uint8Array(await slot.response.arrayBuffer()) : null; } catch { return null; } },
    /** Writes over the older of the two, so the newest finished copy is untouched if this is interrupted. */
    async save(meta, bytes) {
      try {
        const all = await slots(), target = all.find(slot => !slot.meta) || [...all].sort((a, b) => (a.meta.n || 0) - (b.meta.n || 0))[0];
        await (await storage.open(PLACE)).put(target.url, new Response(bytes, {headers: {'Content-Type': 'application/octet-stream', [ABOUT]: encodeURIComponent(JSON.stringify(meta))}}));
        return true;
      } catch { return false; }
    }
  };
}

/** The vault and the second place as one list. Works with either of them gone. `vaultNow` gives the vault, or null. */
export function joinPlaces(vaultNow, second) {
  const first = async () => { try { return await vaultNow()?.list() || []; } catch { return []; } };
  return {
    async list() {
      const [kept, spare] = await Promise.all([first(), second.list()]);
      const most = Math.max(-1, ...kept.map(copy => copy.summary.reviews));
      // The second place repeats the newest copies; one of its own is shown only when it holds more than the others.
      const extra = spare.filter(copy => copy.summary && !kept.some(item => item.id === copy.id) && copy.summary.reviews > most);
      return [...kept, ...extra.map(copy => ({...copy, place: 'second'}))].sort((a, b) => (b.n || 0) - (a.n || 0) || b.at.localeCompare(a.at));
    },
    async nextNumber() { return Math.max(0, ...[...await first(), ...await second.list()].map(copy => copy.n || 0)) + 1; },
    /** The contents of a copy from each place that has them, the vault first. */
    async sources(id) {
      const found = [];
      try { const bytes = await vaultNow()?.bytes(id); if (bytes) found.push(bytes); } catch { /* Try the other. */ }
      const other = await second.bytes(id);
      if (other) found.push(other);
      return found;
    }
  };
}

/** A new, empty vault in place of one that cannot be opened. */
export async function replaceVault(name = VAULT) {
  await new Promise((resolve, reject) => { const request = indexedDB.deleteDatabase(name); request.onsuccess = () => resolve(); request.onerror = () => reject(request.error); request.onblocked = () => reject(new Error('Kopiene er i bruk.')); });
  return openVault(name);
}
