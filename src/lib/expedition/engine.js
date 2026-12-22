// The rules of the expedition. A run is plain data; every step is act(run, action, deck) and gives back a new run, so what
// is on the screen, what is saved and what is tested are the same thing. Chance comes from the run's own seed and a
// counter: closing the app and trying again gives the same outcome.
import {seeded, shuffled} from '../seeded.js';
import {normalizeAnswer} from '../exercises.js';
import {BAG, GROUPS, SELL_PRICE, itemById, itemsFor} from './items.js';
import {eventById, eventsFor} from './events.js';
import {STAGES, STOPS, makeMap, stageOf, validMap} from './map.js';
import {placeAt, routeById, wordsOnRoute} from './routes.js';

export const RULES = {
  food: 8, max: 10, coins: 3,
  cost: {question: 3, hard: 4, guardian: 3, returning: 1},
  pay: {question: 2, hard: 4, guardian: 1, returning: 1, ask: 0},
  rest: 3, retries: 2, wait: 1,
  // One wrong answer is forgiven. More than that costs a toll; all of them right gives food for the road.
  guardian: {asks: 3, slips: 1, food: 2, toll: 6},
  buy: {food: 2, price: 5, times: 2},
  amulet: 1
};

/** The steps. Each one keeps what the ones before it added. */
export const STEPS = [
  {name: 'Trinn 1', text: 'De vanlige reglene, og mest kort fra grunnlaget.'},
  {name: 'Trinn 2', text: 'Kortene er litt vanskeligere, og du starter med 2 proviant mindre.', food: -2},
  {name: 'Trinn 3', text: 'En hvil gir 1 proviant mindre.', rest: -1},
  {name: 'Trinn 4', text: 'Vokterne stiller ett spørsmål til, og kortene blir vanskeligere igjen.', asks: 1},
  {name: 'Trinn 5', text: 'Et galt svar koster 1 proviant mer.', cost: 1}
];
export const MAX_STEP = STEPS.length;
const extra = (run, key) => STEPS.slice(0, run.step).reduce((sum, step) => sum + (step[key] || 0), 0);

// The map never changes during a journey, so the steps share it.
const clone = ({map, ...run}) => ({...JSON.parse(JSON.stringify(run)), map});
export const carries = (run, id) => run.items.includes(id);
export const maxFood = run => RULES.max + (carries(run, 'vannsekk') ? 3 : 0);
export const usesLeft = (run, id) => carries(run, id) ? (itemById(id).uses || 0) - (run.used[id] || 0) : 0;
export const stageNow = run => stageOf(Math.max(0, run.path.length - 1)).stage;
export const restFood = run => RULES.rest + extra(run, 'rest') + (carries(run, 'telt') ? 2 : 0);
export const guardianAsks = run => RULES.guardian.asks + extra(run, 'asks');
export const guardianToll = run => RULES.guardian.toll - (carries(run, 'horn') ? 2 : 0);
/** The amulet has no power on the last stage. */
export const amuletWorks = run => carries(run, 'amulett') && stageNow(run) < STAGES.length - 1;
export const buyPrice = (run, id) => Math.max(1, itemById(id).price - (carries(run, 'vekt') ? 2 : 0));
export const foodPrice = run => Math.max(1, RULES.buy.price - (carries(run, 'vekt') ? 2 : 0));
/** Cards that can come back on the next ordinary question. */
export const dueMissed = run => run.missed.filter(card => card.due <= run.count || carries(run, 'bokmerke'));
export const currentNode = run => run.path.length ? run.map[run.path.length - 1][run.path.at(-1)] : null;

/** What a wrong answer to this question costs right now. Shown before the learner answers. */
export function costOf(run, kind, domainId) {
  if (kind === 'camp' || kind === 'ask') return 0;
  if (kind === 'returning') return carries(run, 'bokmerke') ? 0 : RULES.cost.returning;
  let cost = RULES.cost[kind] + extra(run, 'cost');
  if (kind !== 'question' && carries(run, 'skjold')) cost--;
  if (carries(run, 'kronike') && GROUPS.historie.includes(domainId)) cost--;
  if (carries(run, 'stjernetavle') && GROUPS.natur.includes(domainId)) cost--;
  if (carries(run, 'regnkappe') && !run.used.regnkappe) cost -= 2;
  return Math.max(0, cost);
}

