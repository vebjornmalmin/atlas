// The record of Lytt in the database. Reading, changing and writing happen in one transaction.
import {get} from '../storage.js';
import {RECORD_ID, readRecord} from './record.js';

export const loadRecord = async db => readRecord(await get(db, 'settings', RECORD_ID)).record;

/** Runs `change(record)` on what is stored and gives back the new record. A record from a newer app is left alone. */
export function changeRecord(db, change) {
  return new Promise((resolve, reject) => {
    let result;
    const tx = db.transaction(['settings'], 'readwrite'), store = tx.objectStore('settings');
    tx.oncomplete = () => resolve(result);
    tx.onabort = () => reject(tx.error || new Error('Stedet du er kommet til, kunne ikke lagres.'));
    tx.onerror = () => {};
    const request = store.get(RECORD_ID);
    request.onsuccess = () => {
      try {
        const {record, locked} = readRecord(request.result);
        result = change(record);
        if (!locked && result !== record) store.put(JSON.parse(JSON.stringify(result)));
      } catch (error) { reject(error); tx.abort(); }
    };
  });
}
