import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import 'fake-indexeddb/auto';
import {openDatabase, all, get, put, readPersonal, recordReview, restoreDatabase, exportDatabase, installPackage, setRoomMaker, transaction, isConnectionError} from '../src/lib/storage.js';
import {DEFAULT_PREFERENCES, scheduleReview} from '../src/lib/learning.js';
import {isUsable, readPreferences, rebuildState, sortRecords} from '../src/lib/safety/records.js';
import {checksum, openCopy, packCopy, summarize, toDrop, weekOf} from '../src/lib/safety/copies.js';
import {compareStores, mergeStores} from '../src/lib/safety/merge.js';
import {openVault, secondPlace} from '../src/lib/safety/vault.js';
import {SafetyStop, createSafety, reinstallLibrary, startOver} from '../src/lib/safety/safety.js';
import {handOver, makeFile, readFile, saveOutside} from '../src/lib/safety/outside.js';
import {asideLabel, contentsLabel, outsideDue, statusOf, whenLabel} from '../src/lib/safety/wording.js';
import {STARTS_LIMIT, forgetPlace, startFinished, startsInRow} from '../src/lib/safety/starts.js';
import {grantEarned, mergeRecords, readRecord} from '../src/lib/chests/record.js';
import {buildCatalogue} from '../src/lib/chests/catalogue.js';

const pack = JSON.parse(readFileSync(new URL('../public/knowledge/foundation.json', import.meta.url), 'utf8'));
const at = (day, hour = 10, minute = 0) => new Date(2026, 10, day, hour, minute).toISOString();
const answer = (n, extra = {}) => ({id: `s1:${n}`, targetId: `card-${n % 7}`, schedulerId: `card-${n % 7}`, rating: 3, timestamp: at(1 + Math.floor(n / 10), 9, n % 60), correct: true, ...extra});
const answers = (count, from = 0, extra) => Array.from({length: count}, (_, i) => answer(from + i, extra));
const plan = (id, day, extra = {}) => ({...scheduleReview(id, null, 3, new Date(2026, 10, day)).card, ...extra});

// Cache Storage as the phone has it, in memory.
function fakeCaches() {
  const stores = new Map();
  const key = request => new URL(typeof request === 'string' ? request : request.url, 'https://atlas.test').pathname;
  return {stores,
    async open(name) { if (!stores.has(name)) stores.set(name, new Map()); const map = stores.get(name); return {match: async request => map.get(key(request))?.clone(), put: async (request, response) => { map.set(key(request), response); }}; },
    async keys() { return [...stores.keys()]; }, async has(name) { return stores.has(name); }, async delete(name) { return stores.delete(name); },
    async match(request) { for (const map of stores.values()) if (map.has(key(request))) return map.get(key(request)).clone(); }};
}
let clock;
async function setup(t, {reviews = answers(20), states = [plan('card-1', 1)], extra = {}, storage = fakeCaches()} = {}) {
  const id = crypto.randomUUID(), db = await openDatabase(`main-${id}`);
  await transaction(db, ['reviews', 'states'], tx => { for (const row of reviews) tx.objectStore('reviews').put(row); for (const row of states) tx.objectStore('states').put(row); });
  for (const [store, rows] of Object.entries(extra)) for (const row of rows) await put(db, store, row);
  clock = new Date(2026, 11, 1, 14, 5);
  const options = {app: '1.13.0', vaultName: `vault-${id}`, storage, now: () => clock, pause: async () => {}};
  const safety = await createSafety(options);
  t.after(() => { db.close(); safety.close(); });
  return {db, safety, storage, options, name: `main-${id}`};
}
const damage = async (safety, options, change) => { const vault = await openVault(options.vaultName); const [meta] = (await vault.list()).slice(-1); const bytes = change(await vault.bytes(meta.id)); await vault.save(meta, bytes); vault.close(); return meta; };

test('a copy holds the history, is checked against its checksum, and is not taken twice of the same', async t => {
  const {db, safety} = await setup(t, {extra: {settings: [{id: 'preferences', theme: 'dark'}, {id: 'source-content', records: [{entityId: 'x', media: {bytes: 9}}]}, {id: 'updates', checkedAt: at(1)}], sessions: [{id: 'a', sessionId: 'a', status: 'completed'}]}});
  const meta = await safety.daily(db), stores = await safety.open(meta);
  assert.equal(stores.reviews.length, 20); assert.equal(stores.states.length, 1); assert.equal(stores.sessions.length, 1);
  assert.deepEqual(stores.settings.map(item => item.id), ['preferences'], 'fetched pictures and the check time stay out');
  assert.equal(meta.summary.reviews, 20); assert.equal(meta.day, '2026-12-01');
  assert.equal((await safety.copy(db, {kind: 'before', label: 'x'})).id, meta.id);
  await put(db, 'logs', {id: 'l', timestamp: at(2), message: 'bare loggen'});
  assert.equal((await safety.copy(db)).id, meta.id, 'the log alone is not a change');
  await put(db, 'reviews', answer(99));
  assert.equal((await safety.daily(db)).id, meta.id, 'one a day');
  const next = await safety.daily(db, {refresh: true});
  assert.equal(next.summary.reviews, 21);
  assert.deepEqual((await safety.list()).map(copy => copy.id), [next.id], 'the day has one copy, the newest');
});