const random = (run, name) => seeded(`${run.seed}:${name}:${run.rolls++}`);
const addFood = (run, amount) => { const before = run.food; run.food = Math.max(0, Math.min(maxFood(run), run.food + amount)); return run.food - before; };
const addCoins = (run, amount) => { const before = run.coins; run.coins = Math.max(0, run.coins + amount); return run.coins - before; };
const say = (run, text) => { run.note = [run.note, text].filter(Boolean).join(' '); };

/** Things the learner does not have, drawn without repeats. */
function offer(run, count, name) {
  const items = itemsFor(routeById(run.route)).filter(item => !carries(run, item.id));
  return shuffled(items, random(run, name)).slice(0, count).map(item => item.id);
}
/** Puts a thing in the bag. When it is full, one has to go; without a choice nothing changes and it says so. */
function take(run, id, drop) {
  if (!itemById(id) || carries(run, id)) return false;
  if (run.items.length >= BAG) {
    if (!carries(run, drop)) return false;
    run.items = run.items.filter(item => item !== drop);
    run.food = Math.min(run.food, maxFood(run));
  }
  run.items.push(id);
  if (id === 'vannsekk') addFood(run, 1);
  return true;
}

// ---------- Questions ----------

const LEVELS = {
  question: [[1, 2], [1, 2, 3], [1, 2, 3], [2, 3, 4], [2, 3, 4]],
  hard: [[3, 4], [3, 4], [3, 4], [3, 4], [3, 4]],
  guardian: [[1, 2], [2, 3], [3, 4], [3, 4]]
};
/** Everything the learner has read on this journey; a card whose answer stands there is left out. */
const shownWords = (run, deck) => normalizeAnswer(wordsOnRoute(routeById(run.route), run.path.length)) + ' ' + run.asked.map(id => deck.words(id)).join(' ');

function draw(run, deck, {kind, domainId = '', unitId = '', index = 0}) {
  const chance = random(run, `kort-${kind}`), route = routeById(run.route);
  const steps = kind === 'guardian' ? LEVELS.guardian[Math.min(index + (run.step >= 4 ? 1 : 0), 3)] : (LEVELS[kind] || LEVELS.question)[run.step - 1];
  const mode = carries(run, 'fjaerpenn') && kind !== 'guardian' && chance() < 0.6 ? 'recall' : '';
  return deck.pick({random: chance, steps, mode, domainId, unitId, theme: route.theme, exclude: new Set(run.asked), shown: shownWords(run, deck)});
}
function ask(run, deck, scene, wish = {}) {
  const id = scene.card || draw(run, deck, {kind: scene.kind, ...wish});
  if (!run.asked.includes(id)) run.asked.push(id);
  run.scene = {type: 'question', hints: 0, map: false, answered: null, ...scene, card: id};
}

function returningCard(run) {
  const due = dueMissed(run).sort((a, b) => a.due - b.due || a.id.localeCompare(b.id));
  return due[0] || null;
}

// ---------- Arriving ----------

function arrive(run, deck) {
  const node = currentNode(run), stop = run.path.length - 1, {stage, index} = stageOf(stop);
  if (index === 0 && stop > 0) run.used = {};
  run.note = '';
  if (node.type === 'question') {
    const back = returningCard(run);
    if (back) ask(run, deck, {kind: 'returning', card: back.id});
    else ask(run, deck, {kind: 'question'}, {domainId: node.domain});
  } else if (node.type === 'hard') ask(run, deck, {kind: 'hard'}, {domainId: node.domain});
  else if (node.type === 'rest') run.scene = {type: 'rest', left: carries(run, 'kjele') ? 2 : 1, slept: false, practised: false};
  else if (node.type === 'market') run.scene = {type: 'market', stock: offer(run, 3, 'marked'), sold: [], food: 0};
  else if (node.type === 'find') run.scene = {type: 'choose', from: 'find', offers: offer(run, 2, 'funn'), coins: 3};
  else if (node.type === 'guardian') run.scene = {type: 'guardian', stage, total: guardianAsks(run), index: 0, right: 0};
  else {
    const events = eventsFor(routeById(run.route)), fresh = events.filter(event => !run.events.includes(event.id));
    const event = shuffled(fresh.length ? fresh : events, random(run, 'hendelse'))[0];
    run.events.push(event.id);
    run.scene = {type: 'event', id: event.id, done: null};
  }
}
const toMap = run => { run.scene = {type: 'map'}; };

