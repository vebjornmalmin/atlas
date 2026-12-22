import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import 'fake-indexeddb/auto';
import {openDatabase, put} from '../src/lib/storage.js';
import {seeded} from '../src/lib/seeded.js';
import {emptyRecord, finishRun, loadRecord, mergeGames, readRecord, recordId, saveRecord} from '../src/lib/games/record.js';
import {gameChests, readWins} from '../src/lib/games/rewards.js';
import {GAMES} from '../src/lib/games/registry.js';
import {COUNTRIES} from '../src/lib/erobringen/countries.js';
import {CROSSINGS, LANDS, LAND_WAYS, REGIONS, bySea, landById, landsIn, neighbours, regionWorth} from '../src/lib/erobringen/lands.js';
import {HARD, LEFT_OUT, LEVELS, answersItself, createLandDeck} from '../src/lib/erobringen/questions.js';
import {RIVALS, chanceOf} from '../src/lib/erobringen/rivals.js';
import {HEIGHT, WIDTH, makeBoard} from '../src/lib/erobringen/shapes.js';
import {MARKS, eventText, outcomeText, report, stakeText} from '../src/lib/erobringen/sides.js';
import {MAX_STEP, ME, RULES, SIDES, STEPS, act, booksIn, distance, fromFor, hintPrice, incomeOf, landsOf, leader, mendRun, newRun, ownerOf, pointsOf, priceOf, rankOf, reachable, readRun, regionsOf, returning, standing, stateOf, summarise, winKey} from '../src/lib/erobringen/engine.js';
import {play, quickDeck, rate, testDeck} from '../scripts/simulate-erobringen.mjs';

const at = '2026-12-22T10:00:00.000Z', read = path => JSON.parse(readFileSync(new URL(path, import.meta.url)));
const data = read('../public/knowledge/foundation.json'), world = read('../public/maps/world.json'), deck = testDeck();
const begin = (options = {}) => { const run = newRun({seed: 'prøve', now: at, ...options}); return act(run, {type: 'start', land: run.scene.offers[0]}, deck); };
/** A game in the middle, with chosen owners: {land: [side, books]}. Everything else is free. */
const placed = (owners, more = {}) => { const run = begin(); return {...run, board: {...Object.fromEntries(LANDS.map(land => [land.id, ['', 1]])), ...owners}, plans: [], crates: [], purses: Object.fromEntries(SIDES.map(side => [side, 2])), ...more}; };
const answer = (run, right) => { const card = deck.card(run.scene.card); return act(run, {type: 'answer', answer: right ? card.mode === 'recognition' ? card.id : String(card.answer) : 'xyzzy'}, deck); };
const home = {norge: [ME, 2], karibia: ['karavanen', 1], mexico: ['karavanen', 1], kina: ['observatoriet', 1], japan: ['observatoriet', 1], australia: ['trykkeriet', 1], newzealand: ['trykkeriet', 1]};
/** An answer without the picker choosing the same card for both. */
const go = (run, to, options = {}) => act(run, {type: 'go', to, ...options}, deck);

// ---------- The board ----------

test('the board has between 30 and 45 lands in whole regions, with names and countries that exist on the map', () => {
  assert.ok(LANDS.length >= 30 && LANDS.length <= 45, `${LANDS.length}`);
  const regions = new Set(world.regions.map(region => region.id)), seen = new Set();
  for (const land of LANDS) {
    assert.ok(REGIONS.some(region => region.id === land.region)); assert.ok(land.name && (land.short || land.name).length <= 16, land.id);
    for (const code of land.countries) { assert.ok(!seen.has(code), code); seen.add(code); assert.ok(COUNTRIES[code], code); assert.ok(regions.has(code) || code === 'guf', code); }
  }
  for (const region of REGIONS) assert.ok(landsIn(region.id).length >= 3 && landsIn(region.id).length <= 6, region.id);
  assert.deepEqual([...regions].filter(code => !seen.has(code)), ['flk', 'atf']);
  assert.deepEqual(Object.keys(COUNTRIES).sort(), [...seen].sort());
});

test('the countries have the names Atlas uses', () => {
  for (const [code, [, name]] of Object.entries(COUNTRIES)) {
    const entity = data.entities.find(item => item.mapRegionId === code);
    if (entity && !entity.label.startsWith(name)) assert.fail(`${code} ${name} ${entity.label}`);
  }
});

test('areas that are disputed lie in the same land as those they are disputed with', () => {
  const of = code => LANDS.find(land => land.countries.includes(code)).id;
  for (const [a, b] of [['isr', 'pse'], ['srb', 'kos'], ['mar', 'esh'], ['cyp', 'cyn'], ['som', 'sol'], ['prk', 'kor']]) assert.equal(of(a), of(b), `${a} ${b}`);
});

