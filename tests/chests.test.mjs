import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import 'fake-indexeddb/auto';
import {openDatabase, put, get, exportDatabase, restoreDatabase, recordReview} from '../src/lib/storage.js';
import {curriculumProgress} from '../src/lib/progression.js';
import {buildCatalogue, cardHint, KINDS, RARITIES, RARITY_RANK} from '../src/lib/chests/catalogue.js';
import {CHESTS, DUST, GUARANTEE, WELCOME_MAX, drawCards, earnedEvents, priceOf, seeded, welcomeChests} from '../src/lib/chests/rules.js';
import {collectionProgress, emptyRecord, exchangeRecord, finishRecord, grantEarned, openRecord, readRecord, seeRecord, unfinishedChest, waitingChests, OPENED_KEPT} from '../src/lib/chests/record.js';
import {syncChests, openChest, loadChests, exchangeCard} from '../src/lib/chests/store.js';

const pack = JSON.parse(readFileSync(new URL('../public/knowledge/foundation.json', import.meta.url), 'utf8'));
const catalogue = buildCatalogue(pack);
const now = '2026-12-22T10:00:00.000Z';
const at = (day, hour = 10, minute = 0) => new Date(2026, 10, day, hour, minute).toISOString();
const review = (n, extra = {}) => ({id: `r${n}`, targetId: pack.targets.find(t => t.unitId).id, rating: 3, timestamp: at(1, 8, n % 60), correct: true, usedHint: false, learnedFirst: false, ...extra});
const reviewsOf = (count, extra) => Array.from({length: count}, (_, n) => review(n, extra));
const daily = (id, day, answers = 10, extra = {}) => ({id, sessionId: id, title: 'Dagens økt', status: 'completed', completedAt: at(day), results: [{id: 'lesson:nh-1814', lesson: true}, ...Array.from({length: answers}, (_, n) => ({id: `q${n}`}))], ...extra});
const history = extra => ({sessions: [], reviews: [], progress: null, units: [], ...extra});
const grant = (saved, extra) => grantEarned(saved, {history: history(extra), catalogue, now});

test('the catalogue covers every topic and leaves the registers out', () => {
  assert.ok(catalogue.cards.length > 400 && catalogue.cards.length < 900, `${catalogue.cards.length} cards`);
  for (const unit of pack.curriculum.units) assert.ok(catalogue.byId.has(`unit:${unit.id}`), unit.id);
  const types = new Map(pack.entities.map(e => [e.id, e.type]));
  for (const card of catalogue.cards) {
    assert.ok(!['municipality', 'award-event', 'county', 'city'].includes(types.get(card.id)), card.id);
    assert.ok(card.title && card.text.length >= 40 && card.sourceIds.length && KINDS[card.kind] && RARITY_RANK[card.rarity] !== undefined, card.id);
    assert.ok(!/undefined|null|NaN|\.\.|^\p{Ll}/u.test(card.text), `${card.id}: ${card.text}`);
    assert.ok(card.related.every(id => catalogue.byId.has(id)), card.id);
  }
  assert.equal(new Set(catalogue.cards.map(c => c.id)).size, catalogue.cards.length);
  assert.equal(catalogue.sets.reduce((n, set) => n + set.cards.length, 0), catalogue.cards.length);
});

test('the same package always gives the same cards, and rarity follows the connections', () => {
  assert.deepEqual(buildCatalogue(structuredClone(pack)).cards, catalogue.cards);
  const shuffled = structuredClone(pack); shuffled.entities.reverse(); shuffled.relationships.reverse();
  const again = buildCatalogue(shuffled);
  for (const card of catalogue.cards) assert.equal(again.byId.get(card.id)?.rarity, card.rarity, card.id);
  const countries = catalogue.cards.filter(c => c.kind === 'land');
  const least = rarity => Math.min(...countries.filter(c => c.rarity === rarity).map(c => c.connections)), most = rarity => Math.max(...countries.filter(c => c.rarity === rarity).map(c => c.connections));
  for (const [rare, common] of [['legende', 'epos'], ['epos', 'sjelden'], ['sjelden', 'vanlig']]) assert.ok(least(rare) >= most(common));
  assert.ok(catalogue.cards.filter(c => c.art).length === 5 && catalogue.cards.filter(c => c.art).every(c => RARITY_RANK[c.rarity] >= RARITY_RANK.epos));
  const shares = Object.fromEntries(RARITIES.map(r => [r.id, catalogue.cards.filter(c => c.rarity === r.id).length / catalogue.cards.length]));
  assert.ok(shares.vanlig > shares.sjelden && shares.sjelden > shares.epos && shares.epos > shares.legende);
});