/** After every answer and event: is there food left to go on? */
function carryOn(run, then) {
  if (run.food <= 0) {
    if (!amuletWorks(run)) { end(run, 'lost'); return; }
    run.items = run.items.filter(id => id !== 'amulett');
    run.food = RULES.amulet;
    run.coins = 0;
    say(run, `Amuletten sprakk. Du har ${RULES.amulet} proviant igjen, men ingen mynter.`);
  }
  then();
}
function end(run, status) { run.status = status; run.scene = {type: 'end'}; }

// ---------- Answers ----------

function grade(run, deck, answer) {
  const scene = run.scene, card = deck.card(scene.card), {correct, note} = deck.grade(scene.card, answer);
  const kind = scene.kind, price = costOf(run, kind, card?.domainId);
  // The first hint is free with a lantern; every other hint means the answer was given with help.
  const helped = scene.hints > (carries(run, 'lykt') ? 1 : 0);
  const result = {correct, note, answer: String(answer), cost: 0, coins: 0, food: 0, back: 0, helped, approved: false};
  const missed = run.missed.find(item => item.id === scene.card);
  run.count++;
  if (correct) {
    let coins = helped ? 0 : (RULES.pay[kind] ?? 1) + (carries(run, 'pung') ? 1 : 0) + (kind === 'hard' && carries(run, 'lupe') ? 2 : 0) + (card?.mode === 'recall' && carries(run, 'fjaerpenn') ? 2 : 0);
    if (missed) {
      // Winning back what the card cost is the heart of the game. What there is no room for becomes coins.
      const back = missed.cost + (carries(run, 'notisbok') ? 1 : 0);
      result.back = addFood(run, back);
      coins += back - result.back + (carries(run, 'notisbok') ? 2 : 0);
      run.missed = run.missed.filter(item => item !== missed);
      run.won.push(scene.card);
    }
    run.streak++;
    if (carries(run, 'tromme') && run.streak % 3 === 0) result.food += addFood(run, 1);
    if (carries(run, 'sangbok') && GROUPS.kunst.includes(card?.domainId)) result.food += addFood(run, 1);
    if (kind === 'guardian' && carries(run, 'segl')) result.food += addFood(run, 1);
    result.coins = addCoins(run, coins);
    if (kind === 'guardian') scene.guardian.right++;
  } else {
    result.streak = run.streak;
    run.streak = 0;
    result.cost = -addFood(run, -price);
    if (carries(run, 'regnkappe') && !run.used.regnkappe && ['question', 'hard', 'guardian'].includes(kind)) { run.used.regnkappe = 1; result.coat = true; }
    if (missed) { missed.cost += result.cost; missed.due = run.count + RULES.wait; missed.tries++; }
    // A question in an event has its own price, so there is nothing to win back but the card itself still returns.
    else run.missed.push({id: scene.card, cost: result.cost, due: run.count + RULES.wait, tries: 1});
  }
  run.results.push({id: scene.card, right: correct, kind, helped});
  scene.answered = result;
}

/** «Svaret mitt var riktig»: for a typed answer the grader did not know. Nothing is lost, and nothing is earned. */
function approve(run, deck) {
  const scene = run.scene, result = scene.answered;
  if (!result || result.correct || result.approved || deck.card(scene.card)?.mode !== 'recall' || !result.answer.trim()) return false;
  addFood(run, result.cost);
  run.missed = run.missed.filter(item => item.id !== scene.card);
  if (result.coat) delete run.used.regnkappe;
  run.streak = result.streak || 0;
  if (scene.kind === 'guardian') scene.guardian.right++;
  run.results[run.results.length - 1] = {...run.results.at(-1), right: true, approved: true};
  scene.answered = {...result, correct: true, approved: true, cost: 0, coat: false};
  return true;
}

// ---------- After a question ----------

