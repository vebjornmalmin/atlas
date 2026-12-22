import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import 'fake-indexeddb/auto';
import {openDatabase, get, put} from '../src/lib/storage.js';
import {buildRecognitionIndex} from '../src/lib/exercises.js';
import {knownNameSet} from '../src/lib/progression.js';
import {seeded} from '../src/lib/seeded.js';
import {createDeck, gamePool, givesAway, cardHistory, MET_SHARE} from '../src/lib/games/questions.js';
import {emptyRecord, finishRun, loadRecord, mergeGames, readRecord, recordId, saveRecord, RECENT_KEPT} from '../src/lib/games/record.js';
import {gameChests, readWins} from '../src/lib/games/rewards.js';
import {GAMES} from '../src/lib/games/registry.js';
import {GAME_IDS} from '../src/lib/games/ids.js';
import {readDraft, saveDraft} from '../src/lib/games/draft.js';
import {mergeStores} from '../src/lib/safety/merge.js';
import {syncChests, openChest, catalogueFor} from '../src/lib/chests/store.js';
import {readUiState, saveUiState} from '../src/lib/ui-state.js';

const data = JSON.parse(readFileSync(new URL('../public/knowledge/foundation.json', import.meta.url)));
const targets = data.targets, index = buildRecognitionIndex(targets), knownNames = knownNameSet(data);
const deckOf = (options = {}) => createDeck({targets, index, knownNames, ...options});
const now = new Date('2026-12-22T12:00:00');
const review = (id, days, right = true) => ({id: `r:${id}`, targetId: id, timestamp: new Date(now - days * 86400000).toISOString(), rating: right ? 3 : 1, correct: right});
let base = 0;
const fresh = () => openDatabase(`spill-${base++}`);

test('the pool holds cards that can be asked anywhere, and none about Holocaust', () => {
  const pool = gamePool(targets);
  assert.ok(pool.length > 1000);
  assert.ok(pool.every(card => card.id.startsWith('core:') && ['recognition', 'recall'].includes(card.mode) && card.unitId !== 'mh-holocaust' && card.explanation));
});

test('the picker keeps to subject, level and way of answering, and never repeats while there are others', () => {
  const deck = deckOf(), random = seeded('a'), asked = new Set();
  for (let i = 0; i < 60; i++) {
    const id = deck.pick({random, steps: [1, 2], domainId: 'geografi', exclude: asked}), card = deck.card(id);
    assert.equal(card.domainId, 'geografi'); assert.ok([1, 2].includes(card.step)); assert.ok(!asked.has(id)); asked.add(id);
  }
  assert.equal(deck.card(deck.pick({random, mode: 'recall', domainId: 'geografi'})).mode, 'recall');
  assert.equal(deck.card(deck.pick({random, unitId: 'vh-romerriket'})).unitId, 'vh-romerriket');
});

test('the picker gives a card even when nothing fits every wish, and null only when there are none', () => {
  const deck = deckOf(), everything = new Set(gamePool(targets).map(card => card.id));
  assert.ok(deck.pick({random: seeded('b'), exclude: everything}));
  assert.ok(deck.pick({random: seeded('b'), domainId: 'finnes-ikke', steps: [9]}));
  assert.equal(createDeck({targets: []}).pick({random: seeded('b')}), null);
});

test('cards the learner has met come first, and those missed last time most of all', () => {
  const cards = gamePool(targets).filter(card => card.domainId === 'geografi'), met = cards.slice(0, 20), missed = met.slice(0, 5);
  const deck = deckOf({now: now.getTime(), reviews: met.map((card, i) => review(card.id, 10, i >= 5))}), random = seeded('c');
  let old = 0, wrong = 0;
  for (let i = 0; i < 3000; i++) { const id = deck.pick({random, domainId: 'geografi'}); if (met.some(card => card.id === id)) old++; if (missed.some(card => card.id === id)) wrong++; }
  assert.ok(Math.abs(old / 3000 - MET_SHARE) < 0.05, `${old}`);
  assert.ok(wrong / old > 0.4 && wrong / old < 0.65, `${wrong / old}`);
});