test('a hint never gives away the name of a missing card', () => {
  for (const card of catalogue.cards) {
    const hint = cardHint(card, catalogue).toLowerCase();
    if (card.title.length > 4 && !catalogue.setById.get(card.set).title.toLowerCase().includes(card.title.toLowerCase())) assert.ok(!hint.includes(card.title.toLowerCase()) || /historie|filosofi/i.test(card.title), `${card.title}: ${hint}`);
  }
});

test('a package without curriculum, relations or perspectives gives an empty or smaller catalogue, not an error', () => {
  assert.equal(buildCatalogue({}).cards.length, 0);
  assert.equal(buildCatalogue(null).cards.length, 0);
  assert.ok(buildCatalogue({...pack, relationships: [], perspectives: null}).cards.length >= 120);
});

test('the daily session gives a chest that grows with the session, an extra one the same day a wooden chest', () => {
  const type = answers => earnedEvents(history({sessions: [daily('a', 1, answers)]}))[0]?.type;
  assert.deepEqual([6, 8, 14, 15, 20].map(type), ['tre', 'solv', 'solv', 'gull', 'gull']);
  assert.equal(type(0), undefined);
  const events = earnedEvents(history({sessions: [daily('a', 1, 10), daily('b', 1, 20, {completedAt: at(1, 20)}), daily('c', 2, 10)]}));
  assert.deepEqual(events.map(e => [e.key, e.type]), [['session:a', 'solv'], ['session:b', 'tre'], ['session:c', 'solv']]);
});

test('other quizzes, unfinished and closed sessions give nothing, and the two copies of a session count once', () => {
  const active = {...daily('a', 1), id: 'active', completedAt: undefined, updatedAt: at(1)};
  const events = earnedEvents(history({sessions: [active, daily('a', 1), daily('b', 2, 10, {title: 'Fri quiz'}), daily('c', 3, 10, {status: 'active'}), daily('d', 4, 10, {status: 'closed'}), null, {status: 'completed', title: 'Dagens økt'}]}));
  assert.deepEqual(events.map(e => e.key), ['session:a']);
});

test('answers count only when they were given without help', () => {
  const helped = [...reviewsOf(24), review(30, {usedHint: true}), review(31, {learnedFirst: true}), review(32, {selfApproved: true}), review(33, {sessionRetry: true}), review(34, {correct: null}), review(35, {correct: false})];
  assert.equal(earnedEvents(history({reviews: helped})).length, 0);
  assert.deepEqual(earnedEvents(history({reviews: [...helped, review(40)]})).map(e => e.key), ['answers:25']);
  assert.deepEqual(earnedEvents(history({reviews: reviewsOf(76)})).map(e => e.key), ['answers:25', 'answers:50', 'answers:75']);
});

test('days with practice need not be in a row, so a day off costs nothing', () => {
  const days = list => list.map((day, n) => review(n, {id: `d${day}`, timestamp: at(day), correct: false}));
  assert.deepEqual(earnedEvents(history({reviews: days([1, 2, 3])})).map(e => e.key), ['days:3']);
  assert.deepEqual(earnedEvents(history({reviews: days([1, 9, 27])})).map(e => e.key), ['days:3']);
  assert.deepEqual(earnedEvents(history({reviews: days([1, 1, 2])})).map(e => e.key), []);
  const long = Array.from({length: 205}, (_, n) => review(n, {timestamp: new Date(2026, 0, 1 + n, 12).toISOString(), correct: false}));
  assert.deepEqual(earnedEvents(history({reviews: long})).map(e => e.key), ['days:3', 'days:7', 'days:14', 'days:30', 'days:50', 'days:75', 'days:100', 'days:150', 'days:200']);
});