function afterQuestion(run, deck) {
  const scene = run.scene, right = scene.answered.correct;
  // An event settles what the answer was worth, whichever question it asked.
  if (scene.event) {
    const choice = eventById(scene.event.id).choices[scene.event.choice], outcome = (choice.ask || choice.retry)[right ? 'right' : 'wrong'];
    return eventDone(run, scene.event.id, outcome);
  }
  if (scene.kind === 'returning' && scene.guardian) return carryOn(run, () => ask(run, deck, {kind: 'guardian', guardian: scene.guardian}, {unitId: scene.guardian.unitId, index: 0}));
  if (scene.kind === 'guardian') return carryOn(run, () => {
    const guardian = {...scene.guardian, index: scene.guardian.index + 1};
    if (guardian.index < guardian.total) return ask(run, deck, {kind: 'guardian', guardian}, {unitId: guardian.unitId, index: guardian.index});
    guardianDone(run, guardian);
  });
  if (scene.kind === 'hard') return carryOn(run, () => {
    if (right && !scene.answered.helped && !scene.answered.approved) run.scene = {type: 'choose', from: 'hard', offers: offer(run, carries(run, 'lupe') ? 3 : 2, 'hardt'), coins: 3};
    else toMap(run);
  });
  if (scene.kind === 'camp') return carryOn(run, () => {
    const {left, queue, slept} = scene.camp;
    if (queue.length) return ask(run, deck, {kind: 'camp', card: queue[0], camp: {left, slept, queue: queue.slice(1)}});
    if (left > 0) run.scene = {type: 'rest', left, slept, practised: true};
    else toMap(run);
  });
  carryOn(run, () => toMap(run));
}

function guardianDone(run, guardian) {
  const last = run.path.length === STOPS, passed = guardian.total - guardian.right <= RULES.guardian.slips;
  run.guardians.push({unitId: guardian.unitId, right: guardian.right, total: guardian.total, passed});
  if (!passed) {
    const toll = -addFood(run, -guardianToll(run));
    return carryOn(run, () => { if (last) return end(run, 'won'); say(run, `Vokteren lot deg gå, men tok ${toll} proviant.`); toMap(run); });
  }
  if (last) return end(run, 'won');
  const food = guardian.right === guardian.total ? addFood(run, RULES.guardian.food) : 0;
  run.scene = {type: 'choose', from: 'guardian', offers: offer(run, 3, 'vokter'), coins: 4, food};
}

function eventDone(run, id, outcome) {
  const done = {text: outcome.text || '', food: 0, coins: 0, item: '', lost: ''};
  if (outcome.lose && run.items.length) {
    done.lost = shuffled(run.items, random(run, 'mister'))[0];
    run.items = run.items.filter(item => item !== done.lost);
  }
  if (outcome.food) done.food = addFood(run, outcome.food);
  if (outcome.coins) done.coins = addCoins(run, outcome.coins);
  // A thing is laid in front of the learner, so a full bag is still a choice.
  if (outcome.item) done.item = outcome.item === 'any' || carries(run, outcome.item) ? offer(run, 1, 'gave')[0] || '' : outcome.item;
  run.scene = {type: 'event', id, done};
}

/** Whether the learner can make this choice, and why not. */
export function closed(run, choice) {
  const needs = choice.needs || {};
  if (needs.coins && run.coins < needs.coins) return 'Du har ikke nok mynter';
  if (needs.item && !run.items.length) return 'Sekken er tom';
  if (needs.missed && !run.missed.length) return 'Du har ingen kort å ta igjen';
  return '';
}

// ---------- The start and the actions ----------

export function newRun({route: routeId, step = 1, seed, id = seed, now, deck}) {
  const route = routeById(routeId), run = {
    id, seed, route: routeId, step, status: 'active', startedAt: now, updatedAt: now, rolls: 0, count: 0, streak: 0,
    map: makeMap({seed, route}), path: [], food: RULES.food, coins: RULES.coins, items: [], used: {},
    asked: [], missed: [], won: [], results: [], events: [], guardians: [], note: '', scene: null
  };
  run.food += extra(run, 'food');
  // The topics are settled at the start, so the map can say what every guardian will ask about.
  for (const [stop, layer] of run.map.entries()) {
    const {stage, last} = stageOf(stop);
    if (!last) continue;
    const units = shuffled(route.stages[stage].guardian.units, random(run, 'emne'));
    layer[0].unitId = units.find(unit => deck.left(unit) >= RULES.guardian.asks + 1) || units[0];
  }
  run.scene = {type: 'choose', from: 'start', offers: offer(run, 3, 'start'), coins: 0};
  return run;
}