test('an empty history is never copied and never pushes a real copy out', async t => {
  const {db, safety} = await setup(t);
  const meta = await safety.daily(db);
  await transaction(db, ['reviews', 'states'], tx => { tx.objectStore('reviews').clear(); tx.objectStore('states').clear(); });
  clock = new Date(2026, 11, 2, 9);
  assert.equal(await safety.daily(db), null);
  await assert.rejects(safety.examine(db), {kind: 'missing'}); await safety.accept(db);
  // Starting afresh for weeks does not wear out the copy with everything in it.
  for (let day = 3; day < 28; day++) { clock = new Date(2026, 11, day, 9); await put(db, 'reviews', answer(500 + day)); await safety.daily(db); }
  assert.ok((await safety.list()).some(copy => copy.id === meta.id));
});

test('rotation keeps seven days, four weeks, three before something big, the newest, the richest and the undo copy', () => {
  const copies = [];
  for (let n = 1; n <= 80; n++) { const day = new Date(Date.UTC(2026, 8, n, 12)).toISOString().slice(0, 10); copies.push({id: `d${n}`, n: copies.length + 1, kind: 'daily', day, at: `${day}T10:00:00Z`, size: 10, summary: {reviews: n}}); }
  for (let n = 1; n <= 6; n++) copies.push({id: `b${n}`, n: copies.length + 1, kind: 'before', day: '2026-11-20', at: '2026-11-20T10:00:00Z', size: 10, summary: {reviews: 80}});
  const kept = options => { const drop = new Set(toDrop(copies, options)); return copies.filter(copy => !drop.has(copy.id)).map(copy => copy.id); };
  const plain = kept({answers: 80});
  assert.deepEqual(plain.filter(id => id.startsWith('b')), ['b4', 'b5', 'b6']);
  const daily = plain.filter(id => id.startsWith('d'));
  assert.deepEqual(daily.slice(-7), ['d74', 'd75', 'd76', 'd77', 'd78', 'd79', 'd80']);
  assert.equal(daily.length, 11);
  assert.equal(new Set(daily.slice(0, 4).map(id => weekOf(copies.find(copy => copy.id === id).day))).size, 4);
  assert.ok(kept({answers: 80, pinned: ['b1']}).includes('b1'));
  copies.find(copy => copy.id === 'd2').summary.reviews = 900;
  assert.ok(kept({answers: 80}).includes('d2')); assert.ok(!kept({answers: 900}).includes('d2'));
  const small = kept({answers: 80, maxBytes: 40});
  assert.deepEqual(small, ['d2', 'd79', 'd80', 'b6']);
  assert.deepEqual(kept({answers: 80, maxBytes: 1}), ['d2', 'b6'], 'never below the newest and the richest');
  // The clock set back does not make the newest copy the oldest.
  assert.ok(!toDrop([...copies, {id: 'back', n: 999, kind: 'daily', day: '2020-01-01', at: '2020-01-01T10:00:00Z', size: 10, summary: {reviews: 1}}]).includes('back'));
});

test('a truncated copy and one with a wrong checksum are refused, and the second place takes over', async t => {
  const {db, safety, options, storage} = await setup(t);
  const meta = await safety.daily(db);
  let whole; await damage(safety, options, bytes => whole = bytes);
  for (const [change, message] of [[bytes => bytes.slice(0, -40), /ikke hel/], [bytes => { bytes = bytes.slice(); bytes[30] ^= 255; return bytes; }, /skadet/]]) {
    await damage(safety, options, change);
    assert.equal((await safety.open(meta)).reviews.length, 20, 'read from the second place');
    const alone = await createSafety({...options, storage: fakeCaches()});
    await assert.rejects(alone.open(meta), message); alone.close();
    await damage(safety, options, () => whole);
  }
  // The vault gone altogether: the copy is still listed and can be opened.
  safety.close(); await new Promise(resolve => { indexedDB.deleteDatabase(options.vaultName).onsuccess = resolve; });
  const again = await createSafety(options); t.after(() => again.close());
  assert.deepEqual((await again.list()).map(copy => copy.id), [meta.id]);
  assert.equal((await again.open(meta)).reviews.length, 20);
  assert.equal((await secondPlace(storage).list()).length, 1);
  // With the history gone as well, going on without it must not let new copies write over the only good one.
  await transaction(db, ['reviews', 'states'], tx => { tx.objectStore('reviews').clear(); tx.objectStore('states').clear(); });
  await assert.rejects(again.examine(db), {kind: 'missing'}); await again.accept(db);
  for (let day = 2; day < 16; day++) { clock = new Date(2026, 11, day, 9); await put(db, 'reviews', answer(700 + day)); await again.daily(db); }
  assert.equal((await again.open((await again.list()).find(copy => copy.id === meta.id))).reviews.length, 20);
});

test('a copy interrupted half way leaves nothing, and the one before is untouched', async t => {
  const {db, safety} = await setup(t);
  const meta = await safety.daily(db);
  await put(db, 'reviews', answer(77)); clock = new Date(2026, 11, 2, 8);
  const original = IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put = function (value, ...rest) { if (this.name === 'copies') throw new Error('Appen ble lukket.'); return original.call(this, value, ...rest); };
  try { await assert.rejects(safety.daily(db), /lukket/); } finally { IDBObjectStore.prototype.put = original; }
  assert.deepEqual((await safety.list()).map(copy => copy.id), [meta.id]);
  const info = await safety.overview();
  assert.equal(info.last.ok, false); assert.match(statusOf({...info, answers: 21}, clock).text, /ikke lagret/);
  await safety.daily(db);
  assert.equal(statusOf({...await safety.overview(), answers: 21}, clock).text, 'Alt er trygt. Siste kopi i dag 08.00.');
});