test('a topic gives a chest from its subject when the foundation holds, and again when it is secure', () => {
  const unit = pack.curriculum.units.find(u => u.id === 'nh-1814');
  const events = status => earnedEvents(history({units: [unit], progress: {units: new Map([[unit.id, {status, lastActivity: at(3)}]])}})).map(e => e.key);
  assert.deepEqual(events('practiced'), []);
  assert.deepEqual(events('grounded'), ['unit:nh-1814']);
  assert.deepEqual(events('complete'), ['unit:nh-1814']);
  assert.deepEqual(events('secure').sort(), ['secure:nh-1814', 'unit:nh-1814']);
  const start = grant(undefined, {}).record;
  const {granted} = grant(start, {units: [unit], progress: {units: new Map([[unit.id, {status: 'grounded', lastActivity: at(3)}]])}});
  assert.equal(granted[0].cards[0], 'unit:nh-1814');
  const own = granted[0].cards.filter(id => catalogue.byId.get(id).set === 'norgeshistorie').length;
  assert.ok(own >= 2, `${own} cards from the subject`);
});

test('nothing is given twice: replays, reloads, a status that falls and rises, damaged clocks', () => {
  let record = grant(undefined, {}).record;
  const earned = {sessions: [daily('a', 1)], reviews: reviewsOf(25)};
  const first = grant(record, earned);
  assert.deepEqual(first.granted.map(c => c.id).sort(), ['chest:answers:25', 'chest:session:a']);
  record = first.record;
  for (let i = 0; i < 5; i++) { const again = grant(JSON.parse(JSON.stringify(record)), earned); assert.equal(again.changed, false); assert.equal(again.granted.length, 0); }
  assert.equal(grant(record, {...earned, sessions: [daily('a', 1, 10, {completedAt: 'tull'})]}).granted.length, 0);
  assert.equal(grant(record, {}).granted.length, 0);
  record = openRecord(record, 'chest:session:a', {catalogue, now}).record;
  assert.equal(grant(record, earned).granted.length, 0);
  // Old opened chests are cleared away; the ledger still remembers them.
  const many = {sessions: Array.from({length: 60}, (_, n) => daily(`s${n}`, 1, 10, {completedAt: new Date(2026, 5, 1 + n, 12).toISOString()}))};
  record = grant(record, many).record;
  for (const chest of waitingChests(record)) record = openRecord(record, chest.id, {catalogue, now}).record;
  assert.equal(record.chests.length, OPENED_KEPT);
  assert.equal(grant(record, many).granted.length, 0);
});

test('someone with a long history gets a few welcome chests, not hundreds, and earns normally afterwards', () => {
  const sessions = Array.from({length: 90}, (_, n) => daily(`s${n}`, 1, 10, {completedAt: new Date(2026, 5, 1 + n, 12).toISOString()}));
  const long = {sessions, reviews: reviewsOf(1400)};
  const {record, granted} = grant(undefined, long);
  assert.equal(granted.length, WELCOME_MAX);
  assert.equal(granted[0].type, 'gull');
  assert.equal(grant(record, long).granted.length, 0);
  assert.deepEqual(grant(record, {...long, reviews: reviewsOf(1425)}).granted.map(c => c.id), ['chest:answers:1425']);
  assert.equal(grant(undefined, {reviews: reviewsOf(4)}).granted.length, 1);
  assert.equal(grant(undefined, {}).granted.length, 0);
  assert.equal(welcomeChests([], []).length, 0);
});