test('what was asked in the last games is rarely asked again', () => {
  const cards = gamePool(targets).filter(card => card.domainId === 'romfart'), recent = cards.slice(0, 20).map(card => card.id);
  const deck = deckOf({recent}), random = seeded('d');
  let again = 0;
  for (let i = 0; i < 1000; i++) if (recent.includes(deck.pick({random, domainId: 'romfart'}))) again++;
  assert.ok(again < 120, `${again}`);
});

test('a card whose answer has already been read is left out', () => {
  const card = targets.find(item => item.id === 'core:vh-antikkens-hellas-alexandria');
  assert.ok(givesAway(card, 'byen alexandria ligger ved havet'));
  assert.ok(!givesAway(card, 'alexandrias havn'));
  const deck = deckOf(), random = seeded('e');
  for (let i = 0; i < 300; i++) assert.notEqual(deck.pick({random, unitId: 'vh-antikkens-hellas', shown: 'fra athen til alexandria'}), card.id);
});

test('a question never says which option is right, and is graded like the rest of Atlas', () => {
  const deck = deckOf(), choice = gamePool(targets).find(card => card.mode === 'recognition'), typed = targets.find(card => card.id === 'core:nh-forhistorie-kobber-tinn');
  const shown = deck.question(choice.id);
  assert.equal(shown.options.length, 4);
  assert.ok(shown.options.every(option => !('correct' in option)));
  assert.equal(deck.grade(choice.id, choice.id).correct, true);
  assert.equal(deck.grade(choice.id, shown.options.find(option => option.id !== choice.id).id).correct, false);
  assert.equal(deck.grade(typed.id, 'tinn og kobber').correct, true);
  assert.equal(deck.grade(typed.id, '').correct, false);
  assert.match(deck.grade(typed.id, 'kobber og tin').note, /Skrivemåten/);
  assert.equal(deck.grade('finnes-ikke', 'x').correct, false);
});

test('hints and the map take away different wrong options, and never the right one', () => {
  const deck = deckOf();
  for (const card of gamePool(targets).filter(item => item.mode === 'recognition').slice(0, 200)) {
    const gone = deck.removed(card.id, {hints: deck.hints(card.id).length, extra: true});
    assert.equal(new Set(gone).size, 2, card.id);
    assert.ok(!gone.includes(card.id));
  }
  assert.deepEqual(deck.removed('core:nh-forhistorie-kobber-tinn', {hints: 2, extra: true}), []);
});

test('the history ignores broken answers and uses the latest one', () => {
  const history = cardHistory([{targetId: 'a', timestamp: 'tull', correct: true}, null, {targetId: 'a', timestamp: '2026-12-01T10:00:00Z', correct: false}, {targetId: 'a', timestamp: '2026-11-01T10:00:00Z', correct: true}]);
  assert.equal(history.get('a').right, false);
});

test('every game in the registry has an ID, words, a drawing and a line for a run in progress', () => {
  assert.deepEqual(GAMES.map(game => game.id), GAME_IDS);
  const motifs = readFileSync(new URL('../src/lib/games/Motif.svelte', import.meta.url), 'utf8');
  for (const game of GAMES) {
    assert.ok(game.title && game.line && typeof game.load === 'function');
    assert.ok(motifs.includes(`name === '${game.motif}'`));
    for (const run of [{}, null, {resume: 3}]) assert.equal(typeof game.resume(run), 'string');
  }
});

// ---------- The record ----------

const damaged = [null, 4, 'tekst', [], {}, {run: 5}, {wins: 'x', best: [], recent: {}, finished: 7}, {wins: [null, {key: ''}, {key: 'a', at: 'tull'}], best: {a: null, b: {rank: 'x'}}, recent: [1, 'ok'], finished: [null, {}, {id: 'f'}]}];
test('a damaged record loses only the damaged parts', () => {
  for (const saved of damaged) { const {record, locked} = readRecord(saved, 'prøve'); assert.equal(locked, false); assert.equal(record.id, 'game:prøve'); assert.deepEqual(record.wins, []); }
  const {record, lost} = readRecord({...damaged.at(-1), run: {id: 'r'}, wins: [{key: 'k', at: now.toISOString(), label: 'Seier'}]}, 'prøve', () => { throw new Error('ødelagt'); });
  assert.deepEqual([record.recent, record.finished.length, record.wins.length, record.run, lost], [['ok'], 1, 1, null, true]);
});

