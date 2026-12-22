import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {seeded} from '../src/lib/seeded.js';
import {EXPEDITIONS, routeById, placeAt, wordsOnRoute} from '../src/lib/expedition/routes.js';
import {STAGES, STOPS, makeMap, stageOf, validMap} from '../src/lib/expedition/map.js';
import {BAG, GROUPS, ITEMS, SELL_PRICE, itemById, itemsFor} from '../src/lib/expedition/items.js';
import {ITEM_ICONS} from '../src/lib/expedition/item-icons.js';
import {EVENTS, eventById, eventsFor} from '../src/lib/expedition/events.js';
import {landOf, HEIGHT, rowY} from '../src/lib/expedition/land.js';
import {MAX_STEP, RULES, STEPS, act, buyPrice, closed, costOf, currentNode, foodPrice, guardianAsks, maxFood, mendRun, newRun, openStops, rankOf, readRun, restFood, sight, summarise, usesLeft, winKey} from '../src/lib/expedition/engine.js';
import {createDeck} from '../src/lib/games/questions.js';
import {play, quickDeck, rate, testDeck} from '../scripts/simulate-expedition.mjs';

const at = '2026-12-22T10:00:00.000Z', deck = testDeck(), data = JSON.parse(readFileSync(new URL('../public/knowledge/foundation.json', import.meta.url)));
const start = (options = {}) => newRun({route: 'silkeveien', seed: 'prøve', now: at, deck, ...options});
/** A run standing at a certain kind of stop, with a chosen bag. The map is made for the purpose. */
function standing(type, {items = [], step = 1, stop = 1, route = 'silkeveien', more = {}, node = {}} = {}) {
  const run = {...start({step, route}), items, ...more};
  run.map = structuredClone(run.map);
  run.path = Array(stop).fill(0);
  for (const layer of run.map.slice(0, stop + 1)) for (const item of layer) item.to = [0];
  const {to} = run.map[stop][0];
  if (type !== 'guardian') run.map[stop] = [{type, x: 180, to, ...(['question', 'hard'].includes(type) ? {domain: 'geografi'} : {}), ...node}];
  run.scene = {type: 'map'};
  return act(run, {type: 'go', to: 0}, deck);
}
const atGuardian = (options = {}) => standing('guardian', {stop: 4, ...options});
const answer = (run, right) => { const card = deck.card(run.scene.card); return act(run, {type: 'answer', answer: right ? card.mode === 'recognition' ? card.id : String(card.answer) : 'xyzzy'}, deck); };
const missed = (count = 1, cost = 3) => ({missed: ['core:nh-vikingtiden-lindisfarne', ...deckIds].slice(0, count).map((id, i) => ({id: deck.has(id) ? id : deckIds[i], cost, due: 0, tries: 1})), count: 5});
const deckIds = data.targets.filter(card => card.domainId === 'romfart' && deck.has(card.id)).map(card => card.id);

// ---------- Content ----------