test('a chest holds the same cards every time it is worked out, all different, and as many as promised', () => {
  for (const type of Object.keys(CHESTS)) for (let n = 0; n < 40; n++) {
    const chest = {id: `chest:t${n}`, type}, a = drawCards({chest, catalogue}), b = drawCards({chest, catalogue});
    assert.deepEqual(a, b);
    assert.equal(a.cards.length, CHESTS[type].cards);
    assert.equal(new Set(a.cards).size, a.cards.length);
  }
  const random = seeded('x'); for (let i = 0; i < 1000; i++) { const v = random(); assert.ok(v >= 0 && v < 1); }
});

test('the chances shown in the app are the ones that apply', () => {
  for (const [type, kind] of Object.entries(CHESTS)) {
    assert.equal(Object.values(kind.odds).reduce((a, b) => a + b), 100);
    const count = Object.fromEntries(RARITIES.map(r => [r.id, 0])), rounds = 3000;
    // Without the guarantee, which only ever makes the rare ones more common.
    for (let n = 0; n < rounds; n++) for (const id of drawCards({chest: {id: `chest:o${n}`, type}, catalogue}).cards.slice(0)) count[catalogue.byId.get(id).rarity]++;
    const total = rounds * kind.cards;
    if (kind.sure) { assert.ok(count.epos + count.legende >= rounds); continue; }
    for (const {id} of RARITIES) assert.ok(Math.abs(100 * count[id] / total - kind.odds[id]) < 1.8, `${type} ${id}: ${(100 * count[id] / total).toFixed(1)} mot ${kind.odds[id]}`);
  }
});

test('luck never runs dry: an Epos within 12 cards and a Legende within 60', () => {
  let dry = {epos: 0, legende: 0}, sinceEpos = 0, sinceLegend = 0, worstEpos = 0, worstLegend = 0;
  for (let n = 0; n < 4000; n++) {
    // The order the cards were drawn in is not kept, so the test counts whole chests: the counters must stay below the limit.
    const drawn = drawCards({chest: {id: `chest:g${n}`, type: 'tre'}, catalogue, dry}); dry = drawn.dry;
    worstEpos = Math.max(worstEpos, dry.epos); worstLegend = Math.max(worstLegend, dry.legende);
    const ranks = drawn.cards.map(id => RARITY_RANK[catalogue.byId.get(id).rarity]);
    sinceEpos = ranks.some(r => r >= 2) ? 0 : sinceEpos + 3; sinceLegend = ranks.some(r => r === 3) ? 0 : sinceLegend + 3;
    assert.ok(sinceEpos < GUARANTEE.epos + 3 && sinceLegend < GUARANTEE.legende + 3);
  }
  assert.ok(worstEpos < GUARANTEE.epos && worstLegend < GUARANTEE.legende, `${worstEpos} ${worstLegend}`);
});

test('missing cards and subjects worked with lately come more often', () => {
  const half = new Set(catalogue.cards.filter((_, n) => n % 2).map(c => c.id));
  let fresh = 0, total = 0, litt = 0, plain = 0;
  for (let n = 0; n < 800; n++) {
    for (const id of drawCards({chest: {id: `chest:m${n}`, type: 'solv'}, catalogue, has: id => half.has(id)}).cards) { total++; if (!half.has(id)) fresh++; }
    litt += drawCards({chest: {id: `chest:l${n}`, type: 'solv'}, catalogue, recentDomains: new Set(['litteratur'])}).cards.filter(id => catalogue.byId.get(id).set === 'litteratur').length;
    plain += drawCards({chest: {id: `chest:l${n}`, type: 'solv'}, catalogue}).cards.filter(id => catalogue.byId.get(id).set === 'litteratur').length;
  }
  assert.ok(fresh / total > 0.7, `${fresh / total}`);
  assert.ok(litt > plain * 1.8, `${litt} mot ${plain}`);
});

