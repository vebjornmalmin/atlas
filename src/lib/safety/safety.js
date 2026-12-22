// The safety work itself: taking copies, checking the history at start, bringing a copy back and undoing it.
// The rules live in copies.js, records.js and merge.js; the places in vault.js.
import {openDatabase, readPersonal, restoreDatabase, transaction, installPackage, isQuotaError, logEvent, BACKUP_VERSION, DB_VERSION} from '../storage.js';
import {contentHash} from '../content.js';
import {CHECK_RECORD, FETCHED_RECORD, hasHistory, rebuildState, sortRecords} from './records.js';
import {checksum, dayOf, openCopy, packCopy, toDrop} from './copies.js';
import {ASIDE_MAX, VAULT, joinPlaces, openVault, replaceVault, secondPlace} from './vault.js';

const ESSENTIAL = ['settings', 'states', 'reviews', 'sessions'];
const NO_EXTRAS = {daily: 0, weekly: 0, before: 0};
/** From this share of the answers missing, the app asks before it goes on. */
const BIG_LOSS = {answers: 10, share: 0.1};

/** Stops the start and sends the learner to the rescue screen. `kind`: storage, unreadable, missing or crash. */
export class SafetyStop extends Error {
  constructor(kind, message, details = {}) { super(message); this.name = 'SafetyStop'; this.kind = kind; this.details = details; }
}

const breathe = () => new Promise(resolve => setTimeout(resolve, 0));
const within = (promise, ms) => { let timer; return Promise.race([promise, new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('Det tok for lang tid.')), ms); })]).finally(() => clearTimeout(timer)); };
const largest = copies => copies.reduce((best, copy) => !best || copy.summary.reviews > best.summary.reviews ? copy : best, null);

