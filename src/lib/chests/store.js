// The chests in the database. Reading, changing and writing happen in one transaction.
import {get} from '../storage.js';
import {buildCatalogue} from './catalogue.js';
import {RECENT_DAYS} from './rules.js';
import {gameChests, readWins} from '../games/rewards.js';
import {RECORD_ID, readRecord, grantEarned, openRecord, finishRecord, seeRecord, exchangeRecord} from './record.js';

/** Runs `change(saved)` on the stored record and writes the result, all or nothing. Returns what `change` returned. */
export function changeRecord(db, change) {
  return new Promise((resolve, reject) => {
    let result;
    const tx = db.transaction(['settings'], 'readwrite'), store = tx.objectStore('settings');
    tx.oncomplete = () => resolve(result);
    tx.onabort = () => reject(tx.error || new Error('Kistene kunne ikke lagres. Ingenting ble endret.'));
    tx.onerror = () => {};
    const request = store.get(RECORD_ID);
    request.onsuccess = () => {
      try { result = change(request.result); if (result.changed) store.put(JSON.parse(JSON.stringify(result.record))); }
      catch (error) { reject(error); tx.abort(); }
    };
  });
}

/** Subjects the learner has answered questions in lately; their sets are drawn more often. */
export function recentDomains(pack, catalogue, reviews, now) {
  const since = now.getTime() - RECENT_DAYS * 86400000, domains = new Set(), targets = new Map();
  for (const target of pack?.targets || []) targets.set(target.id, target);
  for (const review of reviews) {
    if (!(new Date(review.timestamp).getTime() >= since)) continue;
    const target = targets.get(review.targetId);
    if (target?.domainId) domains.add(target.domainId);
    const set = catalogue.setById.get(catalogue.byId.get(target?.entityId || review.entityId)?.set);
    // A question about a country counts as geography, one about a novel as literature.
    if (set) domains.add(set.domains[0]);
  }
  return domains;
}

let built = null;
/** The catalogue for this package, worked out once. */
export function catalogueFor(pack) {
  if (built?.pack !== pack) built = {pack, catalogue: buildCatalogue(pack)};
  return built.catalogue;
}

export async function syncChests(db, {pack, sessions, reviews, progress}, now = new Date()) {
  const catalogue = catalogueFor(pack), games = gameChests(await readWins(db), now);
  return changeRecord(db, saved => grantEarned(saved, {history: {games, sessions, reviews, progress, units: pack?.curriculum?.units || []}, catalogue, recentDomains: recentDomains(pack, catalogue, reviews, now), now: now.toISOString()}));
}
export const loadChests = async db => readRecord(await get(db, 'settings', RECORD_ID));
export const openChest = (db, chestId, catalogue, now = new Date()) => changeRecord(db, saved => openRecord(saved, chestId, {catalogue, now: now.toISOString()}));
export const finishChest = (db, chestId) => changeRecord(db, saved => finishRecord(saved, chestId));
export const seeCards = (db, ids) => changeRecord(db, saved => seeRecord(saved, ids));
export const exchangeCard = (db, cardId, catalogue, now = new Date()) => changeRecord(db, saved => exchangeRecord(saved, cardId, {catalogue, now: now.toISOString()}));