test('damaged records are set aside, mended from the answers or a copy, and kept for the file', async t => {
  const reviews = [answer(0, {targetId: 'card-9', schedulerId: 'card-9'}), ...answers(20, 1)], card = scheduleReview('card-9', null, 3, new Date(reviews[0].timestamp)).card;
  const {db, safety} = await setup(t, {reviews, states: [card, plan('gammel', 3)], extra: {sessions: [{id: 'active', sessionId: 's9', status: 'active', queue: [{id: 'x'}], index: 0, results: []}]}});
  await safety.daily(db);
  await put(db, 'states', {...card, due: 'tull'}); await put(db, 'states', {id: 'gammel', due: null});
  await put(db, 'reviews', {id: 's1:3', targetId: 'card-3'}); await put(db, 'reviews', {id: 'ukjent', rating: 9});
  await put(db, 'sessions', {id: 'active', status: 'active', queue: 'tull'});
  const health = await safety.examine(db, {schedule: scheduleReview});
  assert.equal(health.aside, 5); assert.equal(health.missing, null);
  assert.equal(health.stores.reviews.length, 21); assert.ok(health.stores.reviews.every(row => isUsable('reviews', row)));
  assert.deepEqual(await get(db, 'states', 'card-9'), card, 'worked out from the answers');
  assert.equal((await get(db, 'states', 'gammel')).due, plan('gammel', 3).due, 'fetched from the copy');
  assert.equal(await get(db, 'reviews', 'ukjent'), undefined); assert.equal(await get(db, 'sessions', 'active'), undefined);
  assert.equal((await safety.overview()).aside.length, 5);
  assert.equal(asideLabel((await safety.overview()).aside, clock).replace(/\u00a0/g, ' '), '5 skadde oppføringer er lagt til side, og 3 av dem er satt tilbake. Resten av historikken er i orden.');
  assert.equal(asideLabel([{at: clock, mended: true}], clock), 'Atlas fant 1 skadd oppføring og satte den tilbake slik den var.');
  const file = await safety.forFile(db);
  assert.ok(file.setAside.some(row => row.id === 'reviews:ukjent' && row.record.rating === 9));
  assert.equal((await safety.examine(db)).aside, 0, 'the next start finds nothing wrong');
});

test('without a place for copies, damaged records are only left out, never deleted', async t => {
  const {db, options} = await setup(t);
  await put(db, 'reviews', {id: 'skadet', rating: 9});
  const open = indexedDB.open; indexedDB.open = () => { throw new DOMException('Internal error', 'UnknownError'); };
  let safety; try { safety = await createSafety({...options, storage: null}); } finally { indexedDB.open = open; }
  const health = await safety.examine(db);
  assert.equal(health.stores.reviews.length, 20); assert.equal((await get(db, 'reviews', 'skadet')).rating, 9);
  await assert.rejects(safety.copy(db), /noe sted/);
  assert.match(statusOf({...await safety.overview(), answers: 20}).text, /Lagre en kopi i Filer/);
  await safety.mendPlace(); t.after(() => safety.close());
  assert.equal((await safety.copy(db)).summary.reviews, 20);
});

test('one unreadable record does not take the others with it, and is not deleted', async t => {
  const {db, safety} = await setup(t);
  const getAll = IDBObjectStore.prototype.getAll, getOne = IDBObjectStore.prototype.get;
  IDBObjectStore.prototype.getAll = function (...args) { if (this.name === 'reviews') throw new DOMException('Unable to deserialize', 'DataError'); return getAll.apply(this, args); };
  IDBObjectStore.prototype.get = function (key) { if (this.name === 'reviews' && key === 's1:4') throw new DOMException('Unable to deserialize', 'DataError'); return getOne.call(this, key); };
  try {
    const read = await readPersonal(db);
    assert.equal(read.stores.reviews.length, 19); assert.deepEqual(read.unread, [{store: 'reviews', id: 's1:4'}]); assert.deepEqual(read.failed, []);
    const alone = await safety.examine(db);
    assert.equal(alone.stores.reviews.length, 19); assert.equal(alone.aside, 1);
    IDBObjectStore.prototype.get = function (key) { return this.name === 'reviews' ? {} : getOne.call(this, key); };
    const silent = await readPersonal(db, {wait: 30});
    assert.deepEqual(silent.failed, ['reviews']); assert.deepEqual(silent.unread, [], 'no answer is not taken for damage');
  } finally { IDBObjectStore.prototype.getAll = getAll; IDBObjectStore.prototype.get = getOne; }
  assert.equal((await all(db, 'reviews')).length, 20);
});

