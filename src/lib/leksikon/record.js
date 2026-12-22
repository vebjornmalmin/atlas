// What the learner keeps in the encyclopedia: the reading list, what has been read and how far, and recent searches.
// One record in `settings`, so copies, restore and rescue carry it. Pure functions; store.js writes it.
export const RECORD_ID = 'leksikon';
export const RECORD_VERSION = 1;
export const LIMITS = {saved: 500, read: 200, searches: 12, removed: 60};

const object = value => value && typeof value === 'object' && !Array.isArray(value) ? value : null;
const text = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : '';
const date = value => typeof value === 'string' && Number.isFinite(new Date(value).getTime()) ? value : '';
const share = value => Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
const newest = (a, b) => b.at.localeCompare(a.at) || (a.id || a.text || a.key || '').localeCompare(b.id || b.text || b.key || '');
/** The same search written with other capitals or spaces is the same search. */
export const searchKey = value => String(value ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
/** A removed search is remembered only as a number, never as the words. */
export function mark(value) {
  let sum = 2166136261;
  for (const char of searchKey(value)) sum = Math.imul(sum ^ char.codePointAt(0), 16777619);
  return (sum >>> 0).toString(36);
}

export const emptyRecord = () => ({id: RECORD_ID, version: RECORD_VERSION, saved: [], read: [], searches: [], removed: [], readCleared: '', searchesCleared: ''});

function latest(rows, key) {
  const found = new Map();
  for (const row of rows) { const known = found.get(row[key]); if (!known || row.at > known.at) found.set(row[key], row); }
  return [...found.values()].sort(newest);
}
const rows = (value, read) => (Array.isArray(value) ? value : []).map(item => object(item) ? read(item) : null).filter(Boolean);

/** The saved record, field by field: what is damaged is dropped and the rest is kept. A newer version is `locked`. */
export function readRecord(saved) {
  const value = object(saved), record = emptyRecord();
  if (!value) return {record, locked: false};
  if (Number(value.version) > RECORD_VERSION) return {record, locked: true};
  record.saved = latest(rows(value.saved, item => text(item.id, 200) && date(item.at) ? {id: text(item.id, 200), at: item.at, on: item.on !== false} : null), 'id').slice(0, LIMITS.saved);
  record.read = latest(rows(value.read, item => text(item.id, 200) && date(item.at) ? {id: text(item.id, 200), at: item.at, section: text(item.section, 60), share: share(item.share), done: item.done === true} : null), 'id').slice(0, LIMITS.read);
  record.removed = latest(rows(value.removed, item => text(item.key, 20) && date(item.at) ? {key: text(item.key, 20), at: item.at} : null), 'key').slice(0, LIMITS.removed);
  record.searches = latest(rows(value.searches, item => text(item.text, 100) && date(item.at) ? {text: text(item.text, 100), at: item.at} : null), 'text');
  record.readCleared = date(value.readCleared); record.searchesCleared = date(value.searchesCleared);
  return {record: tidy(record), locked: false};
}

/** Drops what has been removed or cleared, and everything over the limits. */
function tidy(record) {
  const gone = new Map(record.removed.map(item => [item.key, item.at])), seen = new Set();
  return {...record,
    read: record.read.filter(item => item.at > record.readCleared).slice(0, LIMITS.read),
    searches: record.searches.filter(item => { const key = mark(item.text); if (seen.has(key) || item.at <= record.searchesCleared || item.at <= (gone.get(key) || '')) return false; seen.add(key); return true; }).slice(0, LIMITS.searches)};
}

// Times never go backwards, so a changed clock cannot make a new choice lose to an old one.
const stamp = (now, after = '') => { const at = now.toISOString(); return at > after ? at : new Date(new Date(after).getTime() + 1).toISOString(); };

export const isSaved = (record, id) => Boolean(record?.saved.find(item => item.id === id)?.on);
export const readingList = record => (record?.saved || []).filter(item => item.on);
export function setSaved(record, id, on, now = new Date()) {
  const known = record.saved.find(item => item.id === id);
  if (Boolean(known?.on) === on) return record;
  return {...record, saved: [{id, at: stamp(now, known?.at), on}, ...record.saved.filter(item => item.id !== id)].slice(0, LIMITS.saved)};
}

/** Remembers a visit and how far the reader came. A new visit never forgets that the article was once read to the end. */
export function noteRead(record, id, {section = '', share: part = 0, done = false} = {}, now = new Date()) {
  const known = record.read.find(item => item.id === id), at = stamp(now, [known?.at || '', record.readCleared].sort().at(-1));
  return {...record, read: [{id, at, section, share: share(part), done: done || Boolean(known?.done)}, ...record.read.filter(item => item.id !== id)].slice(0, LIMITS.read)};
}
export const readPlace = (record, id) => record?.read.find(item => item.id === id) || null;
export const clearRead = (record, now = new Date()) => ({...record, read: [], readCleared: stamp(now, record.read[0]?.at)});

export function addSearch(record, value, now = new Date()) {
  const words = text(value, 100), key = searchKey(words);
  if (key.length < 2) return record;
  const known = record.searches.find(item => searchKey(item.text) === key), gone = record.removed.find(item => item.key === mark(key));
  return tidy({...record, searches: [{text: words, at: stamp(now, [known?.at || '', gone?.at || '', record.searchesCleared].sort().at(-1))}, ...record.searches.filter(item => item !== known)]});
}
export function removeSearch(record, value, now = new Date()) {
  const key = searchKey(value), known = record.searches.find(item => searchKey(item.text) === key);
  if (!known) return record;
  return {...record, searches: record.searches.filter(item => item !== known), removed: [{key: mark(key), at: stamp(now, known.at)}, ...record.removed.filter(item => item.key !== mark(key))].slice(0, LIMITS.removed)};
}
export const clearSearches = (record, now = new Date()) => ({...record, searches: [], removed: [], searchesCleared: stamp(now, record.searches[0]?.at)});

/**
 * One record from two phones, or from now and an older copy. The later choice counts for every article on the reading
 * list, everything read is kept with the latest place, and what has been deleted on either side stays deleted.
 */
export function mergeRecords(mineSaved, theirsSaved) {
  const mine = readRecord(mineSaved), theirs = readRecord(theirsSaved);
  if (mine.locked) return mineSaved;
  if (theirs.locked) return theirsSaved;
  const a = mine.record, b = theirs.record, later = (x, y) => x > y ? x : y, both = field => latest([...a[field], ...b[field]], field === 'removed' ? 'key' : 'id');
  const done = new Set([...a.read, ...b.read].filter(item => item.done).map(item => item.id));
  return tidy({...emptyRecord(), saved: both('saved').slice(0, LIMITS.saved), read: both('read').map(item => ({...item, done: done.has(item.id)})), removed: both('removed').slice(0, LIMITS.removed),
    searches: [...a.searches, ...b.searches].sort(newest), readCleared: later(a.readCleared, b.readCleared), searchesCleared: later(a.searchesCleared, b.searchesCleared)});
}