/** The stops the learner can go to now, as places in the next row. */
export function openStops(run) {
  if (run.status !== 'active' || run.scene?.type !== 'map' || run.path.length >= STOPS) return [];
  const next = run.map[run.path.length], node = currentNode(run);
  return !node || carries(run, 'vandrestav') ? next.map((_, index) => index) : [...new Set(node.to)];
}
/** How many rows ahead the learner can see what the stops hold. */
export const sight = run => carries(run, 'kompass') ? 3 : 1;

const ACTIONS = {
  // Choosing one of several things, or taking coins instead.
  choose(run, {item, drop}) {
    const scene = run.scene;
    if (scene.type !== 'choose') return false;
    if (item) { if (!scene.offers.includes(item) || !take(run, item, drop)) return false; }
    else if (scene.from === 'start') return false;
    else addCoins(run, scene.coins);
    toMap(run);
  },
  go(run, {to}, deck) {
    if (!openStops(run).includes(to)) return false;
    run.path.push(to);
    arrive(run, deck);
  },
  begin(run, _, deck) {
    if (run.scene.type !== 'guardian') return false;
    const {type, ...rest} = run.scene, unitId = currentNode(run).unitId, guardian = {...rest, unitId};
    // A guardian begins with a card that was missed, so there is always a chance to win it back before the test.
    const back = [...run.missed].sort((a, b) => b.cost - a.cost || a.due - b.due || a.id.localeCompare(b.id))[0];
    if (back) ask(run, deck, {kind: 'returning', card: back.id, guardian});
    else ask(run, deck, {kind: 'guardian', guardian}, {unitId, index: 0});
  },
  hint(run, _, deck) {
    const scene = run.scene;
    if (scene.type !== 'question' || scene.answered || scene.hints >= deck.hints(scene.card).length) return false;
    scene.hints++;
  },
  map(run, _, deck) {
    const scene = run.scene;
    if (scene.type !== 'question' || scene.answered || scene.map || usesLeft(run, 'kart') < 1 || deck.card(scene.card)?.mode !== 'recognition') return false;
    scene.map = true;
    run.used.kart = (run.used.kart || 0) + 1;
  },
  // Only a new question can be swapped; a card that has come back is there because it was missed.
  swap(run, _, deck) {
    const scene = run.scene;
    if (scene.type !== 'question' || scene.answered || usesLeft(run, 'terning') < 1 || ['returning', 'camp'].includes(scene.kind) || scene.retry) return false;
    run.used.terning = (run.used.terning || 0) + 1;
    const {card, hints, map, answered, type, ...rest} = scene, node = currentNode(run);
    if (map) run.used.kart--;
    ask(run, deck, rest, scene.kind === 'guardian' ? {unitId: scene.guardian.unitId, index: scene.guardian.index} : {domainId: node.domain || ''});
  },
  answer(run, {answer}, deck) {
    if (run.scene.type !== 'question' || run.scene.answered || !String(answer ?? '').trim()) return false;
    grade(run, deck, answer);
  },
  // «Vet ikke»: the same price as a wrong answer, and the same explanation.
  pass(run, _, deck) {
    if (run.scene.type !== 'question' || run.scene.answered) return false;
    grade(run, deck, '');
  },
  approve: (run, _, deck) => approve(run, deck),
  next(run, _, deck) {
    const scene = run.scene;
    if (scene.type === 'question' && scene.answered) return afterQuestion(run, deck);
    if (scene.type === 'event' && scene.done && !scene.done.item) return carryOn(run, () => toMap(run));
    if (scene.type === 'market') return toMap(run);
    return false;
  },
  sleep(run) {
    const scene = run.scene;
    if (scene.type !== 'rest' || scene.slept || scene.left < 1) return false;
    const got = addFood(run, restFood(run));
    say(run, got ? `Du har hvilt og fått ${got} proviant.` : 'Du har hvilt. Sekken var alt full.');
    if (scene.left > 1) run.scene = {...scene, left: scene.left - 1, slept: true}; else toMap(run);
  },
  practise(run, _, deck) {
    const scene = run.scene;
    if (scene.type !== 'rest' || scene.practised || scene.left < 1 || !run.missed.length) return false;
    const [first, ...queue] = [...run.missed].sort((a, b) => b.cost - a.cost || a.due - b.due || a.id.localeCompare(b.id)).slice(0, RULES.retries).map(card => card.id);
    ask(run, deck, {kind: 'camp', card: first, camp: {left: scene.left - 1, slept: scene.slept, queue}});
  },
  leave(run) { if (run.scene.type !== 'rest') return false; toMap(run); },
  buy(run, {item, drop}) {
    const scene = run.scene;
    if (scene.type !== 'market') return false;
    if (item === 'food') {
      if (scene.food >= RULES.buy.times || run.coins < foodPrice(run) || run.food >= maxFood(run)) return false;
      run.coins -= foodPrice(run); addFood(run, RULES.buy.food); scene.food++;
      return;
    }
    const price = itemById(item) && buyPrice(run, item);
    if (!scene.stock.includes(item) || scene.sold.includes(item) || run.coins < price || !take(run, item, drop)) return false;
    run.coins -= price; scene.sold.push(item);
  },
  sell(run) {
    if (run.scene.type !== 'market' || !carries(run, 'byttevare')) return false;
    run.items = run.items.filter(id => id !== 'byttevare');
    addCoins(run, SELL_PRICE);
  },
  // An event: what the learner decides, and then what is on the table.
  decide(run, {choice: index}, deck) {
    const scene = run.scene, choice = scene.type === 'event' && !scene.done ? eventById(scene.id)?.choices[index] : null;
    if (!choice || closed(run, choice)) return false;
    const event = {id: scene.id, choice: index};
    if (choice.ask) return ask(run, deck, {kind: 'ask', event});
    if (choice.retry) return ask(run, deck, {kind: 'camp', retry: true, card: [...run.missed].sort((a, b) => b.cost - a.cost || a.due - b.due || a.id.localeCompare(b.id))[0].id, camp: null, event});
    const outcome = choice.chance ? choice.chance[carries(run, 'firklover') || random(run, 'utfall')() < 0.5 ? 'good' : 'bad'] : choice.effect;
    eventDone(run, scene.id, outcome);
  },
  gift(run, {item, drop}) {
    const scene = run.scene;
    if (scene.type !== 'event' || !scene.done?.item || (item && (item !== scene.done.item || !take(run, item, drop)))) return false;
    carryOn(run, () => toMap(run));
  },
  eat(run) {
    if (!carries(run, 'niste') || run.scene.type === 'end') return false;
    run.items = run.items.filter(id => id !== 'niste');
    addFood(run, 4);
  },
  stop(run) { end(run, 'left'); }
};