test('a missing history stops the start and offers the copy; nothing is written by itself', async t => {
  const {db, safety} = await setup(t);
  const meta = await safety.daily(db);
  await transaction(db, ['reviews', 'states'], tx => { tx.objectStore('reviews').clear(); tx.objectStore('states').clear(); });
  await assert.rejects(safety.examine(db), error => error instanceof SafetyStop && error.kind === 'missing' && error.details.copy.id === meta.id && error.details.answers === 20);
  assert.equal((await all(db, 'reviews')).length, 0);
  // Going on without it is a choice that is remembered, and the copy stays.
  await safety.accept(db);
  assert.equal((await safety.examine(db)).missing, null);
  assert.equal((await safety.list()).length, 1);
  await safety.bringIn(db, await safety.open(meta), {mode: 'replace', from: meta.at});
  assert.equal((await safety.examine(db)).stores.reviews.length, 20);
});

test('a few missing answers do not stop the start, but are told and can be fetched', async t => {
  const {db, safety} = await setup(t, {reviews: answers(60)});
  const meta = await safety.daily(db);
  await transaction(db, ['reviews'], tx => tx.objectStore('reviews').delete('s1:5'));
  const {missing} = await safety.examine(db);
  assert.equal(missing.answers, 1);
  assert.match(statusOf({...await safety.overview(), answers: 59, missing}).text, /1 svar som finnes i en kopi/);
  await safety.bringIn(db, await safety.open(missing.copy), {mode: 'merge', from: meta.at});
  assert.equal((await safety.examine(db)).missing, null);
});

test('an unreadable history stops the start; a first start with nothing does not', async t => {
  const {db, safety} = await setup(t, {reviews: [], states: []});
  assert.equal((await safety.examine(db)).stores.reviews.length, 0);
  assert.equal(await safety.newRelease(db), null);
  const original = IDBObjectStore.prototype.getAll, keys = IDBObjectStore.prototype.getAllKeys;
  IDBObjectStore.prototype.getAll = IDBObjectStore.prototype.getAllKeys = function (...args) { if (this.name === 'states') throw new DOMException('Disk image is malformed', 'UnknownError'); return original.apply(this, args); };
  try { await assert.rejects(safety.examine(db), error => error.kind === 'unreadable'); await assert.rejects(safety.copy(db), /kan ikke leses/); }
  finally { IDBObjectStore.prototype.getAll = original; IDBObjectStore.prototype.getAllKeys = keys; }
});

test('no room: old copies give way to the answer, and the write is tried once more', async t => {
  const {db, safety} = await setup(t);
  for (let day = 1; day < 6; day++) { clock = new Date(2026, 11, day, 9); await put(db, 'reviews', answer(200 + day)); await safety.daily(db); }
  assert.equal((await safety.list()).length, 5);
  setRoomMaker(() => safety.makeRoom()); t.after(() => setRoomMaker(null));
  const original = IDBObjectStore.prototype.add; let refused = 0;
  IDBObjectStore.prototype.add = function (...args) { if (!refused++) { const error = new DOMException('Full', 'QuotaExceededError'); this.transaction.abort(); Object.defineProperty(this.transaction, 'error', {value: error}); return {}; } return original.apply(this, args); };
  let applied; try { applied = await recordReview(db, plan('ny', 5), answer(300)); } finally { IDBObjectStore.prototype.add = original; }
  assert.equal(applied, true); assert.equal((await get(db, 'reviews', 's1:300')).rating, 3);
  assert.equal((await safety.list()).length, 1, 'the newest is kept');
  // Nothing more to give up: the failure is told, not hidden.
  const putter = IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put = function () { throw new DOMException('Full', 'QuotaExceededError'); };
  try { await assert.rejects(put(db, 'settings', {id: 'x'}), {name: 'QuotaExceededError'}); await assert.rejects(safety.copy(db), {name: 'QuotaExceededError'}); } finally { IDBObjectStore.prototype.put = putter; }
  assert.equal((await safety.list()).length, 1);
});

test('two phones merged: every answer once, the latest plan per card, both sessions kept', async t => {
  const shared = answers(10), session = (id, extra) => ({id: 'active', sessionId: id, status: 'active', title: 'Fri quiz', queue: [{id: 'a'}, {id: 'b'}, {id: 'c'}], index: 1, results: [{id: 'a'}], updatedAt: at(20), ...extra});
  const mine = {reviews: [...shared, answer(50, {id: 'A:0'})], states: [plan('felles', 5), plan('bare-her', 1)], sessions: [session('A'), {id: 'gammel', sessionId: 'gammel', status: 'active', index: 1, queue: [{}, {}]}], settings: [{id: 'preferences', theme: 'dark'}], logs: []};
  const theirs = {reviews: [...shared, answer(51, {id: 'B:0'}), answer(52, {id: 'B:1'})], states: [plan('felles', 9), plan('bare-der', 2)], sessions: [session('B', {updatedAt: at(21)}), {id: 'gammel', sessionId: 'gammel', status: 'completed', completedAt: at(3), index: 2, queue: [{}, {}]}], settings: [{id: 'preferences', theme: 'light'}, {id: 'ekspedisjon', version: 1, sted: 4}], logs: []};
  const merged = mergeStores(mine, theirs);
  assert.equal(merged.reviews.length, 13); assert.equal(new Set(merged.reviews.map(row => row.id)).size, 13);
  assert.equal(merged.states.length, 3); assert.equal(merged.states.find(row => row.id === 'felles').last_review, plan('felles', 9).last_review);
  assert.equal(merged.sessions.find(row => row.id === 'active').sessionId, 'B', 'the one used last');
  assert.equal(merged.sessions.find(row => row.id === 'A').status, 'active', 'the other can be continued');
  assert.equal(merged.sessions.find(row => row.id === 'gammel').status, 'completed');
  assert.equal(merged.settings.find(item => item.id === 'preferences').theme, 'dark'); assert.equal(merged.settings.find(item => item.id === 'ekspedisjon').sted, 4);
  const twice = mergeStores(merged, theirs);
  assert.deepEqual(twice.reviews, merged.reviews); assert.equal(twice.sessions.length, merged.sessions.length);
  const other = mergeStores(theirs, mine);
  assert.deepEqual(other.reviews.map(row => row.id).sort(), merged.reviews.map(row => row.id).sort());
  assert.deepEqual(new Set(other.states.map(row => `${row.id}${row.last_review}`)), new Set(merged.states.map(row => `${row.id}${row.last_review}`)));
  assert.deepEqual(compareStores(mine, theirs), {onlyHere: 1, onlyThere: 2});
  // A new phone takes the choices along as well.
  assert.equal(mergeStores({settings: [{id: 'preferences', theme: 'system'}]}, theirs).settings.find(item => item.id === 'preferences').theme, 'light');
  const {db, safety} = await setup(t, {reviews: mine.reviews, states: mine.states});
  assert.equal((await safety.bringIn(db, theirs, {mode: 'merge'})).added, 2);
  assert.equal((await all(db, 'reviews')).length, 13);
});

