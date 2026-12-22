// The memory trainer's record in the database. Reading, changing and writing happen in one transaction.
import {RECORD_ID, readRecord} from './record.js';

/** Runs `change(record)` on what is stored and gives back {record, locked}. A record from a newer app is left alone. */
export function changeRecord(db, change = record => record) {
  return new Promise((resolve, reject) => {
    let result;
    const tx = db.transaction(['settings'], 'readwrite'), store = tx.objectStore('settings');
    tx.oncomplete = () => resolve(result);
    tx.onabort = () => reject(tx.error || new Error('Øvingen kunne ikke lagres.'));
    tx.onerror = () => {};
    const request = store.get(RECORD_ID);
    request.onsuccess = () => {
      try {
        const {record, locked} = readRecord(request.result), next = locked ? record : change(record);
        result = {record: next, locked};
        if (!locked && next !== record) store.put(JSON.parse(JSON.stringify(next)));
      } catch (error) { reject(error); tx.abort(); }
    };
  });
}

// Words that are being written, kept on this device until they are saved, so they are there again after the app was closed.
const DRAFT = 'atlas-hukommelse-draft';
export function readDraft(storage, id) {
  try { const saved = JSON.parse(storage.getItem(DRAFT)); return saved?.id === id && typeof saved.text === 'string' ? saved.text.slice(0, 300) : null; } catch { return null; }
}
export function saveDraft(storage, id, text) {
  try { if (id) storage.setItem(DRAFT, JSON.stringify({id, text})); else storage.removeItem(DRAFT); } catch { /* The words are still in the field. */ }
}