test('there are at least four expeditions, each with its own places, guardians and subjects', () => {
  assert.ok(EXPEDITIONS.length >= 4);
  const units = new Set(data.curriculum.units.map(unit => unit.id)), domains = new Set(data.curriculum.domains.map(domain => domain.id));
  for (const route of EXPEDITIONS) {
    assert.equal(route.places.length, STOPS); assert.equal(route.stages.length, STAGES.length);
    assert.equal(new Set(route.places.map(place => place.name)).size, STOPS);
    for (const place of [route.start, ...route.places]) { assert.ok(place.text.length > 20, place.name); assert.match(place.source.url, /^https:\/\/(snl\.no|en\.wikipedia\.org)\//); assert.ok(place.at.every(Number.isFinite)); }
    for (const id of Object.keys(route.domains)) assert.ok(domains.has(id), id);
    for (const id of route.theme) assert.ok(units.has(id), id);
    for (const stage of route.stages) for (const id of stage.guardian.units) { assert.ok(units.has(id), id); assert.ok(deck.left(id) >= 5, `${id} ${deck.left(id)}`); }
  }
});

test('the land is drawn with whole numbers inside the strip', () => {
  for (const route of EXPEDITIONS) for (const shape of landOf(route).shapes) assert.ok(!/NaN|undefined|Infinity/.test(shape.d) && shape.d.startsWith('M'));
  assert.ok(rowY(-1) < HEIGHT && rowY(STOPS - 1) > 0);
});

// ---------- The map ----------

test('every map can be travelled: all stops are reached, all lead on, and paths do not cross', () => {
  for (const route of EXPEDITIONS) for (let i = 0; i < 500; i++) {
    const map = makeMap({seed: `kart-${i}`, route});
    assert.equal(map.length, STOPS);
    let reached = new Set(map[0].map((_, index) => index));
    for (const [stop, layer] of map.entries()) {
      assert.equal(reached.size, layer.length, 'alle stoppene nås');
      if (stop === STOPS - 1) break;
      for (const [index, node] of layer.entries()) {
        assert.ok(node.to.length, 'ingen blindvei');
        for (const other of layer.slice(index + 1)) assert.ok(Math.max(...node.to) <= Math.min(...other.to), 'stiene krysser ikke');
      }
      reached = new Set(layer.flatMap(node => node.to));
    }
  }
});

test('every way through has a market and a resting place near, and never three stops without a question', () => {
  for (let i = 0; i < 500; i++) {
    const map = makeMap({seed: `rytme-${i}`, route: EXPEDITIONS[i % 4]});
    const asks = node => ['question', 'hard', 'guardian'].includes(node.type);
    let longest = map[0].map(node => asks(node) ? 0 : 1);
    for (let stop = 1; stop < STOPS; stop++) {
      longest = map[stop].map((node, index) => asks(node) ? 0 : 1 + Math.max(...map[stop - 1].map((before, from) => before.to.includes(index) ? longest[from] : 0)));
      assert.ok(Math.max(...longest) <= 2);
      assert.ok(map[stop].some(asks));
    }
    for (let stage = 0, first = 0; stage < 3; first += STAGES[stage++]) {
      const rows = map.slice(first, first + STAGES[stage]);
      assert.ok(rows.flat().some(node => node.type === 'market')); assert.ok(rows.at(-2).some(node => node.type === 'rest')); assert.equal(rows.at(-1)[0].type, 'guardian');
    }
    assert.ok(map[0].every(node => node.type === 'question'));
  }
});

test('the same seed gives the same map, another seed another one', () => {
  const route = EXPEDITIONS[0], map = makeMap({seed: 'a', route});
  assert.deepEqual(makeMap({seed: 'a', route}), map); assert.notDeepEqual(makeMap({seed: 'b', route}), map);
  assert.ok(validMap(start().map));
});

test('stages add up', () => { assert.deepEqual([0, 4, 5, 9, 10, 13].map(stop => stageOf(stop).stage), [0, 0, 1, 1, 2, 2]); });

// ---------- The learning loop ----------

test('a wrong answer costs food, shows the answer and brings the card back to be won back', () => {
  let run = standing('question', {more: {missed: []}});
  const id = run.scene.card;
  run = answer(run, false);
  assert.equal(run.food, RULES.food - RULES.cost.question); assert.equal(run.scene.answered.correct, false);
  assert.deepEqual(run.missed.map(card => [card.id, card.cost]), [[id, 3]]);
  run = act(run, {type: 'next'}, deck);
  // One question later it is due, on an ordinary question.
  run.count++;
  run.map = structuredClone(run.map); run.map[2] = [{type: 'question', x: 180, domain: 'geografi', to: [0]}]; run.map[1][0].to = [0];
  run = act(run, {type: 'go', to: 0}, deck);
  assert.equal(run.scene.card, id); assert.equal(run.scene.kind, 'returning');
  const before = run.food;
  run = answer(run, true);
  assert.equal(run.food, before + 3); assert.equal(run.scene.answered.back, 3); assert.deepEqual(run.missed, []); assert.deepEqual(run.won, [id]);
});

test('what there is no room for when a card is won back becomes coins', () => {
  let run = standing('question', {more: {...missed(1, 3), food: 9, coins: 0}});
  run = answer(run, true);
  assert.equal(run.food, 10); assert.equal(run.coins, 2 + RULES.pay.returning);
});

test('missing it again costs one more, and the card still comes back', () => {
  let run = answer(standing('question', {more: missed(1, 3)}), false);
  assert.equal(run.food, RULES.food - 1); assert.equal(run.missed[0].cost, 4); assert.equal(run.missed[0].tries, 2);
});

test('hints are taken one at a time and cost the coins', () => {
  let run = standing('question');
  const most = deck.hints(run.scene.card).length;
  for (let i = 0; i < 5; i++) run = act(run, {type: 'hint'}, deck);
  assert.equal(run.scene.hints, most);
  const coins = run.coins; run = answer(run, true);
  assert.equal(run.coins, coins); assert.equal(run.scene.answered.helped, true);
});

test('an answer is given once, and empty answers do nothing', () => {
  const run = standing('question');
  assert.equal(act(run, {type: 'answer', answer: '  '}, deck), run);
  const done = answer(run, true);
  assert.equal(act(done, {type: 'answer', answer: 'mer'}, deck), done); assert.equal(act(done, {type: 'hint'}, deck), done);
  assert.equal(act(run, {type: 'next'}, deck), run); assert.equal(act(run, {type: 'finnes-ikke'}, deck), run);
});

test('«Vet ikke» costs the same and says the same as a wrong answer', () => {
  const run = act(standing('question'), {type: 'pass'}, deck);
  assert.equal(run.food, RULES.food - 3); assert.equal(run.missed.length, 1); assert.equal(run.scene.answered.answer, '');
});

test('a typed answer the grader did not know can be approved: nothing is lost and nothing is earned', () => {
  const card = data.targets.find(item => item.mode === 'recall' && deck.has(item.id));
  let run = standing('question', {more: {streak: 2}});
  run = {...run, scene: {...run.scene, card: card.id}};
  const coins = run.coins;
  run = act(run, {type: 'answer', answer: 'et annet ord'}, deck);
  run = act(run, {type: 'approve'}, deck);
  assert.equal(run.food, RULES.food); assert.equal(run.coins, coins); assert.equal(run.missed.length, 0); assert.equal(run.streak, 2); assert.equal(run.results.at(-1).right, true);
  assert.equal(act(run, {type: 'approve'}, deck), run);
  // Not for a choice, and not for an empty field.
  const passed = act({...standing('question'), scene: {...standing('question').scene, card: card.id}}, {type: 'pass'}, deck);
  assert.equal(act(passed, {type: 'approve'}, deck), passed);
});

test('no card is asked twice as new, and none gives away its answer on the way', () => {
  for (const route of EXPEDITIONS) {
    const {run} = play({route: route.id, seed: `kort-${route.id}`, skill: 0.85, deck});
    const fresh = run.results.filter(row => !['returning', 'camp'].includes(row.kind)).map(row => row.id);
    assert.equal(new Set(fresh).size, fresh.length);
    const names = wordsOnRoute(route, 0).toLowerCase();
    for (const id of fresh) { const card = deck.card(id); if (card.mode === 'recall' && /^\p{L}{4,}$/u.test(card.answer)) assert.ok(!new RegExp(`(^|[^\\p{L}])${card.answer.toLowerCase()}($|[^\\p{L}])`, 'u').test(names), `${route.id}: ${card.answer}`); }
  }
});

// ---------- Stops ----------

test('a guardian announces the topic, begins with a missed card, and asks about one topic only', () => {
  let run = atGuardian({more: missed(1, 3)});
  const unit = currentNode(run).unitId;
  assert.deepEqual([run.scene.type, run.scene.total], ['guardian', 3]);
  run = act(run, {type: 'begin'}, deck);
  assert.equal(run.scene.kind, 'returning');
  run = act(answer(run, true), {type: 'next'}, deck);
  for (let i = 0; i < 3; i++) { assert.equal(run.scene.kind, 'guardian'); assert.equal(deck.card(run.scene.card).unitId, unit); assert.equal(run.scene.guardian.index, i); run = act(answer(run, true), {type: 'next'}, deck); }
  assert.equal(run.scene.type, 'choose'); assert.equal(run.scene.offers.length, 3); assert.deepEqual(run.guardians, [{unitId: unit, right: 3, total: 3, passed: true}]);
});

test('one slip is forgiven, two cost the toll, and the last guardian ends the journey', () => {
  const through = (run, answers) => { run = act(run, {type: 'begin'}, deck); for (const right of answers) run = act(answer(run, right), {type: 'next'}, deck); return run; };
  assert.equal(through(atGuardian(), [true, false, true]).scene.type, 'choose');
  const poor = through(atGuardian({more: {food: 13}, items: ['vannsekk']}), [false, false, true]);
  assert.equal(poor.food, 13 - 3 - 3 - RULES.guardian.toll); assert.equal(poor.scene.type, 'map'); assert.match(poor.note, /tok 6 proviant/);
  assert.equal(through(atGuardian({more: {food: 10}}), [false, false, true]).status, 'lost');
  const last = through(atGuardian({stop: STOPS - 1}), [true, true, true]);
  assert.equal(last.status, 'won'); assert.equal(last.scene.type, 'end');
  assert.equal(through(atGuardian({stop: STOPS - 1, more: {food: 8}}), [false, false, true]).status, 'lost');
});

test('a hard question gives a choice of things only when it was answered without help', () => {
  const run = standing('hard');
  assert.equal(run.scene.kind, 'hard');
  assert.equal(act(answer(run, true), {type: 'next'}, deck).scene.offers.length, 2);
  assert.equal(act(answer(act(run, {type: 'hint'}, deck), true), {type: 'next'}, deck).scene.type, 'map');
  assert.equal(answer(run, false).food, RULES.food - 4);
  const coins = act(act(answer(run, true), {type: 'next'}, deck), {type: 'choose'}, deck);
  assert.equal(coins.coins, RULES.coins + 4 + 3);
});

test('resting gives food or a new try at what was missed', () => {
  const run = standing('rest', {more: {...missed(3, 3), food: 4}});
  assert.equal(act(run, {type: 'sleep'}, deck).food, 7); assert.equal(act(run, {type: 'sleep'}, deck).scene.type, 'map');
  let tried = act(run, {type: 'practise'}, deck);
  assert.equal(tried.scene.kind, 'camp');
  tried = act(answer(tried, false), {type: 'next'}, deck);
  assert.equal(tried.food, 4, 'å prøve igjen her koster ingenting');
  tried = act(answer(tried, true), {type: 'next'}, deck);
  assert.equal(tried.food, 7); assert.equal(tried.scene.type, 'map'); assert.equal(tried.missed.length, 2);
  const rested = standing('rest'); assert.equal(act(rested, {type: 'practise'}, deck), rested);
  assert.equal(act(run, {type: 'leave'}, deck).scene.type, 'map');
});

test('a market sells food and things for coins, and nothing on credit', () => {
  let run = standing('market', {more: {coins: 30, food: 2}});
  assert.equal(run.scene.stock.length, 3);
  for (let i = 0; i < 4; i++) run = act(run, {type: 'buy', item: 'food'}, deck);
  assert.equal(run.food, 6); assert.equal(run.coins, 20);
  const id = run.scene.stock[0]; run = act(run, {type: 'buy', item: id}, deck);
  assert.ok(run.items.includes(id)); assert.equal(run.coins, 20 - itemById(id).price);
  assert.equal(act(run, {type: 'buy', item: id}, deck), run);
  const poor = {...run, coins: 0}; assert.equal(act(poor, {type: 'buy', item: run.scene.stock[1]}, deck), poor);
  assert.equal(act(run, {type: 'next'}, deck).scene.type, 'map');
});

test('a full bag means choosing what to leave, and nothing happens before that', () => {
  const run = standing('find', {items: ['kompass', 'kart', 'telt', 'horn', 'vannsekk'], more: {food: 13}}), item = run.scene.offers[0];
  assert.equal(act(run, {type: 'choose', item}, deck), run); assert.equal(act(run, {type: 'choose', item, drop: 'segl'}, deck), run);
  const swapped = act(run, {type: 'choose', item, drop: 'vannsekk'}, deck);
  assert.equal(swapped.items.length, BAG); assert.ok(!swapped.items.includes('vannsekk')); assert.equal(swapped.food, RULES.max);
});

test('every choice in every event can be carried out, and says what it costs', () => {
  for (const event of EVENTS) for (const [index, choice] of event.choices.entries()) {
    assert.ok(choice.label && choice.note, event.id);
    const route = event.only?.[0] || 'silkeveien';
    for (const right of [true, false]) {
      let run = {...standing('event', {route, items: ['kompass'], more: {...missed(1, 2), coins: 9, seed: `${event.id}${right}`}})};
      run = {...run, scene: {type: 'event', id: event.id, done: null}};
      const before = run;
      run = act(run, {type: 'decide', choice: index}, deck);
      assert.notEqual(run, before, `${event.id} ${index}`);
      if (choice.ask || choice.retry) { assert.equal(run.scene.type, 'question'); run = act(answer(run, right), {type: 'next'}, deck); }
      assert.ok(run.scene.done?.text, `${event.id} ${index}`);
      run = act(run, run.scene.done.item ? {type: 'gift', item: run.scene.done.item} : {type: 'next'}, deck);
      assert.equal(run.scene.type, 'map');
    }
  }
  assert.ok(EXPEDITIONS.every(route => eventsFor(route).length >= 10));
});

test('a choice the learner cannot pay for is closed, and says why', () => {
  const run = {...standing('event'), coins: 0, items: [], missed: [], scene: {type: 'event', id: 'bro', done: null}};
  assert.match(closed(run, eventById('bro').choices[0]), /mynter/); assert.equal(act(run, {type: 'decide', choice: 0}, deck), run);
  assert.match(closed(run, eventById('laerer').choices[0]), /ingen kort/); assert.match(closed(run, eventById('tung').choices[0]), /tom/);
  // Every event leaves something to do for someone with nothing.
  for (const event of EVENTS) assert.ok(event.choices.some(choice => !closed(run, choice)), event.id);
});

test('an uncertain outcome is settled by the journey, so closing the app does not change it', () => {
  const run = {...standing('event'), scene: {type: 'event', id: 'uvaer', done: null}};
  assert.deepEqual(act(run, {type: 'decide', choice: 1}, deck), act(run, {type: 'decide', choice: 1}, deck));
  const outcomes = new Set(Array.from({length: 40}, (_, i) => act({...run, seed: `utfall-${i}`}, {type: 'decide', choice: 1}, deck).food));
  assert.equal(outcomes.size, 2);
});

// ---------- Every item ----------

const effects = {
  kompass: () => { assert.equal(sight(start()), 1); assert.equal(sight({...start(), items: ['kompass']}), 3); },
  kart: () => { let run = standing('question', {items: ['kart']}); const card = data.targets.find(item => item.mode === 'recognition' && deck.has(item.id)); run = {...run, scene: {...run.scene, card: card.id}}; assert.equal(usesLeft(run, 'kart'), 3); run = act(run, {type: 'map'}, deck); assert.equal(run.scene.map, true); assert.equal(usesLeft(run, 'kart'), 2); assert.equal(act(run, {type: 'map'}, deck), run); assert.equal(deck.removed(card.id, {extra: true}).length, 1); },
  notisbok: () => { const run = answer(standing('question', {items: ['notisbok'], more: {...missed(1, 3), food: 5, coins: 0}}), true); assert.equal(run.food, 9); assert.equal(run.coins, RULES.pay.returning + 2); },
  bokmerke: () => { const late = {missed: [{id: deckIds[0], cost: 3, due: 99, tries: 1}]}; assert.equal(standing('question', {more: late}).scene.kind, 'question'); const run = standing('question', {items: ['bokmerke'], more: late}); assert.equal(run.scene.kind, 'returning'); assert.equal(answer(run, false).food, RULES.food); },
  lykt: () => { const run = answer(act(standing('question', {items: ['lykt']}), {type: 'hint'}, deck), true); assert.equal(run.scene.answered.helped, false); assert.equal(run.coins, RULES.coins + 2); const twice = answer(act(act(standing('question', {items: ['lykt']}), {type: 'hint'}, deck), {type: 'hint'}, deck), true); assert.equal(twice.coins, RULES.coins); },
  fjaerpenn: () => { const typed = items => Array.from({length: 60}, (_, i) => deck.card(standing('question', {items, more: {seed: `penn-${i}`}}).scene.card)).filter(card => card.mode === 'recall').length; assert.ok(typed(['fjaerpenn']) > typed([]) + 8); const card = data.targets.find(item => item.mode === 'recall' && deck.has(item.id)); let run = standing('question', {items: ['fjaerpenn']}); run = answer({...run, scene: {...run.scene, card: card.id}}, true); assert.equal(run.coins, RULES.coins + 4); },
  regnkappe: () => { let run = answer(standing('question', {items: ['regnkappe']}), false); assert.equal(run.food, RULES.food - 1); assert.equal(costOf(run, 'question', 'geografi'), 3); run = act(run, {type: 'next'}, deck); const next = standing('question', {stop: 5, items: ['regnkappe'], more: {used: {regnkappe: 1}}}); assert.equal(costOf(next, 'question', 'geografi'), 1, 'ny etappe'); },
  amulett: () => { let run = act(answer(standing('question', {items: ['amulett'], more: {food: 2, coins: 7}}), false), {type: 'next'}, deck); assert.deepEqual([run.status, run.food, run.coins, run.items], ['active', 1, 0, []]); assert.match(run.note, /Amuletten/); run = act(answer(standing('question', {stop: 10, items: ['amulett'], more: {food: 2}}), false), {type: 'next'}, deck); assert.equal(run.status, 'lost'); },
  vannsekk: () => { const run = {...standing('find'), scene: {type: 'choose', from: 'find', offers: ['vannsekk'], coins: 3}, food: 9}; const got = act(run, {type: 'choose', item: 'vannsekk'}, deck); assert.equal(maxFood(got), 13); assert.equal(got.food, 10); },
  telt: () => { assert.equal(restFood({...start(), items: ['telt']}), restFood(start()) + 2); },
  kjele: () => { let run = standing('rest', {items: ['kjele'], more: {...missed(1, 3), food: 2}}); run = act(run, {type: 'sleep'}, deck); assert.equal(run.scene.type, 'rest'); assert.equal(act(run, {type: 'sleep'}, deck), run); run = act(answer(act(run, {type: 'practise'}, deck), true), {type: 'next'}, deck); assert.equal(run.scene.type, 'map'); assert.equal(run.food, 8); let other = standing('rest', {items: ['kjele'], more: {...missed(1, 3), food: 2}}); other = act(answer(act(other, {type: 'practise'}, deck), true), {type: 'next'}, deck); assert.equal(other.scene.type, 'rest'); assert.equal(act(other, {type: 'sleep'}, deck).scene.type, 'map'); },
  vekt: () => { const run = {...start(), items: ['vekt']}; assert.equal(buyPrice(run, 'kart'), itemById('kart').price - 2); assert.equal(foodPrice(run), RULES.buy.price - 2); },
  pung: () => { assert.equal(answer(standing('question', {items: ['pung']}), true).coins, RULES.coins + 3); },
  firklover: () => { for (let i = 0; i < 20; i++) assert.equal(act({...standing('event'), items: ['firklover'], coins: 0, seed: `kløver-${i}`, scene: {type: 'event', id: 'uvaer', done: null}}, {type: 'decide', choice: 1}, deck).coins, 5); },
  kronike: () => { const run = {...start(), items: ['kronike']}; assert.equal(costOf(run, 'question', 'norgeshistorie'), 2); assert.equal(costOf(run, 'question', 'geografi'), 3); },
  stjernetavle: () => { const run = {...start(), items: ['stjernetavle']}; assert.equal(costOf(run, 'question', 'romfart'), 2); assert.equal(costOf(run, 'question', 'litteratur'), 3); },
  sangbok: () => { const card = data.targets.find(item => item.domainId === 'litteratur' && deck.has(item.id)); let run = standing('question', {route: 'norskekysten', items: ['sangbok']}); run = answer({...run, scene: {...run.scene, card: card.id}}, true); assert.equal(run.food, RULES.food + 1); },
  vandrestav: () => { const run = {...start(), items: ['vandrestav'], path: [0], scene: {type: 'map'}}; run.map = structuredClone(run.map); run.map[0][0].to = [0]; assert.deepEqual(openStops(run), run.map[1].map((_, i) => i)); assert.deepEqual(openStops({...run, items: []}), [0]); },
  horn: () => { let run = act(atGuardian({items: ['horn', 'vannsekk'], more: {food: 13}}), {type: 'begin'}, deck); for (const right of [false, false, true]) run = act(answer(run, right), {type: 'next'}, deck); assert.equal(run.food, 13 - 6 - 4); },
  segl: () => { let run = act(atGuardian({items: ['segl'], more: {food: 5}}), {type: 'begin'}, deck); run = answer(run, true); assert.equal(run.food, 6); },
  terning: () => { let run = standing('question', {items: ['terning']}); const first = run.scene.card; run = act(run, {type: 'swap'}, deck); assert.notEqual(run.scene.card, first); assert.equal(act(run, {type: 'swap'}, deck), run); const back = standing('question', {items: ['terning'], more: missed()}); assert.equal(act(back, {type: 'swap'}, deck), back); const guard = act(act(atGuardian({items: ['terning']}), {type: 'begin'}, deck), {type: 'swap'}, deck); assert.equal(deck.card(guard.scene.card).unitId, currentNode(guard).unitId); },
  niste: () => { const run = act(standing('question', {items: ['niste'], more: {food: 3}}), {type: 'eat'}, deck); assert.equal(run.food, 7); assert.deepEqual(run.items, []); assert.equal(run.scene.type, 'question'); assert.equal(act(run, {type: 'eat'}, deck), run); },
  byttevare: () => { const run = act(standing('market', {items: ['byttevare']}), {type: 'sell'}, deck); assert.equal(run.coins, RULES.coins + SELL_PRICE); assert.deepEqual(run.items, []); },
  tromme: () => { const run = standing('question', {items: ['tromme'], more: {streak: 2, food: 4}}); assert.equal(answer(run, true).food, 5); assert.equal(answer({...run, streak: 1}, true).food, 4); },
  lupe: () => { const run = answer(standing('hard', {items: ['lupe']}), true); assert.equal(run.coins, RULES.coins + 6); assert.equal(act(run, {type: 'next'}, deck).scene.offers.length, 3); },
  skjold: () => { const run = {...start(), items: ['skjold']}; assert.deepEqual([costOf(run, 'hard', 'geografi'), costOf(run, 'guardian', 'geografi'), costOf(run, 'question', 'geografi')], [3, 2, 3]); }
};
test('there are at least twenty things, each with a rule, a price and a drawing', () => {
  assert.ok(ITEMS.length >= 20);
  for (const item of ITEMS) assert.ok(item.name && item.text.length > 20 && item.price > 0 && ITEM_ICONS[item.id], item.id);
  assert.deepEqual(Object.keys(effects).sort(), ITEMS.map(item => item.id).sort());
  for (const route of EXPEDITIONS) assert.ok(itemsFor(route).length >= 20);
  assert.ok(!itemsFor(routeById('manen')).some(item => item.id === 'sangbok'));
  assert.equal(new Set(Object.values(GROUPS).flat()).size, data.curriculum.domains.length, 'hvert fag hører til én gruppe');
});
for (const [id, check] of Object.entries(effects)) test(`gjenstand: ${itemById(id).name}`, check);

test('no thing is worth so much that it is always the right choice', () => {
  const fast = quickDeck(), won = ITEMS.map(item => rate({route: 'norskekysten', skill: 0.7, journeys: 400, keep: item.id, deck: fast}).won);
  assert.ok(Math.max(...won) - Math.min(...won) < 0.27, `${Math.min(...won)}–${Math.max(...won)}`);
});

// ---------- Balance ----------

test('seventy percent right wins about half of the first step, ninety nearly always', () => {
  const fast = quickDeck(), rates = [0.5, 0.7, 0.9].map(skill => EXPEDITIONS.reduce((sum, route) => sum + rate({route: route.id, skill, journeys: 1000, deck: fast}).won, 0) / EXPEDITIONS.length);
  assert.ok(rates[0] < 0.3, `${rates[0]}`); assert.ok(rates[1] > 0.45 && rates[1] < 0.65, `${rates[1]}`); assert.ok(rates[2] > 0.92, `${rates[2]}`);
});
test('every step is harder than the one before', () => {
  const fast = quickDeck(), won = STEPS.map((_, i) => rate({route: 'silkeveien', step: i + 1, skill: 0.7, journeys: 1500, deck: fast}).won);
  for (let i = 1; i < won.length; i++) assert.ok(won[i] < won[i - 1] + 0.02, won.join(' '));
  assert.ok(won.at(-1) < won[0] - 0.15);
});

// ---------- Saving ----------

test('a run read back in any state goes on exactly as if the app had stayed open', () => {
  for (let i = 0; i < 24; i++) {
    const route = EXPEDITIONS[i % 4].id, options = {route, step: i % MAX_STEP + 1, seed: `lagring-${i}`, skill: 0.75};
    const seen = new Set(), scenes = [];
    // The deck writes down every run it is asked about by playing through a wrapper around act.
    const plain = play({...options, deck}).run;
    let run = newRun({...options, now: at, deck});
    const random = seeded(`${options.seed}:spor`);
    for (let n = 0; n < 300 && run.status === 'active'; n++) {
      const back = readRun(JSON.parse(JSON.stringify(run)));
      assert.ok(back, `${run.scene.type}`); seen.add(run.scene.type); scenes.push(run.scene.type);
      const {scene} = run, one = list => list[Math.floor(random() * list.length)], drop = run.items.length >= BAG ? run.items[0] : undefined;
      const action = scene.type === 'choose' ? {type: 'choose', item: scene.offers[0], drop} : scene.type === 'map' ? {type: 'go', to: one(openStops(run))} : scene.type === 'guardian' ? {type: 'begin'}
        : scene.type === 'question' ? scene.answered ? {type: 'next'} : {type: 'answer', answer: random() < 0.85 ? deck.card(scene.card).mode === 'recognition' ? scene.card : String(deck.card(scene.card).answer) : 'feil'}
        : scene.type === 'rest' ? {type: 'leave'} : scene.type === 'market' ? {type: 'next'} : scene.done ? scene.done.item ? {type: 'gift', item: scene.done.item, drop} : {type: 'next'} : {type: 'decide', choice: eventById(scene.id).choices.findIndex(choice => !closed(run, choice))};
      const next = act(run, action, deck);
      assert.notEqual(next, run, `${JSON.stringify(action)} i ${scene.type}`);
      const strip = value => { const {resume, ...rest} = value; return JSON.parse(JSON.stringify(rest)); };
      assert.deepEqual(strip(act(back, action, deck)), strip(next));
      run = next;
    }
    assert.notEqual(run.status, 'active'); assert.notEqual(plain.status, 'active');
  }
});

test('a damaged run is turned away, whatever is wrong with it', () => {
  const run = JSON.parse(JSON.stringify(standing('question')));
  assert.ok(readRun(run));
  const broken = [null, 3, [], 'x', {}, {...run, route: 'mars'}, {...run, step: 9}, {...run, step: '1'}, {...run, status: 'won'}, {...run, map: []}, {...run, map: run.map.slice(1)}, {...run, map: run.map.map(layer => layer.map(node => ({...node, to: []})))}, {...run, map: run.map.map(layer => layer.map(node => ({...node, to: [7]})))}, {...run, path: [0, 9]}, {...run, path: 'x'}, {...run, path: []}, {...run, food: -1}, {...run, food: null}, {...run, coins: 1.5}, {...run, items: null}, {...run, missed: [null]}, {...run, missed: [{id: 'a'}]}, {...run, results: 4}, {...run, scene: null}, {...run, scene: {type: 'constructor'}}, {...run, scene: {type: 'question', card: 'a', hints: 0, answered: null, kind: 'ukjent'}}, {...run, scene: {type: 'question', card: 'a', hints: 0, answered: null, kind: 'guardian'}}, {...run, scene: {type: 'question', card: 'a', hints: 0, answered: null, kind: 'camp'}}, {...run, scene: {type: 'question', card: 'a', hints: 0, answered: null, kind: 'ask'}}, {...run, scene: {type: 'event', id: 'borte', done: null}}, {...run, scene: {type: 'market', stock: ['borte'], sold: [], food: 0}}, {...run, scene: {type: 'choose', from: 'find', offers: 'x', coins: 1}}];
  for (const [i, saved] of broken.entries()) assert.equal(readRun(saved), null, `nummer ${i}`);
  // Small faults do not cost the journey.
  const mended = readRun({...run, items: ['kart', 'kart', 'borte'], used: 'x', note: 5, food: 99});
  assert.deepEqual([mended.items, mended.used, mended.note, mended.food], [['kart'], {}, '', RULES.max]);
});

test('cards that leave Atlas do not stop a journey', () => {
  const without = ids => createDeck({targets: data.targets.filter(card => !ids.includes(card.id))});
  let run = standing('question', {more: missed(2, 3)});
  const less = without([run.scene.card]);
  const mended = mendRun(run, less);
  assert.ok(less.has(mended.scene.card)); assert.equal(mended.scene.answered, null); assert.equal(mended.missed.length, 1);
  assert.equal(mendRun(run, deck), run);
  run = act(act(atGuardian(), {type: 'begin'}, deck), {type: 'hint'}, deck);
  const guard = mendRun(run, without([run.scene.card]));
  assert.equal(guard.scene.kind, 'guardian'); assert.notEqual(guard.scene.card, run.scene.card);
  const answered = answer(standing('question'), false);
  assert.equal(mendRun(answered, without([answered.scene.card])).scene.type, 'map');
  const camp = act(standing('rest', {more: missed(2, 3)}), {type: 'practise'}, deck);
  assert.ok(readRun(mendRun(camp, without([camp.scene.card, ...camp.scene.camp.queue]))));
});

// ---------- The end ----------

test('ending early, running out and arriving all give a summary with what to practise', () => {
  const left = act(answer(standing('question'), false), {type: 'stop'}, deck);
  assert.equal(left.status, 'left');
  const summary = summarise(left, at);
  assert.equal(summary.practise.length, 1); assert.equal(summary.stops, 2); assert.equal(summary.right, 0);
  assert.equal(act(left, {type: 'next'}, deck), left);
  const {run} = play({route: 'manen', seed: 'hjem', skill: 0.95, deck});
  assert.equal(run.status, 'won'); assert.equal(rankOf(run), 100); assert.equal(winKey(run), 'game:ekspedisjonen:manen:1');
  assert.ok(rankOf({...run, status: 'lost', path: Array(13)}) < 100 && rankOf({...run, status: 'left', step: 2, path: []}) === 100);
  assert.ok(JSON.stringify(summarise(run, at)).length < 6000);
});

test('a journey starts with one thing out of three, and the start cannot be skipped', () => {
  const run = start();
  assert.equal(run.scene.offers.length, 3); assert.equal(act(run, {type: 'choose'}, deck), run);
  const packed = act(run, {type: 'choose', item: run.scene.offers[1]}, deck);
  assert.equal(packed.scene.type, 'map'); assert.equal(openStops(packed).length, 3); assert.equal(act(packed, {type: 'go', to: 7}, deck), packed);
  assert.equal(placeAt(routeById('silkeveien'), 0).name, 'Chang’an'); assert.match(packed.resume, /Silkeveien/);
  assert.equal(guardianAsks(start({step: 4})), 4); assert.equal(start({step: 2}).food, RULES.food - 2);
});