test('neighbours go both ways, nobody is their own neighbour, and every land can be reached from every other', () => {
  for (const {id} of LANDS) {
    assert.ok(neighbours(id).length >= 2, id); assert.equal(new Set(neighbours(id)).size, neighbours(id).length, id); assert.ok(!neighbours(id).includes(id));
    for (const next of neighbours(id)) { assert.ok(landById(next), next); assert.ok(neighbours(next).includes(id), `${id} ${next}`); }
    for (const other of LANDS) assert.ok(Number.isInteger(distance(id, other.id)), `${id} ${other.id}`);
  }
});

test('the ways over land are exactly the borders in the knowledge package', () => {
  const of = new Map(LANDS.flatMap(land => land.countries.map(code => [code, land.id]))), key = pair => [...pair].sort().join('–'), borders = new Set();
  for (const {id} of data.relationships.filter(row => row.type === 'borders')) {
    const codes = id.slice(8).split('|'), [a, b] = codes.map(code => of.get(code));
    // The only border France has in South America is that of French Guiana, which belongs to the land around it here.
    if (a === b || codes.includes('fra') && codes.some(code => ['bra', 'sur'].includes(code))) continue;
    borders.add(key([a, b]));
  }
  assert.deepEqual(LAND_WAYS.map(key).sort(), [...borders].sort());
  for (const {a, b} of CROSSINGS) assert.ok(!borders.has(key([a, b])) && bySea(a, b), `${a} ${b}`);
});