test('chests from two phones: no chest, card or dust is counted twice, and none is lost', () => {
  const chest = (key, extra = {}) => ({id: `chest:${key}`, type: 'tre', from: 'session', label: 'x', at: at(1), cards: ['norway', 'japan'], ...extra});
  const opened = (dust, day = 2) => ({openedAt: at(day), results: [{id: 'norway', new: true, dust: 0}, {id: 'japan', new: false, dust}]});
  const record = extra => ({id: 'chests', version: 1, ledger: [], chests: [], owned: {}, dust: 0, dry: {epos: 0, legende: 0}, showing: '', ...extra});
  const own = (n, extra = {}) => ({n, at: at(1), title: 'x', ...extra});
  const mine = record({ledger: ['session:0', 'session:a', 'session:felles'], chests: [chest('session:a'), chest('session:felles', opened(10))], owned: {norway: own(2)}, dust: 110});
  const theirs = record({ledger: ['session:0', 'session:b', 'session:felles'], chests: [chest('session:b', opened(25)), chest('session:felles', opened(10))], owned: {norway: own(1), japan: own(3), kjopt: own(1, {paid: 50})}, dust: 75});
  const merged = mergeRecords(mine, theirs);
  assert.deepEqual([...merged.ledger].sort(), ['session:0', 'session:a', 'session:b', 'session:felles']);
  assert.deepEqual(merged.chests.map(item => [item.id, Boolean(item.openedAt)]).sort(), [['chest:session:a', false], ['chest:session:b', true], ['chest:session:felles', true]]);
  assert.deepEqual(Object.entries(merged.owned).map(([id, item]) => [id, item.n]).sort(), [['japan', 3], ['kjopt', 1], ['norway', 2]]);
  assert.equal(merged.dust, 110 + 25 - 50);
  assert.deepEqual(mergeRecords(merged, theirs), merged, 'the same copy brought in twice changes nothing');
  // An older copy of the same phone gives nothing back that has been spent since.
  const later = record({...mine, dust: 5, owned: {...mine.owned, kjopt: own(1, {paid: 125})}, ledger: [...mine.ledger, 'days:3']});
  assert.equal(mergeRecords(later, mine).dust, 5); assert.equal(mergeRecords(mine, later).dust, 5);
  // Opened on the other phone: not waiting here any more.
  const waiting = record({ledger: ['session:x'], chests: [chest('session:x')]}), used = record({ledger: ['session:x'], chests: [chest('session:x', opened(10))], owned: {norway: own(1)}, dust: 10});
  for (const both of [mergeRecords(waiting, used), mergeRecords(used, waiting)]) { assert.equal(both.chests.length, 1); assert.ok(both.chests[0].openedAt); assert.equal(both.dust, 10); }
  assert.equal(mergeRecords({id: 'chests', version: 7, x: 1}, mine).x, 1, 'a record from a newer app is left as it is');
});

test('answers from before the chests came do not pay out a flood of chests after a merge', () => {
  const catalogue = buildCatalogue(pack), first = grantEarned(undefined, {history: {reviews: answers(30), sessions: []}, catalogue, now: at(5)});
  const old = Array.from({length: 2000}, (_, n) => answer(n, {id: `gammel:${n}`, timestamp: at(1 + n % 25, 8)}));
  const merged = mergeStores({reviews: answers(30), settings: [first.record]}, {reviews: old, settings: []});
  const saved = merged.settings.find(item => item.id === 'chests');
  const next = grantEarned(saved, {history: {reviews: merged.reviews, sessions: []}, catalogue, now: at(6)});
  assert.equal(next.granted.length, 0); assert.deepEqual(next.record.chests, first.record.chests);
  assert.ok(next.record.ledger.includes('answers:2000'));
  const more = grantEarned(next.record, {history: {reviews: [...merged.reviews, ...answers(25, 5000)], sessions: []}, catalogue, now: at(7)});
  assert.equal(more.granted.length, 1);
  assert.ok(readRecord(next.record));
});