/** Never fails: without a place for copies the app still runs, and the status says so. */
export async function createSafety({app = '', vaultName = VAULT, storage = globalThis.caches, now = () => new Date(), pause = breathe} = {}) {
  let vault = null, problem = '';
  try { vault = await openVault(vaultName); } catch (error) { problem = error?.message || String(error); }
  const second = secondPlace(storage), places = joinPlaces(() => vault, second);
  const note = async id => { try { return await vault?.note(id); } catch { return undefined; } };
  const setNote = async (id, value) => { try { await vault?.setNote(id, value); } catch { /* Only a note; the copies are what matters. */ } };
  let queue = Promise.resolve();
  const inTurn = task => { const result = queue.then(task, task); queue = result.catch(() => {}); return result; };

  const wholeHistory = async db => {
    const read = await readPersonal(db);
    if (read.failed.some(name => ESSENTIAL.includes(name))) throw new SafetyStop('unreadable', 'Historikken på telefonen kan ikke leses.', {failed: read.failed});
    return read;
  };

  /** Copies that rotation leaves alone: the one the last restore can be undone with, and one with answers the phone has lost. */
  const pinned = async () => [(await note('restored'))?.undo, await note('kept')].filter(Boolean);

  /** Gives up every copy but the newest, the pinned ones and the one with most answers. True when that freed anything. */
  async function makeRoom() {
    if (!vault) return false;
    try {
      const drop = toDrop(await vault.list(), {answers: 0, keep: NO_EXTRAS, pinned: await pinned()});
      if (drop.length) await vault.drop(drop);
      return drop.length > 0;
    } catch { return false; }
  }

  async function takeCopy(db, {kind = 'daily', label = '', force = false} = {}) {
    const {good} = sortRecords((await wholeHistory(db)).stores);
    // An empty history is never worth a copy, and must never push a real one out.
    if (!hasHistory(good)) return null;
    try {
      const newest = (await places.list())[0], packed = await packCopy(good, {kind, label, app, now: now(), pause});
      if (!force && newest?.content === packed.meta.content) return newest;
      const meta = {...packed.meta, n: await places.nextNumber()}, {bytes} = packed;
      const fixed = await pinned();
      if (vault) {
        const save = async () => {
          const kept = await vault.list();
          await vault.save(meta, bytes, toDrop([...kept, meta], {answers: good.reviews.length, pinned: fixed}));
        };
        try { await save(); } catch (error) { if (!isQuotaError(error) || !await makeRoom()) throw error; await save(); }
        const back = await vault.bytes(meta.id);
        if (!back || await checksum(back) !== meta.hash) { await vault.drop([meta.id]); throw new Error('Kopien ble ikke lagret riktig.'); }
      }
      const twice = await second.save(meta, bytes);
      if (!vault && !twice) throw new Error('Telefonen har ikke noe sted å legge kopien.');
      const before = (await note('baseline'))?.reviews || 0;
      await setNote('baseline', {reviews: Math.max(before, good.reviews.length), at: meta.at});
      await setNote('last', {at: meta.at, ok: true});
      return meta;
    } catch (error) {
      await setNote('last', {at: now().toISOString(), ok: false, message: error?.message || String(error)});
      throw error;
    }
  }
  const copy = (db, options) => inTurn(() => takeCopy(db, options));

  /** The day's copy. One is kept per day; `refresh` replaces it with what has been learned since. */
  async function daily(db, {refresh = false} = {}) {
    const newest = (await places.list())[0];
    if (!refresh && newest?.kind === 'daily' && newest.day === dayOf(now())) return newest;
    return copy(db, {kind: 'daily'});
  }

  /** Opens a copy from whichever place still has it whole. */
  async function open(meta) {
    let failure = new Error('Kopien finnes ikke lenger på telefonen.');
    for (const bytes of await places.sources(meta.id)) try { return await openCopy(meta, bytes); } catch (error) { failure = error; }
    throw failure;
  }

  /** Moves damaged records out of the app's way and puts a good version back when there is one. */
  async function repair(db, all, good, schedule) {
    const damaged = all.slice(0, ASIDE_MAX);
    let older = null;
    for (const meta of (await places.list()).slice(0, 3)) try { older = await open(meta); break; } catch { /* Try the one before. */ }
    const at = now().toISOString(), back = [];
    for (const {store, id} of damaged) {
      if (!id || store === 'logs' || (store === 'sessions' && id === 'active')) continue;
      const replaced = (store === 'states' && schedule && rebuildState(id, good.reviews, schedule)) || older?.[store].find(row => row.id === id);
      if (replaced) back.push({store, record: replaced});
    }
    await vault.setAside(damaged.map(({store, id, record}) => ({id: `${store}:${id}`, store, at, mended: back.some(row => row.store === store && row.record.id === id), ...(record === undefined ? {} : {record})})));
    // Only now, when they are kept, are they taken out of the app's own database. One that could not be read at all
    // cannot be kept, so it stays where it is unless there is a good version to put in its place.
    await transaction(db, [...new Set(damaged.map(row => row.store))], tx => {
      for (const {store, key, record} of damaged) if (key !== undefined && record !== undefined) tx.objectStore(store).delete(key);
      for (const {store, record} of back) tx.objectStore(store).put(record);
    });
    for (const {store, record} of back) good[store].push(record);
    return back;
  }

  /**
   * The check at every start. Returns the usable history, and says what was set aside and what is missing compared
   * with the copies. Stops the start when the history cannot be read or a large part of it is gone.
   */
  async function examine(db, {schedule = null} = {}) {
    const read = await wholeHistory(db), {good, bad} = sortRecords(read.stores);
    const damaged = [...bad.map(row => ({...row, key: row.record?.id})), ...read.unread.map(row => ({...row, key: row.id}))];
    let mended = [];
    if (damaged.length && vault) try {
      mended = await repair(db, damaged, good, schedule);
      await logEvent(db, 'safety', `${damaged.length} skadde oppføringer er lagt til side. ${mended.length} er satt tilbake fra svarene eller en kopi.`, 'warning', {damaged: damaged.map(({store, id}) => `${store}:${id}`).slice(0, 20)}).catch(() => {});
    } catch { /* They are left out on the screen all the same. */ }
    const copies = await places.list(), best = largest(copies);
    const answers = good.reviews.length;
    let expected = (await note('baseline'))?.reviews ?? copies[0]?.summary.reviews ?? 0;
    // Answers that were damaged are accounted for: they are set aside, not missing.
    const damagedAnswers = damaged.filter(row => row.store === 'reviews').length - mended.filter(row => row.store === 'reviews').length;
    if (damagedAnswers > 0 && expected) { expected = Math.max(answers, expected - damagedAnswers); await setNote('baseline', {reviews: expected, at: now().toISOString()}); }
    const lost = best && best.summary.reviews > answers ? expected - answers : 0;
    const missing = lost > 0 ? {answers: lost, here: answers, copy: best} : null;
    // New answers must not push out the copy that has the lost ones, however long it takes to decide.
    if (missing && !await note('kept')) {
      await setNote('kept', best.id);
      // Found only in the second place, where the next copies would write over it: it is given a place of its own.
      if (vault && best.place === 'second') try { const bytes = await second.bytes(best.id); if (bytes) await vault.save(best, bytes); } catch { /* It can still be brought in from where it is. */ }
    }
    if (missing && (!answers || lost >= Math.max(BIG_LOSS.answers, expected * BIG_LOSS.share)))
      throw new SafetyStop('missing', answers ? 'En stor del av historikken mangler.' : 'Historikken mangler.', missing);
    return {stores: good, aside: damaged.length, missing};
  }

  /** With the history itself in order, a place for copies that cannot be opened is made anew. */
  async function mendPlace() {
    if (vault) return;
    try { vault = await replaceVault(vaultName); problem = ''; } catch (error) { problem = error?.message || String(error); }
  }

  /** The first start of a release takes a copy before the release has changed anything. */
  async function newRelease(db) {
    const before = await note('app');
    if (before === app || !vault) return null;
    let taken = null;
    try { taken = await within(copy(db, {kind: 'before', label: before ? `Før utgave ${app}` : 'Den første kopien'}), 4000); } catch { /* The status shows that it failed. */ }
    await setNote('app', app);
    return taken;
  }

  /** The learner has seen that something is missing and goes on without it. The copies stay. */
  const accept = async db => setNote('baseline', {reviews: sortRecords((await wholeHistory(db)).stores).good.reviews.length, at: now().toISOString()});

  /**
   * Brings `stores` in, together with what is here ('merge') or instead of it ('replace'). What is here is copied
   * first; if that fails nothing is changed. Everything is written at once.
   */
  const bringIn = (db, stores, {mode, from = '', label = 'Før en kopi ble hentet inn'}) => inTurn(async () => {
    const {mergeStores} = await import('./merge.js');
    const theirs = sortRecords(stores).good;
    if (!hasHistory(theirs)) throw new Error('Kopien inneholder ingen svar.');
    const read = await readPersonal(db), mine = sortRecords(read.stores).good;
    let undo = null;
    if (hasHistory(mine) && !read.failed.some(name => ESSENTIAL.includes(name))) try { undo = await takeCopy(db, {kind: 'before', label}); }
    catch (error) { throw new Error(`Det som er her nå, kunne ikke kopieres først. Derfor er ingenting endret. ${error.message}`); }
    let next = theirs;
    if (mode === 'merge') next = mergeStores(mine, theirs);
    else for (const id of [FETCHED_RECORD, CHECK_RECORD]) {
      const own = mine.settings.find(item => item.id === id);
      if (own && !next.settings.some(item => item.id === id)) next = {...next, settings: [...next.settings, own]};
    }
    await restoreDatabase(db, {format: 'atlas-backup', version: BACKUP_VERSION, databaseVersion: DB_VERSION, stores: next});
    await setNote('kept', '');
    await setNote('restored', {at: now().toISOString(), mode, from, undo: undo?.id || ''});
    await setNote('baseline', {reviews: next.reviews.length, at: now().toISOString()});
    return {answers: next.reviews.length, added: next.reviews.length - mine.reviews.length};
  });

  /** Back to how it was before the last copy was brought in. That is itself copied first, so it can be undone too. */
  async function undo(db) {
    const last = await note('restored'), meta = last?.undo && (await places.list()).find(item => item.id === last.undo);
    if (!meta) throw new Error('Kopien fra før er ikke lenger på telefonen.');
    return bringIn(db, await open(meta), {mode: 'replace', from: meta.at, label: 'Før du angret'});
  }

  /** What a file outside the phone should hold: the history as it is, or the newest whole copy when it cannot be read. */
  async function forFile(db) {
    let stores = null, fetched = null;
    if (db) try { const read = await readPersonal(db); stores = sortRecords(read.stores).good; fetched = read.stores; } catch { /* Use a copy. */ }
    let source = 'phone';
    if (!hasHistory(stores)) for (const meta of await places.list()) try { stores = await open(meta); source = meta.at; break; } catch { /* Try the one before. */ }
    if (!stores) throw new Error('Det finnes ingenting som kan leses på telefonen.');
    let aside = [];
    try { aside = await vault?.aside() || []; } catch { /* The rest is what matters. */ }
    const loose = fetched ? sortRecords(fetched).bad.map(({store, id, record}) => ({id: `${store}:${id}`, store, record})) : [];
    return {format: 'atlas-backup', version: BACKUP_VERSION, databaseVersion: DB_VERSION, exportedAt: now().toISOString(), app, source, stores, ...(aside.length || loose.length ? {setAside: [...aside, ...loose]} : {})};
  }

  async function overview() {
    const copies = await places.list();
    let aside = [];
    try { aside = (await vault?.aside() || []).map(({at, mended}) => ({at, mended: Boolean(mended)})); } catch { /* Not worth a message of its own. */ }
    const [last, outside, restored, persist] = await Promise.all(['last', 'outside', 'restored', 'persist'].map(note));
    return {copies, last, outside, restored: restored && copies.some(item => item.id === restored.undo) ? restored : null, persist, aside, working: Boolean(vault) || copies.length > 0, problem};
  }

  return {copy, daily, examine, mendPlace, newRelease, accept, open, bringIn, undo, forFile, overview, makeRoom, note, setNote, list: places.list, close: () => vault?.close()};
}

