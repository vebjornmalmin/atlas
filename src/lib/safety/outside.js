// Files outside the phone: made and read here, sent only by the learner's own choice in the share sheet.
import {DB_VERSION, BACKUP_VERSION} from '../storage.js';
import {hasHistory, sortRecords} from './records.js';
import {checksum, dayOf} from './copies.js';

export const FILE_LIMIT = 100 * 1024 * 1024;
const seal = stores => checksum(new TextEncoder().encode(JSON.stringify(stores)));

/** The same format as before, so an older Atlas can read it; the checksum is an extra field it does not mind. */
export async function makeFile(backup, now = new Date()) {
  const text = JSON.stringify({...backup, checksum: await seal(backup.stores)});
  return new File([text], `atlas-kopi-${dayOf(now)}.json`, {type: 'application/json'});
}

/** 'shared', 'cancelled', 'tap' (the phone wants a new tap first) or 'downloaded'. */
export async function handOver(file, {nav = globalThis.navigator, download = saveAs} = {}) {
  if (nav?.canShare?.({files: [file]})) try { await nav.share({files: [file]}); return 'shared'; }
  catch (error) {
    if (error?.name === 'AbortError') return 'cancelled';
    if (error?.name === 'NotAllowedError') return 'tap';
  }
  download(file);
  return 'downloaded';
}
export function saveAs(file) {
  const url = URL.createObjectURL(file), link = document.createElement('a');
  link.href = url; link.download = file.name; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

/**
 * Reads a copy from a file, versions 1 and 2. The knowledge library in version 1 is left out: the app has its own.
 * Damaged records are counted, not a reason to refuse the rest.
 */
export async function readFile(text) {
  let data;
  try { data = JSON.parse(text); } catch { throw new Error('Filen er ikke hel, eller den er ikke en kopi fra Atlas.'); }
  if (data?.format !== 'atlas-backup' || !data.stores || typeof data.stores !== 'object') throw new Error('Filen er ikke en kopi fra Atlas.');
  if (!(data.version >= 1 && data.version <= BACKUP_VERSION) || data.databaseVersion > DB_VERSION) throw new Error('Kopien er laget av en nyere utgave av Atlas. Oppdater appen først.');
  const {good, bad} = sortRecords(data.stores);
  if (!hasHistory(good)) throw new Error('Kopien inneholder ingen svar.');
  const changed = Boolean(data.checksum) && await seal(data.stores) !== data.checksum;
  return {stores: good, damaged: bad.length, changed, at: Number.isFinite(new Date(data.exportedAt).getTime()) ? data.exportedAt : ''};
}

/** Makes the file and hands it over, and remembers that it was done. Returns {outcome, file}. */
export async function saveOutside(safety, db, {file = null, answers = 0, now = new Date()} = {}) {
  const made = file || await makeFile(await safety.forFile(db), now), outcome = await handOver(made);
  if (outcome === 'shared' || outcome === 'downloaded') await safety.setNote('outside', {at: now.toISOString(), reviews: answers});
  return {outcome, file: made};
}