test('opening gives the cards once; doubles become dust that buys a chosen card', () => {
  let record = grant(grant(undefined, {}).record, {sessions: [daily('a', 1)]}).record;
  const [first] = record.chests[0].cards;
  record = {...record, owned: {[first]: {n: 1, at: now, title: 'Fra før'}}};
  const opened = openRecord(record, 'chest:session:a', {catalogue, now});
  assert.equal(opened.record.owned[first].n, 2);
  assert.equal(opened.record.dust, DUST[catalogue.byId.get(first).rarity]);
  assert.equal(opened.chest.results.filter(r => r.new).length, 3);
  assert.equal(unfinishedChest(opened.record).id, 'chest:session:a');
  const again = openRecord(opened.record, 'chest:session:a', {catalogue, now});
  assert.equal(again.changed, false);
  assert.deepEqual(again.record.owned, opened.record.owned);
  assert.equal(unfinishedChest(finishRecord(opened.record, 'chest:session:a').record), null);
  const wanted = catalogue.cards.find(c => c.rarity === 'legende' && !opened.record.owned[c.id]);
  assert.equal(exchangeRecord({...opened.record, dust: priceOf('legende') - 1}, wanted.id, {catalogue, now}).changed, false);
  const bought = exchangeRecord({...opened.record, dust: priceOf('legende') + 7}, wanted.id, {catalogue, now});
  assert.equal(bought.record.dust, 7); assert.ok(bought.record.owned[wanted.id]);
  assert.equal(exchangeRecord({...bought.record, dust: 9999}, wanted.id, {catalogue, now}).changed, false);
  assert.equal(exchangeRecord({...bought.record, dust: 9999}, 'finnes-ikke', {catalogue, now}).changed, false);
  const seen = seeRecord(opened.record, Object.keys(opened.record.owned));
  assert.ok(Object.values(seen.record.owned).every(item => item.seen !== false)); assert.equal(seeRecord(seen.record, [first]).changed, false);
});

test('a card that has left Atlas is kept in the collection and replaced in an unopened chest', () => {
  let record = grant(grant(undefined, {}).record, {sessions: [daily('a', 1)]}).record;
  record.chests[0].cards[1] = 'finnes-ikke-mer';
  record.owned['gammelt-kort'] = {n: 1, at: now, title: 'Et gammelt kort'};
  const {record: next, chest} = openRecord(record, 'chest:session:a', {catalogue, now});
  assert.equal(chest.cards.length, 4);
  assert.ok(chest.cards.every(id => catalogue.byId.has(id)) && new Set(chest.cards).size === 4);
  const progress = collectionProgress(next, catalogue);
  assert.equal(progress.have, 4);
  assert.deepEqual(progress.retired, [{id: 'gammelt-kort', title: 'Et gammelt kort'}]);
  assert.ok(readRecord(next).owned['gammelt-kort']);
});

test('a damaged record keeps what can be read, and never pays out the history again', () => {
  assert.equal(readRecord(undefined), null);
  assert.equal(readRecord(null), null);
  const broken = readRecord({id: 'chests', version: 1, ledger: 'tull', chests: [null, {id: 'chest:session:a', type: 'solv', cards: ['norway', 4]}, {id: 'x', type: 'platina', cards: ['norway']}, {id: 'chest:session:a', type: 'gull', cards: ['japan']}], owned: {norway: {n: 'to'}, tull: 3}, dust: -5, dry: {epos: 9999}, showing: 'chest:session:a'});
  assert.deepEqual(broken.chests.map(c => [c.id, c.cards]), [['chest:session:a', ['norway']]]);
  assert.deepEqual(broken.ledger, ['session:a']);
  assert.deepEqual(Object.keys(broken.owned), ['norway']); assert.equal(broken.owned.norway.n, 1);
  assert.equal(broken.dust, 0); assert.equal(broken.dry.epos, GUARANTEE.epos); assert.equal(broken.showing, '');
  const healed = grant({id: 'chests', version: 1, owned: {norway: {n: 1}}}, {sessions: [daily('a', 1), daily('b', 2)], reviews: reviewsOf(300)});
  assert.equal(healed.granted.length, 0); assert.equal(healed.changed, true);
  assert.ok(healed.record.owned.norway && healed.record.ledger.includes('session:b') && healed.record.ledger.includes('answers:300'));
  assert.equal(grant(healed.record, {sessions: [daily('a', 1), daily('b', 2)], reviews: reviewsOf(300)}).changed, false);
});