test('a record from a newer version is not touched', () => {
  assert.equal(readRecord({id: 'game:prøve', version: 9, run: {}}, 'prøve').locked, true);
  assert.equal(mergeGames({id: 'game:prøve', version: 1}, {id: 'game:prøve', version: 9, ny: true}).ny, true);
});

test('a run that is finished does not come back from an old save', () => {
  assert.equal(readRecord({run: {id: 'r1'}, finished: [{id: 'r1'}]}, 'prøve').record.run, null);
});

test('finishing keeps the best result, the last cards and one win per key', () => {
  let record = emptyRecord('prøve');
  const done = (id, rank, win) => finishRun(record, {summary: {id}, bestKey: 'a', rank, best: {won: Boolean(win), step: win || 1}, win: win ? {key: `v${win}`, at: now.toISOString(), label: ''} : null, asked: [`k${id}`, 'felles']});
  record = done('1', 100, 1); record = done('2', 7, 0); record = done('3', 100, 1); record = done('3', 100, 1);
  assert.equal(record.best.a.rank, 100); assert.equal(record.best.a.cleared, 1);
  assert.equal(record.wins.length, 1); assert.equal(record.finished.length, 3);
  assert.deepEqual(record.recent, ['k1', 'k2', 'k3', 'felles']);
  for (let i = 0; i < 200; i++) record = done(`x${i}`, 1, 0);
  assert.equal(record.recent.length, RECENT_KEPT); assert.ok(record.finished.length <= 30);
});

test('two phones become one record: every win, the best result and the run played last', () => {
  const at = day => `2026-12-${String(day).padStart(2, "0")}T10:00:00.000Z`;
  const mine = {...emptyRecord('ekspedisjonen'), run: {id: 'min', updatedAt: at(10)}, wins: [{key: 'a', at: at(5), label: ''}], best: {silke: {rank: 5, cleared: 0, stops: 5}}, finished: [{id: 'deres-gamle', at: at(9)}], updatedAt: at(10)};
  const theirs = {...emptyRecord('ekspedisjonen'), run: {id: 'deres', updatedAt: at(12)}, wins: [{key: 'a', at: at(4), label: ''}, {key: 'b', at: at(6), label: ''}], best: {silke: {rank: 100, cleared: 1}, kyst: {rank: 3}}, updatedAt: at(12)};
  const merged = mergeGames(mine, theirs);
  assert.equal(merged.run.id, 'deres'); assert.deepEqual(merged.wins.map(win => win.key), ['a', 'b']); assert.equal(merged.wins[0].at, at(4));
  assert.deepEqual([merged.best.silke.rank, merged.best.silke.cleared, merged.best.kyst.rank], [100, 1, 3]);
  assert.equal(mergeGames(mine, {...theirs, run: {id: 'deres-gamle', updatedAt: at(20)}}).run.id, 'min');
  assert.deepEqual(mergeGames(merged, merged), merged);
  // The rule is the one the merging of whole histories uses, for this game and for ones that do not exist yet.
  const stores = settings => ({settings, reviews: [], states: [], sessions: [], logs: []});
  assert.equal(mergeStores(stores([mine]), stores([theirs])).settings.find(item => item.id === recordId('ekspedisjonen')).wins.length, 2);
  assert.equal(mergeStores(stores([{...mine, id: 'game:senere'}]), stores([{...theirs, id: 'game:senere'}])).settings[0].wins.length, 2);
});

test('the record is saved and read back from the database', async () => {
  const db = await fresh();
  assert.equal((await loadRecord(db, 'ekspedisjonen')).record.run, null);
  await saveRecord(db, {...emptyRecord('ekspedisjonen'), run: {id: 'r', resume: 'Underveis'}}, now);
  assert.equal((await loadRecord(db, 'ekspedisjonen')).record.run.resume, 'Underveis');
  assert.equal((await get(db, 'settings', 'game:ekspedisjonen')).updatedAt, now.toISOString());
  db.close();
});