test('a restore can be undone, also after a restart, and the undo can be undone', async t => {
  const {db, safety, options} = await setup(t, {extra: {settings: [{id: 'preferences', theme: 'dark'}, {id: 'source-content', records: []}]}});
  const meta = await safety.daily(db); const before = await exportDatabase(db);
  await put(db, 'reviews', answer(40)); await put(db, 'settings', {id: 'preferences', theme: 'light'});
  const result = await safety.bringIn(db, await safety.open(meta), {mode: 'replace', from: meta.at});
  assert.equal(result.answers, 20); assert.deepEqual((await exportDatabase(db)).stores.settings, before.stores.settings, 'fetched pictures are kept');
  safety.close(); const again = await createSafety(options); t.after(() => again.close());
  assert.equal((await again.overview()).restored.mode, 'replace');
  assert.equal((await again.examine(db)).missing, null, 'an older copy brought in on purpose is not a loss');
  await again.undo(db);
  assert.equal((await all(db, 'reviews')).length, 21); assert.equal((await get(db, 'settings', 'preferences')).theme, 'light');
  await again.undo(db); assert.equal((await all(db, 'reviews')).length, 20);
});

test('when what is here cannot be copied first, nothing is changed', async t => {
  const {db, safety} = await setup(t);
  const meta = await safety.daily(db), stores = await safety.open(meta);
  await put(db, 'reviews', answer(41));
  const original = IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put = function (...args) { if (this.name === 'contents') throw new DOMException('Full', 'QuotaExceededError'); return original.apply(this, args); };
  try { await assert.rejects(safety.bringIn(db, stores, {mode: 'replace'}), /ingenting endret/); } finally { IDBObjectStore.prototype.put = original; }
  assert.equal((await all(db, 'reviews')).length, 21);
});

test('files: today’s, versions 1 and 2, partly damaged, cut off, changed, and from a newer app', async t => {
  const {db, safety} = await setup(t, {extra: {settings: [{id: 'preferences', theme: 'dark'}]}});
  const text = await (await makeFile(await safety.forFile(db), new Date(2026, 11, 1))).text(), read = await readFile(text);
  assert.equal(read.stores.reviews.length, 20); assert.equal(read.changed, false); assert.equal(read.damaged, 0);
  assert.equal((await readFile(text.replace('"theme":"dark"', '"theme":"lyst"'))).changed, true);
  await assert.rejects(readFile(text.slice(0, -100)), /ikke hel/); await assert.rejects(readFile('{}'), /ikke en kopi fra Atlas/); await assert.rejects(readFile('null'), /ikke en kopi/);
  await assert.rejects(readFile(JSON.stringify({...JSON.parse(text), version: 3})), /nyere utgave/);
  const second = await exportDatabase(db); assert.equal((await readFile(JSON.stringify(second))).stores.states.length, 1);
  const first = {...second, version: 1, stores: {...second.stores, packages: [{id: 'gammel'}], entities: [{id: 'e'}], relationships: [], targets: []}};
  first.stores = {...first.stores, reviews: [...first.stores.reviews, {id: 'skadet'}, null]};
  const old = await readFile(JSON.stringify(first));
  assert.equal(old.stores.reviews.length, 20); assert.equal(old.damaged, 2); assert.equal(old.stores.packages, undefined);
  await safety.bringIn(db, old.stores, {mode: 'merge'}); assert.equal((await all(db, 'reviews')).length, 20);
  // The new file is still one an older Atlas can restore.
  const other = await openDatabase(`gammel-${crypto.randomUUID()}`); t.after(() => other.close());
  await restoreDatabase(other, JSON.parse(text)); assert.equal((await all(other, 'reviews')).length, 20);
  await assert.rejects(readFile(JSON.stringify({...second, stores: {reviews: []}})), /ingen svar/);
});

test('the share sheet, cancelling, a phone that wants a new tap, and no share sheet at all', async t => {
  const file = new File(['x'], 'atlas-kopi.json'), fails = name => ({canShare: () => true, share: async () => { throw new DOMException('', name); }}), saved = [];
  assert.equal(await handOver(file, {nav: {canShare: () => true, share: async () => {}}}), 'shared');
  assert.equal(await handOver(file, {nav: fails('AbortError'), download: () => saved.push(1)}), 'cancelled');
  assert.equal(await handOver(file, {nav: fails('NotAllowedError'), download: () => saved.push(1)}), 'tap');
  assert.equal(await handOver(file, {nav: {}, download: () => saved.push(1)}), 'downloaded'); assert.equal(saved.length, 1);
  const {db, safety} = await setup(t);
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', {configurable: true, value: fails('AbortError')});
  try { await saveOutside(safety, db, {answers: 20}); assert.equal(await safety.note('outside'), undefined, 'a cancelled copy is not a copy');
    Object.defineProperty(globalThis, 'navigator', {configurable: true, value: {canShare: () => true, share: async () => {}}});
    await saveOutside(safety, db, {answers: 20, now: clock}); assert.equal((await safety.note('outside')).reviews, 20);
  } finally { Object.defineProperty(globalThis, 'navigator', previous); }
});