/** Deletes the learner's damaged database and makes an empty one. Only ever after the learner has chosen a copy. */
export async function startOver(name = 'atlas-memory') {
  await within(new Promise((resolve, reject) => { const request = indexedDB.deleteDatabase(name); request.onsuccess = () => resolve(); request.onerror = () => reject(request.error); }), 8000)
    .catch(() => { throw new Error('Den skadde lagringen lot seg ikke fjerne. Lukk Atlas helt, åpne på nytt og prøv igjen. Kopiene er i behold.'); });
  return openDatabase(name);
}

/** Fetches the knowledge library and installs it from scratch, without touching anything personal. */
export async function reinstallLibrary(db, fetchImpl = fetch) {
  const load = async url => { const response = await fetchImpl(url, {cache: 'no-store'}); if (!response.ok) throw new Error('Kunnskapsbiblioteket kunne ikke hentes. Koble til nettet og prøv igjen.'); return response.text(); };
  const entry = JSON.parse(await load('/knowledge/manifest.json')).packages?.[0];
  if (typeof entry?.url !== 'string' || !entry.url.startsWith('/knowledge/')) throw new Error('Oversikten over kunnskapsbiblioteket kan ikke leses.');
  const text = await load(entry.url);
  if (await contentHash(text) !== entry.hash) throw new Error('Kunnskapsbiblioteket kom ikke helt fram. Prøv igjen.');
  await installPackage(db, JSON.parse(text), {hash: entry.hash}, {fresh: true});
}