// ---------- Chests ----------

const win = (key, at) => ({key, at: new Date(at).toISOString(), label: key});
test('games give at most one chest a day, and the next one the day after', () => {
  const wins = [win('a', '2026-12-20T09:00:00'), win('b', '2026-12-20T10:00:00'), win('c', '2026-12-20T11:00:00'), win('d', '2026-12-21T08:00:00')];
  const count = day => gameChests(wins, new Date(day)).length;
  assert.deepEqual(['2026-12-20T12:00:00', '2026-12-21T12:00:00', '2026-12-22T12:00:00', '2026-12-23T12:00:00', '2027-02-01T12:00:00'].map(count), [1, 2, 3, 4, 4]);
  assert.ok(gameChests(wins, now).every(event => event.type === 'tre'));
});
test('the days go right over a change of year and when the clock was ahead', () => {
  assert.equal(gameChests([win('a', '2026-12-31T22:00:00'), win('b', '2026-12-31T23:00:00')], new Date('2027-01-01T08:00:00')).length, 2);
  assert.equal(gameChests([win('a', '2031-01-01T10:00:00')], now).length, 1);
  assert.equal(gameChests([win('a', now), win('a', now)], now).length, 1);
});

test('a win gives one chest through the ledger, however often it is counted', async () => {
  const db = await fresh(), input = {pack: data, sessions: [], reviews: [], progress: null};
  await syncChests(db, input, now);
  const save = wins => put(db, 'settings', {...emptyRecord('ekspedisjonen'), wins});
  await save([win('game:ekspedisjonen:silkeveien:1', '2026-12-22T10:00:00'), win('game:ekspedisjonen:manen:1', '2026-12-22T11:00:00')]);
  assert.equal((await readWins(db)).length, 2);
  const [first, second] = await Promise.all([syncChests(db, input, now), syncChests(db, input, now)]);
  assert.equal(first.granted.length + second.granted.length, 1);
  const id = 'chest:game:ekspedisjonen:silkeveien:1', catalogue = catalogueFor(data);
  const opened = await openChest(db, id, catalogue, now);
  assert.equal(opened.chest.results.length, 3);
  assert.equal((await syncChests(db, input, now)).granted.length, 0);
  // The second win waited for the next day, and is given once.
  assert.deepEqual((await syncChests(db, input, new Date('2026-12-23T08:00:00'))).granted.map(chest => chest.id), ['chest:game:ekspedisjonen:manen:1']);
  assert.equal((await syncChests(db, input, new Date('2026-12-24T08:00:00'))).granted.length, 0);
  db.close();
});

// ---------- Small things kept on the phone ----------

const storage = () => { const map = new Map(); return {getItem: key => map.get(key) ?? null, setItem: (key, value) => map.set(key, String(value)), removeItem: key => map.delete(key)}; };
test('a typed answer is kept for its own question only', () => {
  const store = storage();
  saveDraft(store, 'r:1', 'Kobb'); assert.equal(readDraft(store, 'r:1'), 'Kobb'); assert.equal(readDraft(store, 'r:2'), '');
  saveDraft(store, 'r:1', ''); assert.equal(readDraft(store, 'r:1'), '');
  store.setItem('atlas-game-draft', '{ødelagt'); assert.equal(readDraft(store, 'r:1'), '');
});
test('the open game is remembered with the place, and let go after a long break', () => {
  const store = storage();
  saveUiState(store, {view: 'spill', game: 'ekspedisjonen'}, now.getTime());
  assert.deepEqual([readUiState(store, now.getTime() + 3600e3).view, readUiState(store, now.getTime() + 3600e3).game], ['spill', 'ekspedisjonen']);
  assert.deepEqual([readUiState(store, now.getTime() + 13 * 3600e3).view, readUiState(store, now.getTime() + 13 * 3600e3).game], ['today', '']);
});