test('the reminder comes at most monthly, and only when there is much that exists nowhere else', () => {
  const now = new Date(2026, 11, 22), reviews = answers(150), days = n => new Date(now - n * 86400000).toISOString();
  assert.equal(outsideDue({reviews, now}), true); assert.equal(outsideDue({reviews: answers(99), now}), false);
  assert.equal(outsideDue({reviews, now, reminded: days(5)}), false); assert.equal(outsideDue({reviews, now, reminded: days(31)}), true);
  assert.equal(outsideDue({reviews, now, outside: {at: days(5), reviews: 0}}), false); assert.equal(outsideDue({reviews, now, outside: {at: days(90), reviews: 100}}), false);
  assert.equal(outsideDue({reviews, now, outside: {at: days(90), reviews: 40}}), true);
});

test('what the learner reads', () => {
  const now = new Date(2026, 11, 22, 15);
  assert.equal(whenLabel(new Date(2026, 11, 22, 14, 5), now), 'i dag 14.05'); assert.equal(whenLabel(new Date(2026, 11, 21, 9, 3), now), 'i går 09.03');
  assert.equal(whenLabel(new Date(2025, 11, 3, 9, 10), now), '3. desember 2025 09.10');
  assert.equal(contentsLabel({reviews: 1240, lastAnswer: new Date(2026, 11, 3).toISOString(), cards: 1, chests: 2}, now).replace(/\u00a0/g, ' '), '1 240 svar · sist øvd 3. desember · 1 samlekort · 2 uåpnede kister');
  assert.match(statusOf({copies: []}, now).text, /begynt å svare/); assert.equal(statusOf({copies: [], answers: 3, last: {ok: false}}, now).good, false);
});

test('preferences with damaged fields fall back field by field', () => {
  const read = readPreferences({id: 'preferences', collectionIds: 'tull', dailyMinutes: '5', theme: 'dark', relevance: {impact: 'x', locality: 0.7}, focusUnitId: 4, fremtid: {a: 1}, fromYear: 1800}, DEFAULT_PREFERENCES);
  assert.deepEqual(read.collectionIds, []); assert.equal(read.dailyMinutes, 5); assert.equal(read.theme, 'dark'); assert.equal(read.focusUnitId, undefined);
  assert.equal(read.relevance.locality, 0.7); assert.equal(read.relevance.impact, DEFAULT_PREFERENCES.relevance.impact); assert.deepEqual(read.fremtid, {a: 1}); assert.equal(read.fromYear, 1800);
  assert.deepEqual(readPreferences(null, DEFAULT_PREFERENCES), DEFAULT_PREFERENCES);
  assert.deepEqual(sortRecords(null).good.reviews, []);
});

test('a repetition plan worked out from the answers is the one that was lost', () => {
  let state = null; const reviews = [];
  for (const [day, rating] of [[1, 3], [3, 4], [9, 1], [10, 3]]) { const when = new Date(2026, 10, day, 9); state = scheduleReview('k', state, rating, when).card; reviews.push({id: `r${day}`, targetId: 'k:recognition', schedulerId: 'k', rating, timestamp: when.toISOString()}); }
  reviews.push({id: 'x', schedulerId: 'k', targetId: 'k', rating: 1, practice: true, timestamp: at(12)});
  assert.deepEqual(rebuildState('k', reviews.reverse(), scheduleReview), state); assert.equal(rebuildState('annet', reviews, scheduleReview), null);
});

test('a damaged database is replaced only when asked, and the library is installed without touching the history', async t => {
  const {db, safety, name} = await setup(t);
  const meta = await safety.daily(db), stores = await safety.open(meta); db.close();
  const fresh = await startOver(name); t.after(() => fresh.close());
  assert.equal((await all(fresh, 'reviews')).length, 0);
  await safety.bringIn(fresh, stores, {mode: 'replace'}); assert.equal((await all(fresh, 'reviews')).length, 20);
  const text = JSON.stringify(pack), hash = await checksum(new TextEncoder().encode(text));
  const site = (body = text) => async url => new Response(url.endsWith('manifest.json') ? JSON.stringify({packages: [{id: pack.id, url: '/knowledge/foundation.json', hash}]}) : body);
  await put(fresh, 'packages', {id: 'skadet', entities: null});
  await assert.rejects(reinstallLibrary(fresh, site(text.slice(0, 1000))), /ikke helt fram/); assert.equal((await all(fresh, 'packages'))[0].id, 'skadet');
  await reinstallLibrary(fresh, site());
  assert.deepEqual((await all(fresh, 'packages')).map(item => item.id), [pack.id]); assert.equal((await all(fresh, 'reviews')).length, 20);
  await installPackage(fresh, pack);
});

test('storage that never answers gives up, and a late answer leaves no open connection', async () => {
  const original = indexedDB.open, late = {closed: false, close() { this.closed = true; }}; let request;
  indexedDB.open = () => request = {};
  try { await assert.rejects(openDatabase('x', {wait: 20}), {name: 'TimeoutError'}); request.result = late; request.onsuccess(); assert.equal(late.closed, true); } finally { indexedDB.open = original; }
  assert.equal(isConnectionError(new DOMException('Connection to Indexed Database server lost. Refresh the page to try again', 'UnknownError')), true);
  assert.equal(isConnectionError(new DOMException('Unable to store record', 'UnknownError')), false);
});

test('a new release takes one copy before it changes anything', async t => {
  const {db, safety, options} = await setup(t);
  assert.equal((await safety.newRelease(db)).label, 'Den første kopien'); assert.equal(await safety.newRelease(db), null);
  await put(db, 'reviews', answer(60));
  const next = await createSafety({...options, app: '1.14.0'}); t.after(() => next.close());
  const meta = await next.newRelease(db); assert.equal(meta.kind, 'before'); assert.equal(meta.label, 'Før utgave 1.14.0');
});