/** One step in the game. Gives back the same run when the action is not possible now, so a double tap does nothing. */
export function act(run, action, deck) {
  if (run.status !== 'active' || !ACTIONS[action.type]) return run;
  const next = clone(run);
  if (ACTIONS[action.type](next, action, deck) === false) return run;
  if (action.now) next.updatedAt = action.now;
  next.resume = resumeLine(next);
  return next;
}

export const resumeLine = run => { const route = routeById(run.route), stops = run.path.length; return `${route.title} · ${stops ? `${placeAt(route, stops).name}, stopp ${stops} av ${STOPS}` : 'klar til å dra'}`; };

// ---------- Reading and mending a saved run ----------

const whole = value => Number.isInteger(value) && value >= 0;
const strings = value => Array.isArray(value) && value.every(item => typeof item === 'string');
const SCENES = {
  map: () => true, end: () => true,
  choose: scene => strings(scene.offers) && scene.offers.every(itemById) && typeof scene.from === 'string' && Number.isFinite(scene.coins),
  question: scene => typeof scene.card === 'string' && whole(scene.hints) && (scene.answered === null || typeof scene.answered?.correct === 'boolean')
    && (scene.kind !== 'guardian' && !scene.guardian || whole(scene.guardian?.index) && whole(scene.guardian?.total) && whole(scene.guardian?.right) && typeof scene.guardian.unitId === 'string')
    && (scene.kind !== 'camp' || scene.retry === true || whole(scene.camp?.left) && strings(scene.camp?.queue))
    && (!scene.event || Boolean(eventById(scene.event.id)?.choices[scene.event.choice])) && (scene.kind !== 'ask' || Boolean(scene.event))
    && ['question', 'hard', 'guardian', 'returning', 'camp', 'ask'].includes(scene.kind),
  rest: scene => whole(scene.left),
  market: scene => strings(scene.stock) && scene.stock.every(itemById) && strings(scene.sold) && whole(scene.food),
  event: scene => Boolean(eventById(scene.id)) && (scene.done === null || typeof scene.done === 'object' && (!scene.done.item || Boolean(itemById(scene.done.item)))),
  guardian: scene => whole(scene.total) && whole(scene.index) && whole(scene.right)
};