test('a record from a newer version of Atlas is left alone', () => {
  const newer = {...emptyRecord(), version: 99, ledger: ['x']};
  assert.equal(grant(newer, {sessions: [daily('a', 1)]}).changed, false);
  assert.equal(openRecord(newer, 'chest:x', {catalogue, now}).changed, false);
  assert.equal(exchangeRecord({...newer, dust: 9999}, 'norway', {catalogue, now}).changed, false);
});

const input = extra => ({pack, sessions: [], reviews: [], progress: null, ...extra});
async function database(t) { const db = await openDatabase(`chests-${crypto.randomUUID()}`); t.after(() => db.close()); return db; }

test('two calls at once grant one chest, and opening at once opens it once', async t => {
  const db = await database(t);
  await syncChests(db, input());
  const earned = input({sessions: [daily('a', 1)]});
  const results = await Promise.all([1, 2, 3].map(() => syncChests(db, earned, new Date(now))));
  assert.equal(results.reduce((n, r) => n + r.granted.length, 0), 1);
  const opened = await Promise.all([1, 2].map(() => openChest(db, 'chest:session:a', catalogue, new Date(now))));
  assert.equal(opened.filter(r => r.changed).length, 1);
  const record = await loadChests(db);
  assert.equal(Object.values(record.owned).reduce((n, c) => n + c.n, 0), 4);
  assert.equal((await exchangeCard(db, 'japan', catalogue)).changed, false);
});

test('a session finished without a network gives its chest from what the phone stored, also after a restart', async t => {
  const name = `chests-${crypto.randomUUID()}`;
  let db = await openDatabase(name);
  await syncChests(db, input());
  // The answer and the finished session are stored; the app is closed before any chest is granted.
  const target = pack.targets.find(item => item.unitId);
  await recordReview(db, {id: target.id, due: now}, review(1));
  await put(db, 'sessions', daily('uten-nett', 1));
  db.close();
  db = await openDatabase(name); t.after(() => db.close());
  const {all} = await import('../src/lib/storage.js');
  const stored = {sessions: await all(db, 'sessions'), reviews: await all(db, 'reviews')};
  const progress = curriculumProgress(pack.curriculum, pack.targets, [], stored.reviews);
  assert.deepEqual((await syncChests(db, input({...stored, progress}))).granted.map(c => c.id), ['chest:session:uten-nett']);
  assert.equal((await syncChests(db, input({...stored, progress}))).granted.length, 0);
});

test('a restored backup brings the collection back, and an older backup starts it afresh', async t => {
  const db = await database(t);
  await syncChests(db, input());
  await put(db, 'sessions', daily('a', 1));
  await syncChests(db, input({sessions: [daily('a', 1)]}));
  await openChest(db, 'chest:session:a', catalogue);
  const backup = JSON.parse(JSON.stringify(await exportDatabase(db))), before = await loadChests(db);
  const other = await database(t);
  await syncChests(other, input({reviews: reviewsOf(30)}));
  await restoreDatabase(other, backup);
  assert.deepEqual(await loadChests(other), before);
  assert.equal((await syncChests(other, input({sessions: [daily('a', 1)]}))).granted.length, 0);
  // A backup from before the chests existed has no record; the welcome is given again, once.
  const old = structuredClone(backup); old.stores.settings = old.stores.settings.filter(item => item.id !== 'chests');
  await restoreDatabase(other, old);
  assert.equal(await get(other, 'settings', 'chests'), undefined);
  assert.equal((await syncChests(other, input({sessions: [daily('a', 1)], reviews: reviewsOf(4)}))).granted.length, 1);
  assert.equal((await syncChests(other, input({sessions: [daily('a', 1)], reviews: reviewsOf(4)}))).granted.length, 0);
});