test('starts that never finish are counted, and the place is forgotten but not the answer', () => {
  const saved = new Map(), storage = {getItem: key => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, value), removeItem: key => saved.delete(key)};
  const run = hide => { const listeners = {}; vm.runInNewContext(readFileSync(new URL('../public/start.js', import.meta.url), 'utf8'), {localStorage: storage, setTimeout: () => 1, clearTimeout() {}, addEventListener: (name, fn) => { listeners[name] = fn; }, document: {visibilityState: 'hidden'}}); if (hide) listeners.visibilitychange(); };
  run(true); assert.equal(startsInRow(storage), 0, 'leaving during the start is not a failure');
  run(); run(); assert.equal(startsInRow(storage), 2); run(); assert.equal(startsInRow(storage), STARTS_LIMIT);
  startFinished(storage); assert.equal(startsInRow(storage), 0); saved.set('atlas-start', 'tull'); assert.equal(startsInRow(storage), 0); run(); assert.equal(startsInRow(storage), 1);
  saved.set('atlas-ui', '{"view":"atlas"}'); saved.set('atlas-session-journal', JSON.stringify({sessionId: 's', index: 2, draft: {answer: 'halv'}, screen: true, view: 'today'}));
  forgetPlace(storage); assert.equal(saved.has('atlas-ui'), false); const journal = JSON.parse(saved.get('atlas-session-journal')); assert.equal(journal.screen, false); assert.equal(journal.draft.answer, 'halv');
  saved.set('atlas-session-journal', '{'); forgetPlace(storage);
});

function worker(cacheName, storage, {fail = false} = {}) {
  const handlers = {}, source = readFileSync(new URL('../scripts/service-worker.js', import.meta.url), 'utf8').replace('__CACHE__', cacheName).replace('__ASSETS__', '["/"]');
  const scope = {addEventListener: (name, fn) => { handlers[name] = fn; }, location: {origin: 'https://atlas.test'}, clients: {claim: async () => {}, get: async () => null}, skipWaiting() {}};
  const open = async name => { const cache = await storage.open(name); return {...cache, addAll: async () => { if (fail) throw new TypeError('Nettet falt ut'); await cache.put('/', new Response(cacheName)); }}; };
  vm.runInNewContext(source, {self: scope, caches: {...storage, open}, URL, Response, Request: class { constructor(url) { this.url = `https://atlas.test${url}`; } }, fetch: async () => new Response('nett')});
  const fire = async (name, event = {}) => { let work; handlers[name]({...event, waitUntil: promise => { work = promise; }, respondWith: promise => { work = promise; }}); return work; };
  return {fire, tell: async message => { let answer; await fire('message', {data: message, ports: [{postMessage: value => { answer = value; }}]}); return JSON.parse(JSON.stringify(answer)); },
    page: async () => (await fire('fetch', {request: {url: 'https://atlas.test/', method: 'GET', mode: 'navigate'}})).text()};
}
test('the previous release stays on the phone, can be used, and gives way to the next', async () => {
  const storage = fakeCaches(), start = async (name, options) => { const sw = worker(name, storage, options); await sw.fire('install'); await sw.fire('activate'); return sw; };
  const a = await start('atlas-release-a'); assert.deepEqual(await a.tell({type: 'RELEASE'}), {using: 'latest', previous: false});
  await assert.rejects(worker('atlas-release-b', storage, {fail: true}).fire('install')); assert.deepEqual(await storage.keys(), ['atlas-release-a'], 'half a download is removed');
  const c = await start('atlas-release-c'); assert.equal(await c.page(), 'atlas-release-c');
  await (await storage.open('atlas-copies')).put('/atlas-copies/1', new Response('kopi'));
  assert.deepEqual(await c.tell({type: 'USE_RELEASE', which: 'previous'}), {using: 'previous', previous: true}); assert.equal(await c.page(), 'atlas-release-a');
  assert.equal(await worker('atlas-release-c', storage).page(), 'atlas-release-a', 'remembered when the worker restarts');
  const d = await start('atlas-release-d'); assert.equal(await d.page(), 'atlas-release-d');
  assert.deepEqual((await storage.keys()).sort(), ['atlas-copies', 'atlas-release-a', 'atlas-release-d'], 'the one in use is kept, the one that failed is not, and the copies are never cleared');
  await d.tell({type: 'USE_RELEASE', which: 'previous'}); assert.equal((await d.tell({type: 'USE_RELEASE', which: 'latest'})).using, 'latest'); assert.equal(await d.page(), 'atlas-release-d');
});

test('a long history packs and opens again', async () => {
  const stores = {reviews: answers(6000), states: Array.from({length: 900}, (_, n) => plan(`k${n}`, 1)), sessions: [], settings: [], logs: []};
  const {meta, bytes} = await packCopy(stores), back = await openCopy(meta, bytes);
  assert.equal(back.reviews.length, 6000); assert.equal(back.states.length, 900); assert.ok(meta.zip && meta.size < 400000, `${meta.size}`);
  assert.equal(summarize(back).days, new Set(stores.reviews.map(row => new Date(row.timestamp).toDateString())).size);
});