test('every subject is helped by at least two lands, and every reason has a source that exists', () => {
  const targets = new Set(data.targets.map(target => target.id)), units = new Set(data.curriculum.units.map(unit => unit.id));
  for (const {id} of data.curriculum.domains) assert.ok(LANDS.filter(land => land.subject === id).length >= 2, id);
  for (const land of LANDS) {
    assert.ok(data.curriculum.domains.some(domain => domain.id === land.subject), land.subject); assert.ok(land.why.length > 20 && land.why.endsWith('.'), land.id);
    assert.ok(land.source.card ? targets.has(land.source.card) : /^https:\/\/snl\.no\//.test(land.source.url), `${land.id} ${land.source.card}`);
    for (const unit of land.units) assert.ok(units.has(unit), unit);
  }
});

test('the shapes are drawn inside the board, and every badge stands on its own land', () => {
  const board = makeBoard(world);
  const inside = ([x, y], path) => path.split('M').slice(1).reduce((hit, piece) => { const points = piece.replace('Z', '').split('L').map(point => point.split(',').map(Number)); let own = false; for (let i = 0, j = points.length - 1; i < points.length; j = i++) if ((points[i][1] > y) !== (points[j][1] > y) && x < (points[j][0] - points[i][0]) * (y - points[i][1]) / (points[j][1] - points[i][1]) + points[i][0]) own = !own; return hit !== own; }, false);
  for (const {id} of LANDS) {
    const shape = board.lands[id];
    assert.ok(shape.fill && shape.outline && !/NaN|undefined/.test(shape.fill + shape.outline + shape.inner), id);
    if (!['karibia', 'japan', 'indonesia', 'stillehavet'].includes(id)) assert.ok(inside(shape.at, shape.fill), id);
    assert.ok(shape.at[0] > 0 && shape.at[0] < WIDTH && shape.at[1] > 0 && shape.at[1] < HEIGHT, id);
  }
  for (const a of LANDS) for (const b of LANDS) if (a.id < b.id) assert.ok(Math.hypot(board.lands[a.id].at[0] - board.lands[b.id].at[0], board.lands[a.id].at[1] - board.lands[b.id].at[1]) > 13, `${a.id} ${b.id}`);
  assert.equal(board.ways.length, CROSSINGS.length);
});

// ---------- The questions ----------

test('every land has questions of its own on every step, ordinary and hard, enough for many games', () => {
  for (const {id, subject} of LANDS) {
    const counts = deck.counts(id);
    assert.ok(counts.place + counts.capital + counts.near >= 9, `${id} ${JSON.stringify(counts)}`); assert.ok(counts.subject >= 20, `${id} ${subject} ${counts.subject}`);
    for (let step = 1; step <= MAX_STEP; step++) for (const hard of [false, true]) {
      const asked = new Set(), random = seeded(`${id}${step}${hard}`);
      for (let i = 0; i < 12; i++) { const drawn = deck.draw({land: id, step, hard, random, exclude: asked}); assert.ok(drawn && !asked.has(drawn.id), id); assert.ok((hard ? HARD : LEVELS[step - 1]).includes(deck.card(drawn.id).step), `${id} ${drawn.id}`); asked.add(drawn.id); }
    }
  }
});

test('most questions belong to the place or that part of the world, and no question is answered by the name of the land', () => {
  const ties = {};
  for (const land of LANDS) {
    const random = seeded(land.id);
    for (let i = 0; i < 60; i++) { const {id, tie} = deck.draw({land: land.id, random}), card = deck.card(id); ties[tie] = (ties[tie] || 0) + 1; assert.ok(!answersItself(land, card), `${land.id} ${id}`); assert.ok(!LEFT_OUT.has(id), id); }
  }
  for (const id of LEFT_OUT) assert.ok(data.targets.some(target => target.id === id), id);
  const all = Object.values(ties).reduce((sum, count) => sum + count, 0);
  assert.ok((ties.place + ties.capital + ties.near) / all > 0.7, JSON.stringify(ties));
  assert.ok(answersItself(landById('egypt'), {mode: 'recall', answer: 'Egypt'})); assert.ok(answersItself(landById('egypt'), {mode: 'recognition', answer: 'I Egypt', options: ['I Egypt', 'I Hellas', 'I Kina', 'I Persia']}));
});

test('the capitals are choices between real capitals nearby, and keep the ID of the ordinary card', () => {
  const capitals = LANDS.flatMap(land => land.countries).length, cards = data.targets.filter(target => deck.has(target.id) && /capital-[a-z]{2}$/.test(target.id));
  assert.ok(cards.length > 60 && cards.length < capitals);
  const names = new Set(data.targets.filter(target => /^(geo-)?capital-[a-z]{2}$/.test(target.id)).map(target => target.answer));
  for (const {id} of cards) { const card = deck.card(id), question = deck.question(id); assert.equal(question.options.length, 4); assert.ok(card.options.every(option => names.has(option)), id); assert.equal(deck.grade(id, id).correct, true); }
});

test('cards from the last games wait, and an empty package gives no question instead of an error', () => {
  const recent = [...Array(30)].map((_, i) => deck.draw({land: 'kina', random: seeded(`r${i}`)}).id), later = testDeck({recent});
  for (let i = 0; i < 40; i++) assert.ok(!recent.includes(later.draw({land: 'kina', random: seeded(`s${i}`)}).id));
  assert.equal(createLandDeck({targets: []}).draw({land: 'kina', random: seeded('t')}), null);
});

// ---------- The rules ----------

test('a game begins in one of three places, with the four sides apart and the same start for all', () => {
  for (let i = 0; i < 200; i++) {
    const run = newRun({seed: `start-${i}`, now: at});
    assert.equal(run.scene.offers.length, 3); assert.equal(new Set(run.scene.offers.map(id => landById(id).region)).size, 3);
    const started = act(run, {type: 'start', land: run.scene.offers[i % 3]}, deck);
    assert.equal(started.round, 1); assert.equal(started.tries, RULES.tries); assert.equal(started.crates.length, RULES.crates);
    for (const side of SIDES) { assert.equal(landsOf(started, side).length, 2, `${i} ${side}`); assert.ok(started.purses[side] >= RULES.purse + RULES.income); assert.ok(reachable(started, side).length); }
    assert.ok(started.crates.every(id => !ownerOf(started, id)));
  }
  const run = newRun({seed: 'x', now: at});
  assert.equal(act(run, {type: 'start', land: LANDS.find(land => !run.scene.offers.includes(land.id)).id}, deck), run);
});

test('one can only go to neighbours, and never take the last land of anyone', () => {
  const run = placed({...home, britene: ['trykkeriet', 1]});
  assert.deepEqual(reachable(run).sort(), ['britene', 'norden', 'russland']);
  const alone = placed({norge: [ME, 2], britene: ['karavanen', 1], kina: ['observatoriet', 1], australia: ['trykkeriet', 1]});
  assert.ok(!reachable(alone).includes('britene')); assert.ok(!reachable(alone, 'karavanen').includes('norge'));
  assert.equal(go(run, 'kina'), run); assert.equal(go(run, 'norge'), run);
});

test('a right answer takes a free land, and two right in a round give one more try', () => {
  let run = go(placed(home), 'russland');
  assert.equal(run.scene.type, 'question'); assert.equal(run.scene.from, 'norge');
  run = answer(run, true);
  assert.equal(ownerOf(run, 'russland'), ME); assert.equal(run.tries, 1); assert.equal(run.scene.answered.bonus, false);
  run = act(run, {type: 'next'}, deck);
  run = answer(go(run, 'norden'), true);
  assert.equal(run.scene.answered.bonus, true); assert.equal(run.tries, 1);
  run = answer(go(act(run, {type: 'next'}, deck), 'mongolia'), true);
  assert.equal(run.tries, 0); assert.equal(run.scene.answered.bonus, false);
  assert.match(outcomeText(run.scene, 2), /Mongolia er ditt/);
});

test('a library with more books needs as many right answers, and a hard question counts double', () => {
  const start = placed({...home, russland: ['karavanen', 3]});
  let run = answer(go(start, 'russland'), true);
  assert.deepEqual(run.board.russland, ['karavanen', 2]); assert.equal(run.scene.answered.took, false); assert.match(outcomeText(run.scene, 2), /2 bøker igjen/);
  run = go(act(run, {type: 'next'}, deck), 'russland', {hard: true});
  assert.ok(HARD.includes(deck.card(run.scene.card).step));
  run = answer(run, true);
  assert.deepEqual(run.board.russland, [ME, 1]); assert.match(outcomeText(run.scene, 2), /tok over etter Karavanen/);
  assert.deepEqual(answer(go(placed(home), 'russland', {hard: true}), true).board.russland, [ME, 2]);
  assert.match(stakeText({hits: 1, need: 3, price: 'purse', from: 'norge'}), /Da er det 2 bøker igjen\. Galt svar koster forsøket og 1 bok/);
});

test('a wrong answer costs the try and a book: from the bag, or from the library one went from', () => {
  let run = answer(go(placed(home), 'russland'), false);
  assert.equal(run.purses[ME], 1); assert.equal(run.tries, 1); assert.equal(ownerOf(run, 'russland'), ''); assert.equal(run.scene.answered.price, 'purse');
  assert.ok(deck.card(run.scene.card).explanation);
  const empty = {...placed(home), purses: {...placed(home).purses, [ME]: 0}};
  assert.equal(priceOf(empty, ME, 'norge'), 'library');
  run = answer(go(empty, 'russland'), false);
  assert.deepEqual(run.board.norge, [ME, 1]); assert.match(outcomeText(run.scene, 0), /Norge mistet én/);
  run = answer(go(act(run, {type: 'next'}, deck), 'russland'), false);
  assert.deepEqual(run.board.norge, [ME, 1]); assert.equal(run.tries, 0);
  assert.equal(act(go(placed(home), 'russland'), {type: 'pass'}, deck).purses[ME], 1);
});

test('a missed card comes back in the same land after another question, or elsewhere later, and then counts double', () => {
  let run = answer(go(placed(home), 'russland'), false);
  const [card] = run.missed;
  assert.equal(card.land, 'russland'); assert.equal(returning(run, 'russland'), null);
  run = answer(go(act(run, {type: 'next'}, deck), 'norden'), true);
  assert.equal(returning(run, 'russland').id, card.id); assert.equal(returning(run, 'britene'), null);
  run = go({...act(run, {type: 'next'}, deck), tries: 2}, 'russland');
  assert.equal(run.scene.card, card.id); assert.equal(run.scene.tie, 'back');
  const again = answer(run, true);
  assert.deepEqual(again.board.russland, [ME, 2]); assert.deepEqual(again.won, [card.id]); assert.equal(again.missed.length, 0);
  const wrong = answer(run, false);
  assert.equal(wrong.missed.length, 1); assert.ok(wrong.missed[0].due > wrong.count);
  assert.equal(returning({...again, missed: [{...card, due: 0}], count: 9}, 'britene').id, card.id);
});

test('books strengthen a land, buy a hint and buy one more try a round, and never more than there are', () => {
  let run = act(placed(home), {type: 'strengthen', land: 'norge'}, deck);
  assert.deepEqual(run.board.norge, [ME, 3]); assert.equal(run.purses[ME], 1);
  assert.equal(act(run, {type: 'strengthen', land: 'norge'}, deck), run); assert.equal(act(run, {type: 'strengthen', land: 'kina'}, deck), run); assert.equal(act(run, {type: 'more'}, deck), run);
  run = act(placed(home), {type: 'more'}, deck);
  assert.equal(run.tries, 3); assert.equal(run.purses[ME], 0); assert.equal(act({...run, purses: {...run.purses, [ME]: 5}}, {type: 'more'}, deck).tries, 3);
  const asking = go(placed(home), 'britene'), subject = deck.card(asking.scene.card).domainId, helper = LANDS.find(land => land.subject === subject).id;
  const plain = {...asking, board: {...asking.board, norge: ['', 1], iran: [ME, 1]}}, helped = {...asking, board: {...asking.board, [helper]: [ME, 1]}};
  if (subject !== 'medisin') assert.equal(hintPrice(plain, subject), 1);
  assert.equal(hintPrice(helped, subject), 0);
  const hinted = act(helped, {type: 'hint'}, deck);
  assert.equal(hinted.purses[ME], 2); assert.equal(hinted.scene.hints, 1); assert.equal(hintPrice(hinted, subject), 1);
  const poor = {...plain, purses: {...plain.purses, [ME]: 0}};
  if (subject !== 'medisin') assert.equal(act(poor, {type: 'hint'}, deck), poor);
});

test('«Svaret mitt var riktig» gives back everything the answer cost, and wins nothing', () => {
  const start = placed(home), typed = data.targets.find(card => deck.has(card.id) && deck.card(card.id).mode === 'recall').id;
  const run = {...start, asked: [typed], scene: {type: 'question', card: typed, tie: 'subject', to: 'russland', from: 'norge', hard: false, hints: 0, paid: 0, answered: null}};
  const wrong = answer(run, false), right = act(wrong, {type: 'approve'}, deck);
  assert.equal(right.purses[ME], run.purses[ME]); assert.equal(right.tries, run.tries); assert.equal(right.streak, run.streak); assert.equal(right.missed.length, 0); assert.equal(ownerOf(right, 'russland'), '');
  assert.equal(right.scene.answered.correct, true); assert.equal(act(right, {type: 'approve'}, deck), right);
  assert.equal(act(act(run, {type: 'pass'}, deck), {type: 'approve'}, deck).scene.answered.correct, false);
});

test('a whole region gives points and books, and points decide the standing with even points to the learner', () => {
  const lands = Object.fromEntries(landsIn('oseania').map(land => [land.id, [ME, 1]])), run = placed({...lands, kina: ['karavanen', 1]});
  assert.deepEqual(regionsOf(run, ME), ['oseania']); assert.equal(pointsOf(run, ME), 3 + regionWorth('oseania').points); assert.equal(incomeOf(run, ME), RULES.income + regionWorth('oseania').books);
  assert.equal(regionWorth('sor-asia').points, 3); assert.equal(incomeOf(run, 'trykkeriet'), 0);
  const even = placed({norge: [ME, 1], kina: ['karavanen', 1]});
  assert.equal(leader(even), ME); assert.equal(standing(even)[1].side, 'karavanen');
});

test('a crate gives its books to the first who comes, once', () => {
  const run = answer(go({...placed(home), crates: ['russland']}, 'russland'), true);
  assert.equal(run.purses[ME], 2 + RULES.crate); assert.deepEqual(run.crates, []); assert.match(outcomeText(run.scene, 4), /Bokkassen ga deg 2 bøker/);
});

test('the game ends after the last round, or at once when someone has more than half', () => {
  let run = {...placed(home), round: RULES.rounds, tries: 0};
  run = act(run, {type: 'done'}, deck);
  assert.equal(run.scene.type, 'rivals'); assert.equal(run.status, 'active');
  run = act(run, {type: 'next'}, deck);
  assert.notEqual(run.status, 'active'); assert.equal(act(run, {type: 'done'}, deck), run);
  const own = Object.fromEntries(LANDS.filter(land => land.id !== 'russland').slice(0, RULES.half - 1).map(land => [land.id, [ME, 1]]));
  let big = placed({...own, australia: ['karavanen', 1], newzealand: ['karavanen', 1]});
  assert.equal(landsOf(big, ME).length, RULES.half - 1);
  big = act(answer(go(big, 'russland'), true), {type: 'next'}, deck);
  assert.equal(big.status, 'won');
  assert.equal(act(begin(), {type: 'stop'}, deck).status, 'left');
});

// ---------- The others ----------

test('the others follow the same rules: their own purse, their own tries, neighbours only, and the chance that is shown', () => {
  let right = 0, tries = 0;
  for (let i = 0; i < 300; i++) {
    const run = begin({seed: `andre-${i}`}), after = act(run, {type: 'done'}, deck), {events} = after.scene, board = structuredClone(run.board), has = side => Object.values(board).filter(([owner]) => owner === side).length;
    for (const side of RIVALS.map(rival => rival.id)) {
      const own = events.filter(event => event.side === side && event.type === 'try');
      assert.ok(own.length <= RULES.tries + 2, `${own.length}`);
      assert.ok(after.purses[side] >= 0);
    }
    for (const event of events) {
      if (event.type === 'book') { assert.equal(board[event.to][0], event.side); assert.equal(event.books, board[event.to][1] + 1); assert.ok(event.books <= RULES.most); board[event.to][1]++; continue; }
      assert.ok(neighbours(event.from).includes(event.to)); assert.equal(board[event.from][0], event.side); assert.equal(board[event.to][0], event.before); assert.notEqual(event.before, event.side);
      if (event.before) assert.ok(has(event.before) > 1);
      if (!event.hard) { tries++; if (event.right) right++; }
      if (event.right) board[event.to] = event.took ? [event.side, event.books] : [event.before, event.books];
      // A wrong answer with an empty bag costs a book from the library it came from; the event does not say so.
      else if (board[event.from][1] !== after.board[event.from][1]) board[event.from][1] = Math.max(1, board[event.from][1]);
      assert.ok(eventText(event).endsWith('.'));
    }
    assert.ok(report(events).rest.length + report(events).mine.length > 0 || events.every(event => !event.right));
  }
  const share = right / tries, told = chanceOf({step: 1});
  assert.ok(share > told - 0.03 && share < told + 0.08, `${share} mot ${told}`);
});

test('the others play in visibly different ways', () => {
  const sum = Object.fromEntries(RIVALS.map(rival => [rival.id, {free: 0, leader: 0, hard: 0, books: 0, tries: 0}]));
  for (let i = 0; i < 60; i++) {
    let run = begin({seed: `stil-${i}`});
    while (run.status === 'active') {
      const first = leader(run), after = act(run, {type: 'done'}, deck);
      for (const event of after.scene.events) { const row = sum[event.side]; if (event.type === 'book') row.books++; else { row.tries++; if (!event.before) row.free++; if (event.before === first) row.leader++; if (event.hard) row.hard++; } }
      run = act(after, {type: 'next'}, deck);
    }
  }
  const {karavanen, observatoriet, trykkeriet} = sum, rate = (row, key) => row[key] / row.tries;
  assert.ok(rate(karavanen, 'free') > rate(trykkeriet, 'free')); assert.ok(observatoriet.books > karavanen.books); assert.ok(observatoriet.books > trykkeriet.books);
  assert.ok(rate(trykkeriet, 'leader') > rate(karavanen, 'leader') * 1.3); assert.ok(trykkeriet.hard > 0 && karavanen.hard === 0 && observatoriet.hard === 0);
  assert.equal(new Set(Object.values(MARKS)).size, SIDES.length + 1);
});

test('what the others plan is shown, and is what they do when the way is open', () => {
  let kept = 0, all = 0;
  for (let i = 0; i < 80; i++) {
    const run = begin({seed: `plan-${i}`}), after = act(run, {type: 'done'}, deck);
    for (const side of RIVALS.map(rival => rival.id)) {
      const plans = run.plans.filter(plan => plan.side === side).map(plan => plan.to), done = after.scene.events.filter(event => event.side === side && event.type === 'try').map(event => event.to);
      assert.equal(plans.length, 2); assert.ok(plans.every(to => reachable(run, side).includes(to)));
      all++; if (done[0] === plans[0]) kept++;
    }
  }
  assert.ok(kept / all > 0.9, `${kept / all}`);
});

test('the steps get harder: the others know more, and what is added stays', () => {
  for (let step = 2; step <= MAX_STEP; step++) { assert.ok(chanceOf({step}) > chanceOf({step: step - 1})); assert.ok(chanceOf({step, hard: true}) < chanceOf({step})); assert.ok(chanceOf({step, helped: true}) > chanceOf({step})); }
  assert.equal(STEPS.length, MAX_STEP);
  const last = begin({step: 5});
  assert.equal(landsOf(last, 'karavanen').length, 3); assert.equal(landsOf(last, ME).length, 2); assert.equal(last.purses.karavanen, RULES.purse + 2 + RULES.income);
});

// ---------- Balance ----------

test('knowing more wins more: the balance on the first step is where it should be', () => {
  const won = skill => rate({games: 500, skill}).won, half = won(0.5), usual = won(0.7), good = won(0.9);
  assert.ok(half < 0.45, `50 %: ${half}`); assert.ok(usual > 0.48 && usual < 0.7, `70 %: ${usual}`); assert.ok(good > 0.8, `90 %: ${good}`);
});

test('choices matter, no way of playing is always best, and the last step can be won', () => {
  const wise = rate({games: 300, skill: 0.7}), random = rate({games: 300, skill: 0.7, wise: false}), last = rate({games: 300, step: 5, skill: 0.9});
  assert.ok(wise.won > random.won + 0.15, `${wise.won} ${random.won}`); assert.ok(last.won > 0.35 && last.won < 0.8, `${last.won}`);
  assert.ok(wise.asked > 15 && wise.asked < 35, `${wise.asked}`); assert.ok(wise.back >= 2, `${wise.back}`); assert.ok(wise.rounds <= RULES.rounds);
});

test('whole games with the real cards never stop, never repeat a new card, and always end', () => {
  for (let i = 0; i < 25; i++) {
    const {run} = play({seed: `ekte-${i}`, step: 1 + i % 5, skill: 0.6, deck});
    assert.notEqual(run.status, 'active'); assert.equal(new Set(run.asked).size, run.asked.length); assert.ok(run.asked.every(deck.has));
  }
});

// ---------- Saving ----------

test('the same seed and the same choices give the same game', () => {
  const [a, b] = [0, 1].map(() => play({seed: 'likt', skill: 0.7, deck}).run);
  assert.deepEqual(a, b); assert.notDeepEqual(play({seed: 'ulikt', skill: 0.7, deck}).run.board, a.board);
});

test('a saved game goes on the same way from every state', () => {
  const seen = new Set();
  for (let i = 0; i < 6; i++) {
    const random = seeded(`lagret-${i}`);
    let run = newRun({seed: `lagret-${i}`, step: 1 + i % 5, now: at}), steps = 0;
    while (run.status === 'active' && steps++ < 300) {
      const read = readRun(JSON.parse(JSON.stringify(run)));
      assert.deepEqual(read, run, run.scene.type); seen.add(run.scene.type + (run.scene.answered ? '-svart' : '')); assert.equal(mendRun(read, deck), read);
      const reach = reachable(run), {scene} = run;
      const action = scene.type === 'start' ? {type: 'start', land: scene.offers[1]} : scene.type === 'question' ? scene.answered ? {type: 'next'} : random() < 0.2 ? {type: 'pass'} : {type: 'answer', answer: random() < 0.6 && deck.card(scene.card).mode === 'recognition' ? scene.card : 'xyzzy'} : scene.type === 'rivals' ? {type: 'next'} : run.tries && reach.length ? {type: 'go', to: reach[Math.floor(random() * reach.length)], hard: random() < 0.3} : {type: 'done'};
      const next = act(run, action, deck);
      assert.deepEqual(act(read, action, deck), next); assert.notEqual(next, run); run = next;
    }
  }
  assert.deepEqual([...seen].sort(), ['question', 'question-svart', 'rivals', 'start', 'turn']);
});

test('a damaged game is not opened, and the results are kept', () => {
  const good = begin(), spoil = change => { const run = structuredClone(good); change(run); return readRun(run); };
  assert.ok(readRun(good));
  for (const change of [run => delete run.board.norge, run => { run.board.norge = ['noen', 1]; }, run => { run.board.norge = ['', 9]; }, run => { run.board = null; }, run => { run.purses.karavanen = -1; }, run => { run.scene = {type: 'krig'}; }, run => { run.scene = null; }, run => { run.scene = {type: 'question', card: 4}; }, run => { run.scene = {type: 'rivals', events: [{side: 'noen'}]}; },
    run => { run.step = 9; }, run => { run.round = 40; }, run => { run.missed = [{id: 'a', land: 'atlantis', due: 1}]; }, run => { run.plans = [{side: 'du'}]; }, run => { run.status = 'won'; }, run => { for (const land of Object.values(run.board)) if (land[0] === ME) land[0] = ''; }]) assert.equal(spoil(change), null, String(change));
  for (const nothing of [null, 4, 'x', [], {}]) assert.equal(readRun(nothing), null);
  const saved = {...emptyRecord('erobringen'), run: {...good, board: 'borte'}, wins: [{key: 'game:erobringen:verden:1', at, label: 'x'}], best: {verden: {rank: 1012, cleared: 1}}};
  const read = readRecord(saved, 'erobringen', readRun);
  assert.equal(read.lost, true); assert.equal(read.record.run, null); assert.equal(read.record.wins.length, 1); assert.equal(read.record.best.verden.cleared, 1);
  assert.equal(readRecord({...saved, version: 2}, 'erobringen', readRun).locked, true);
});

test('cards that are gone from Atlas are left out, and a question that is gone becomes another about the same land', () => {
  const asking = go({...placed(home), missed: [{id: 'core:borte', land: 'norge', due: 0}]}, 'russland');
  const lost = {...asking, asked: [...asking.asked, 'core:vekk'], scene: {...asking.scene, card: 'core:vekk', hints: 1, paid: 1}, purses: {...asking.purses, [ME]: 1}}, mended = mendRun(lost, deck);
  assert.equal(mended.scene.type, 'question'); assert.ok(deck.has(mended.scene.card)); assert.equal(mended.scene.to, 'russland'); assert.equal(mended.scene.answered, null); assert.equal(mended.missed.length, 0); assert.equal(mended.purses[ME], 2); assert.ok(readRun(mended));
  const shown = {...answer(asking, false)}, gone = mendRun({...shown, scene: {...shown.scene, card: 'core:vekk'}}, deck);
  assert.equal(gone.scene.type, 'turn');
});

test('a double tap does nothing, and an unknown action is left alone', () => {
  const run = answer(go(placed(home), 'russland'), true);
  assert.equal(answer(run, true), run); assert.equal(act(run, {type: 'toString'}, deck), run); assert.equal(act(run, {type: 'finnes ikke'}, deck), run);
});

test('a win gives one wooden chest for each step, once, through the shared record', async () => {
  const db = await openDatabase('erobringen-kiste'), won = play({seed: 'vinner', skill: 1, deck: quickDeck()}).run;
  assert.equal(won.status, 'won'); assert.equal(winKey(won), 'game:erobringen:verden:1');
  const summary = summarise(won, at), finish = record => finishRun(record, {summary, bestKey: 'verden', rank: rankOf(won), best: {step: 1, won: true, points: pointsOf(won, ME), at}, asked: summary.asked, win: {key: winKey(won), at, label: 'Erobringen, trinn 1'}});
  await saveRecord(db, finish(finish({...emptyRecord('erobringen'), run: won})));
  const {record} = await loadRecord(db, 'erobringen', readRun);
  assert.equal(record.run, null); assert.equal(record.wins.length, 1); assert.equal(record.finished.length, 1); assert.equal(record.best.verden.cleared, 1);
  assert.deepEqual(gameChests(await readWins(db), new Date(at)).map(event => event.type), ['tre']);
  assert.ok(rankOf({...won, step: 1}) > rankOf({...won, step: 2, status: 'lost'}) - 1000 && rankOf({...won, step: 2}) > rankOf(won));
});

test('two phones are put together: all wins, the best step, and the game that was played last', async () => {
  const older = {...begin({seed: 'gammel'}), updatedAt: '2026-12-20T10:00:00.000Z'}, newer = {...begin({seed: 'ny'}), updatedAt: '2026-12-21T10:00:00.000Z'}, win = step => ({key: `game:erobringen:verden:${step}`, at, label: `Erobringen, trinn ${step}`});
  const mine = {...emptyRecord('erobringen'), run: older, wins: [win(1)], best: {verden: {rank: 1020, cleared: 1}}, updatedAt: at}, theirs = {...emptyRecord('erobringen'), run: newer, wins: [win(1), win(2)], best: {verden: {rank: 2018, cleared: 2}}, updatedAt: at};
  const both = mergeGames(mine, theirs);
  assert.equal(both.id, recordId('erobringen')); assert.equal(both.run.id, 'ny'); assert.equal(both.wins.length, 2); assert.equal(both.best.verden.cleared, 2); assert.ok(readRun(both.run));
  const done = mergeGames(mine, {...theirs, finished: [{id: 'ny', at, status: 'lost'}]});
  assert.equal(done.run.id, 'gammel');
  const db = await openDatabase('erobringen-to'); await put(db, 'settings', JSON.parse(JSON.stringify(both)));
  assert.equal((await loadRecord(db, 'erobringen', readRun)).record.run.id, 'ny');
});

test('the summary holds what the last screen needs, and nothing says war', () => {
  const {run} = play({seed: 'slutt', skill: 0.5, deck}), summary = summarise(run, at);
  assert.equal(summary.table.length, SIDES.length); assert.equal(Object.keys(summary.owners).length, LANDS.length); assert.ok(summary.cards >= summary.right); assert.ok(JSON.stringify(summary).length < 12000);
  const words = JSON.stringify([RIVALS, STEPS, LANDS.map(land => land.name), REGIONS, GAMES.find(game => game.id === 'erobringen')]).toLowerCase();
  for (const word of ['krig', 'hær', 'angrep', 'soldat', 'invas', 'fiende']) assert.ok(!words.includes(word), word);
  assert.equal(fromFor(placed(home), ME, 'russland'), 'norge'); assert.ok(booksIn(run, 'norge') >= 1);
});

test('the app around the game is told which question is open, and whether it is answered', () => {
  const asking = go(placed(home), 'russland'), open = stateOf(asking, deck);
  assert.equal(open.card.id, asking.scene.card); assert.equal(open.answered, false); assert.equal(open.playing, true);
  const shown = answer(asking, true), told = stateOf(shown, deck);
  assert.equal(told.card.id, asking.scene.card); assert.equal(told.answered, true);
  for (const run of [placed(home), act(shown, {type: 'next'}, deck), act(placed(home), {type: 'done'}, deck), newRun({seed: 'a', now: at})]) { assert.equal(stateOf(run, deck).card, null); assert.equal(stateOf(run, deck).answered, false); }
  assert.deepEqual(stateOf(null, deck), {playing: false, card: null, answered: false});
});

test('places that begin or end with æ, ø, å or an accent are found in the questions', () => {
  const about = (id, text) => LANDS.find(land => land.id === id).words.test(text);
  assert.ok(about('mellomeuropa', 'Hva skjedde i Østerrike i 1938?'));
  assert.ok(about('osteuropa', 'Regimene i Øst-Europa falt'));
  assert.ok(about('ostafrika', 'Hvilket fjell i Øst-Afrika er høyest?'));
  assert.ok(about('mexico', 'Hvem var Cortés?'));
  assert.ok(!about('kina', 'Hva er kinin?') && !about('andes', 'Hva er et landskap?'));
});