/** A saved run that can be played on, or null. Checked as a whole: half a journey would be worse than a new one. */
export function readRun(saved) {
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return null;
  const run = JSON.parse(JSON.stringify(saved));
  const fine = typeof run.id === 'string' && run.id && typeof run.seed === 'string' && routeById(run.route) && whole(run.step) && run.step >= 1 && run.step <= MAX_STEP
    && run.status === 'active' && validMap(run.map) && Array.isArray(run.path) && run.path.length <= STOPS && run.path.every((at, stop) => whole(at) && at < run.map[stop].length)
    && [run.food, run.coins, run.rolls, run.count, run.streak].every(whole) && strings(run.items) && strings(run.asked) && strings(run.won) && strings(run.events)
    && Array.isArray(run.missed) && run.missed.every(card => typeof card?.id === 'string' && whole(card.cost) && whole(card.due)) && Array.isArray(run.results) && run.results.every(row => typeof row?.id === 'string')
    && Array.isArray(run.guardians) && run.scene && Object.hasOwn(SCENES, run.scene.type) && SCENES[run.scene.type](run.scene)
    // Being somewhere needs a stop to be at.
    && (['map', 'choose', 'end'].includes(run.scene.type) || run.path.length > 0);
  if (!fine) return null;
  run.items = [...new Set(run.items)].filter(itemById).slice(0, BAG);
  run.food = Math.min(run.food, maxFood(run));
  if (!run.used || typeof run.used !== 'object' || Array.isArray(run.used)) run.used = {};
  for (const id of Object.keys(run.used)) if (!whole(run.used[id])) delete run.used[id];
  run.note = typeof run.note === 'string' ? run.note : '';
  run.resume = resumeLine(run);
  return run;
}

/** A content update can take away cards. Those are left out, and a question that is gone is replaced by another. */
export function mendRun(run, deck) {
  const gone = [...run.missed.map(card => card.id), run.scene.card, ...(run.scene.camp?.queue || [])].some(id => id && !deck.has(id));
  if (!gone) return run;
  const next = clone(run), scene = next.scene;
  next.missed = next.missed.filter(card => deck.has(card.id));
  if (scene.camp) scene.camp.queue = scene.camp.queue.filter(deck.has);
  if (scene.type !== 'question' || deck.has(scene.card)) return next;
  if (scene.answered) { afterQuestion(next, deck); return next; }
  const {type, card, hints, map, answered, ...rest} = scene;
  const kind = scene.guardian ? 'guardian' : scene.kind === 'returning' ? 'question' : scene.kind;
  ask(next, deck, {...rest, kind}, scene.guardian ? {unitId: scene.guardian.unitId, index: scene.guardian.index} : {domainId: currentNode(next)?.domain || ''});
  return next;
}

// ---------- The result ----------

/** How far this journey counts: every step won is worth more than any journey on the step below. */
export const rankOf = run => run.status === 'won' ? run.step * 100 : (run.step - 1) * 100 + run.path.length;

/** What is left of a journey when it is over. Small enough to keep, and all the last screen needs. */
export function summarise(run, now) {
  const last = new Map(run.results.map(row => [row.id, row]));
  const first = [...new Map([...run.results].reverse().map(row => [row.id, row])).values()].reverse();
  return {
    id: run.id, route: run.route, step: run.step, status: run.status, at: now, startedAt: run.startedAt, stops: run.path.length,
    food: run.food, coins: run.coins, items: run.items, cards: last.size,
    right: first.filter(row => row.right).length,
    regained: run.won, practise: [...last.values()].filter(row => !row.right || row.helped || row.approved).map(row => row.id),
    asked: [...last.keys()], guardians: run.guardians
  };
}
export const winKey = run => `game:ekspedisjonen:${run.route}:${run.step}`;
