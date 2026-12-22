// The rules of Erobringen. A game is plain data; every step is act(run, action, deck) and gives back a new game, so what is on
// the screen, what is saved and what is tested are the same thing. Chance comes from the game's own seed and a counter:
// closing the app and trying again gives the same outcome.
import {seeded, shuffled} from '../seeded.js';
import {LANDS, REGIONS, landById, landsIn, neighbours, regionWorth} from './lands.js';
import {RIVALS, chanceOf, goesHard, rivalById, strengthens, wantsMore, wishes} from './rivals.js';

export const ME = 'du';
export const SIDES = [ME, ...RIVALS.map(rival => rival.id)];
export const RULES = {
  // Right on both tries gives one more.
  rounds: 10, tries: 2, streak: 2, most: 3, half: Math.floor(LANDS.length / 2) + 1,
  purse: 2, income: 1,
  // What a book can be used for, and what a wrong answer costs.
  strengthen: 1, hint: 1, more: 2, wrong: 1,
  hard: 2, wait: 2, crates: 5, crate: 2, offers: 3
};

/** The steps. Each one keeps what the ones before it added; the others also answer better on every step. */
export const STEPS = [
  {text: 'De vanlige reglene, og mest kort fra grunnlaget.'},
  {text: 'De andre svarer bedre.'},
  {text: 'De andre svarer enda bedre, og noen av kortene er vanskeligere.'},
  {text: 'De andre starter med ett land til. Kortene er vanskeligere.', lands: 1},
  {text: 'De andre starter med to bøker til og svarer best av alle trinnene.', purse: 2}
];
// A wrong answer ends the chance of the extra try in that round.
const MISSED = -99;
export const MAX_STEP = STEPS.length;
const extra = (run, key) => STEPS.slice(0, run.step).reduce((sum, step) => sum + (step[key] || 0), 0);

const clone = run => JSON.parse(JSON.stringify(run));
const random = (run, name) => seeded(`${run.seed}:${name}:${run.rolls++}`);

export const nameOf = side => side === ME ? 'Du' : rivalById(side)?.name || '';
export const ownerOf = (run, land) => run.board[land][0];
export const booksIn = (run, land) => run.board[land][1];
export const landsOf = (run, side) => LANDS.filter(land => ownerOf(run, land.id) === side).map(land => land.id);
export const regionsOf = (run, side) => REGIONS.filter(region => landsIn(region.id).every(land => ownerOf(run, land.id) === side)).map(region => region.id);
export const pointsOf = (run, side) => landsOf(run, side).length + regionsOf(run, side).reduce((sum, region) => sum + regionWorth(region).points, 0);
export const incomeOf = (run, side) => landsOf(run, side).length ? RULES.income + regionsOf(run, side).reduce((sum, region) => sum + regionWorth(region).books, 0) : 0;
/** Most points first. Even points are settled for the learner, then in the order the sides play. */
export const standing = run => SIDES.map(side => ({side, points: pointsOf(run, side), lands: landsOf(run, side).length, regions: regionsOf(run, side)})).sort((a, b) => b.points - a.points || SIDES.indexOf(a.side) - SIDES.indexOf(b.side));
export const leader = run => standing(run)[0].side;
/** The subjects a side has help in. */
export const helpsWith = (run, side, subject) => landsOf(run, side).some(id => landById(id).subject === subject);

/** The lands a side can go to now. The last land of a side can never be taken. */
export function reachable(run, side = ME) {
  const own = landsOf(run, side), found = new Set(), last = new Set(SIDES.filter(other => landsOf(run, other).length < 2));
  for (const from of own) for (const to of neighbours(from)) if (ownerOf(run, to) !== side && !last.has(ownerOf(run, to))) found.add(to);
  return LANDS.filter(land => found.has(land.id)).map(land => land.id);
}
/** Where one goes from: the neighbour with most books, so a wrong answer is felt least. */
export const fromFor = (run, side, to) => neighbours(to).filter(id => ownerOf(run, id) === side).sort((a, b) => booksIn(run, b) - booksIn(run, a) || a.localeCompare(b))[0] || '';

/** What a wrong answer costs besides the try: a book from the bag, otherwise one from the library one went from. */
export function priceOf(run, side, from) {
  if (run.purses[side] >= RULES.wrong) return 'purse';
  return from && booksIn(run, from) > 1 ? 'library' : '';
}
function pay(run, side, from) {
  const price = priceOf(run, side, from);
  if (price === 'purse') run.purses[side] -= RULES.wrong;
  if (price === 'library') run.board[from][1]--;
  return price;
}
/** A right answer takes away books, two when it counts double. What is left over starts the new library. */
function hit(run, side, to, count) {
  const left = booksIn(run, to) - count;
  if (left > 0) { run.board[to][1] = left; return {took: false, books: left, crate: 0}; }
  const crate = run.crates.includes(to) ? RULES.crate : 0;
  run.board[to] = [side, Math.min(RULES.most, 1 - left)];
  run.crates = run.crates.filter(land => land !== to);
  run.purses[side] += crate;
  return {took: true, books: run.board[to][1], crate};
}

// ---------- The learner's turn ----------

/** The card that comes back here: the one missed in this land, or else the oldest that has waited long enough. */
export function returning(run, to) {
  const ready = run.missed.filter(card => card.due <= run.count);
  return ready.find(card => card.land === to) || ready.find(card => card.due + RULES.wait <= run.count) || null;
}
const shownWords = (run, deck) => run.asked.map(id => deck.words(id)).join(' ');
function ask(run, deck, to, hard) {
  const back = returning(run, to), chance = random(run, 'kort');
  const drawn = back ? {id: back.id, tie: 'back'} : deck.draw({land: to, step: run.step, hard, random: chance, exclude: new Set(run.asked), shown: shownWords(run, deck)});
  if (!drawn) return false;
  if (!run.asked.includes(drawn.id)) run.asked.push(drawn.id);
  run.scene = {type: 'question', card: drawn.id, tie: drawn.tie, to, from: fromFor(run, ME, to), hard: hard && !back, hints: 0, paid: 0, answered: null};
}
/** What a hint costs now. The first is free in a subject one of the learner's libraries helps with. */
export const hintPrice = (run, subject) => run.scene.hints === 0 && helpsWith(run, ME, subject) ? 0 : RULES.hint;

function grade(run, deck, answer) {
  const scene = run.scene, {correct, note} = deck.grade(scene.card, answer), missed = run.missed.find(card => card.id === scene.card);
  const result = {correct, note, answer: String(answer), streak: run.streak, bonus: false, approved: false, price: '', took: false, books: booksIn(run, scene.to), crate: 0, holder: ownerOf(run, scene.to)};
  run.count++;
  run.tries--;
  if (correct) {
    Object.assign(result, hit(run, ME, scene.to, scene.hard || missed ? RULES.hard : 1));
    if (++run.streak === RULES.streak) { run.tries++; result.bonus = true; }
    if (missed) { run.missed = run.missed.filter(card => card !== missed); run.won.push(scene.card); }
  } else {
    result.price = pay(run, ME, scene.from);
    run.streak = MISSED;
    if (missed) missed.due = run.count + RULES.wait;
    else run.missed.push({id: scene.card, land: scene.to, due: run.count + RULES.wait - 1});
  }
  run.results.push({id: scene.card, right: correct, helped: scene.hints > 0, land: scene.to});
  scene.answered = result;
}
/** «Svaret mitt var riktig»: for a typed answer the grader did not know. Nothing is lost, the try included, and nothing is won. */
function approve(run, deck) {
  const scene = run.scene, result = scene.answered;
  if (!result || result.correct || result.approved || deck.card(scene.card)?.mode !== 'recall' || !result.answer.trim()) return false;
  if (result.price === 'purse') run.purses[ME] += RULES.wrong;
  if (result.price === 'library') run.board[scene.from][1]++;
  run.tries++;
  run.streak = result.streak;
  run.missed = run.missed.filter(card => card.id !== scene.card);
  run.results[run.results.length - 1] = {...run.results.at(-1), right: true, approved: true};
  scene.answered = {...result, correct: true, approved: true, price: ''};
}

// ---------- The others ----------

function rivalTurn(run, side, events) {
  const chance = random(run, side);
  const plans = run.plans.filter(plan => plan.side === side).map(plan => plan.to);
  let tries = RULES.tries, bought = false, streak = 0;
  while (tries > 0) {
    const reach = reachable(run, side);
    if (!reach.length) break;
    const planned = plans.shift(), to = reach.includes(planned) ? planned : wishes(run, side, {reach, leader: leader(run), random: chance})[0];
    const hard = goesHard(run, side, to), from = fromFor(run, side, to), before = ownerOf(run, to);
    const right = chance() < chanceOf({step: run.step, hard, helped: helpsWith(run, side, landById(to).subject)});
    const event = {type: 'try', side, from, to, hard, right, before, took: false, books: booksIn(run, to)};
    if (right) { const {took, books} = hit(run, side, to, hard ? RULES.hard : 1); Object.assign(event, {took, books}); } else { pay(run, side, from); streak = MISSED; }
    if (right && ++streak === RULES.streak) tries++;
    events.push(event);
    if (over(run)) return;
    if (--tries === 0 && !bought && wantsMore(run, side, run.purses[side])) { run.purses[side] -= RULES.more; bought = true; tries = 1; }
  }
  for (let land; (land = strengthens(run, side, {most: RULES.most, random: chance}));) {
    run.purses[side] -= RULES.strengthen;
    run.board[land][1]++;
    events.push({type: 'book', side, to: land, books: booksIn(run, land)});
  }
}
/** What each of the others means to do next. Shown to the learner; it only changes when the way is closed. */
function plan(run) {
  run.plans = [];
  for (const {id: side} of RIVALS) {
    const reach = reachable(run, side);
    if (reach.length) for (const to of wishes(run, side, {reach, leader: leader(run), random: random(run, `plan-${side}`)}).slice(0, RULES.tries)) run.plans.push({side, to});
  }
}

// ---------- The rounds ----------

const over = run => SIDES.some(side => landsOf(run, side).length >= RULES.half);
function end(run, status) { run.status = status; run.scene = {type: 'end'}; }
const settle = run => end(run, leader(run) === ME ? 'won' : 'lost');
function beginRound(run) {
  run.round++;
  run.tries = RULES.tries;
  run.bought = false;
  run.streak = 0;
  for (const side of SIDES) run.purses[side] += incomeOf(run, side);
  plan(run);
  run.scene = {type: 'turn'};
}

/** Lands with room to grow, far apart, so every game can begin somewhere new. */
function starts(run) {
  const found = [];
  for (const land of shuffled(LANDS.filter(item => neighbours(item.id).length > 3), random(run, 'start'))) if (found.length < RULES.offers && !found.some(id => landById(id).region === land.region)) found.push(land.id);
  return found;
}
const ways = new Map();
/** How many steps there are between two lands. */
export function distance(from, to) {
  if (!ways.has(from)) {
    const steps = new Map([[from, 0]]);
    for (const at of steps.keys()) for (const next of neighbours(at)) if (!steps.has(next)) steps.set(next, steps.get(at) + 1);
    ways.set(from, steps);
  }
  return ways.get(from).get(to);
}
/** The first land gets two books, and the closest others in the same region one each. */
function settleIn(run, side, home, lands) {
  run.board[home] = [side, 2];
  const near = shuffled(neighbours(home).filter(id => !ownerOf(run, id)), random(run, `rundt-${side}`)).sort((a, b) => (landById(b).region === landById(home).region) - (landById(a).region === landById(home).region));
  for (const id of near.slice(0, lands - 1)) run.board[id] = [side, 1];
}

export function newRun({step = 1, seed, id = seed, now}) {
  const run = {
    id, seed, step, status: 'active', startedAt: now, updatedAt: now, rolls: 0, count: 0, round: 0, tries: 0, bought: false, streak: 0,
    board: Object.fromEntries(LANDS.map(land => [land.id, ['', 1]])), purses: Object.fromEntries(SIDES.map(side => [side, RULES.purse])), crates: [], plans: [],
    asked: [], missed: [], won: [], results: [], scene: null
  };
  run.scene = {type: 'start', offers: starts(run)};
  run.resume = resumeLine(run);
  return run;
}

const ACTIONS = {
  start(run, {land}) {
    if (run.scene.type !== 'start' || !run.scene.offers.includes(land)) return false;
    settleIn(run, ME, land, 2);
    const homes = [land];
    for (const {id: side} of RIVALS) {
      const free = LANDS.map(item => item.id).filter(id => !ownerOf(run, id) && neighbours(id).length > 2 && neighbours(id).filter(next => !ownerOf(run, next)).length > 1);
      const far = id => Math.min(...homes.map(home => distance(home, id)));
      const best = Math.max(...free.map(far)), home = shuffled(free.filter(id => far(id) >= Math.min(3, best)), random(run, `hjem-${side}`))[0];
      homes.push(home);
      settleIn(run, side, home, 2 + extra(run, 'lands'));
      run.purses[side] += extra(run, 'purse');
    }
    run.crates = shuffled(LANDS.map(item => item.id).filter(id => !ownerOf(run, id)), random(run, 'kasser')).slice(0, RULES.crates);
    beginRound(run);
  },
  go(run, {to, hard = false}, deck) {
    if (run.scene.type !== 'turn' || run.tries < 1 || !reachable(run).includes(to)) return false;
    return ask(run, deck, to, hard === true);
  },
  strengthen(run, {land}) {
    if (run.scene.type !== 'turn' || !run.board[land] || ownerOf(run, land) !== ME || booksIn(run, land) >= RULES.most || run.purses[ME] < RULES.strengthen) return false;
    run.purses[ME] -= RULES.strengthen;
    run.board[land][1]++;
  },
  // One more try each round, for those who have saved.
  more(run) {
    if (run.scene.type !== 'turn' || run.bought || run.purses[ME] < RULES.more) return false;
    run.purses[ME] -= RULES.more;
    run.bought = true;
    run.tries++;
  },
  hint(run, _, deck) {
    const scene = run.scene;
    if (scene.type !== 'question' || scene.answered || scene.hints >= deck.hints(scene.card).length) return false;
    const price = hintPrice(run, deck.card(scene.card)?.domainId);
    if (run.purses[ME] < price) return false;
    run.purses[ME] -= price;
    scene.paid += price;
    scene.hints++;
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
  next(run) {
    const scene = run.scene;
    if (scene.type === 'question' && scene.answered) { if (over(run)) settle(run); else run.scene = {type: 'turn'}; return; }
    if (scene.type === 'rivals') { if (over(run) || run.round >= RULES.rounds) settle(run); else beginRound(run); return; }
    return false;
  },
  done(run) {
    if (run.scene.type !== 'turn') return false;
    const events = [];
    for (const {id: side} of RIVALS) if (!over(run)) rivalTurn(run, side, events);
    run.plans = [];
    run.scene = {type: 'rivals', events};
  },
  stop(run) { end(run, 'left'); }
};

/** One step in the game. Gives back the same game when the action is not possible now, so a double tap does nothing. */
export function act(run, action, deck) {
  if (run.status !== 'active' || !Object.hasOwn(ACTIONS, action.type)) return run;
  const next = clone(run);
  if (ACTIONS[action.type](next, action, deck) === false) return run;
  if (action.now) next.updatedAt = action.now;
  next.resume = resumeLine(next);
  return next;
}
export const resumeLine = run => run.scene?.type === 'start' ? 'Velg hvor du vil begynne' : `Runde ${run.round} av ${RULES.rounds} · du har ${landsOf(run, ME).length} land og ${pointsOf(run, ME)} poeng`;

/**
 * What the app around the game is told: whether a question is open, and which. `card` is null when nothing is asked, and
 * `answered` is false until the answer is given, so the rest of the app can keep the answer hidden.
 */
export function stateOf(run, deck) {
  const asked = run?.scene?.type === 'question' ? deck?.card(run.scene.card) : null;
  return {playing: Boolean(run), card: asked ? {id: asked.id, prompt: asked.prompt, mode: asked.mode} : null, answered: Boolean(asked && run.scene.answered),
    ...(run ? {step: run.step, round: run.round, tries: run.tries, scene: run.scene.type, books: run.purses[ME], points: pointsOf(run, ME), lands: landsOf(run, ME)} : {})};
}

// ---------- Reading and mending a saved game ----------

const whole = value => Number.isInteger(value) && value >= 0;
const isLand = id => typeof id === 'string' && Boolean(landById(id));
const strings = value => Array.isArray(value) && value.every(item => typeof item === 'string');
const isSide = side => side === '' || SIDES.includes(side);
const TIE_NAMES = ['back', 'place', 'capital', 'near', 'subject'];
const SCENES = {
  start: scene => Array.isArray(scene.offers) && scene.offers.length > 0 && scene.offers.every(isLand),
  turn: () => true, end: () => true,
  question: scene => typeof scene.card === 'string' && isLand(scene.to) && isLand(scene.from) && whole(scene.hints) && TIE_NAMES.includes(scene.tie)
    && (scene.answered === null || typeof scene.answered?.correct === 'boolean' && typeof scene.answered.answer === 'string' && whole(scene.answered.books)),
  rivals: scene => Array.isArray(scene.events) && scene.events.every(event => RIVALS.some(rival => rival.id === event?.side) && isLand(event.to) && whole(event.books) && (event.type === 'book' || event.type === 'try' && isLand(event.from) && isSide(event.before)))
};

/** A saved game that can be played on, or null. Checked as a whole: half a board would be worse than a new one. */
export function readRun(saved) {
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return null;
  const run = clone(saved);
  const fine = typeof run.id === 'string' && run.id && typeof run.seed === 'string' && whole(run.step) && run.step >= 1 && run.step <= MAX_STEP && run.status === 'active'
    && [run.rolls, run.count, run.round, run.tries].every(whole) && run.round <= RULES.rounds
    && run.board && typeof run.board === 'object' && Object.keys(run.board).length === LANDS.length
    && LANDS.every(({id}) => Array.isArray(run.board[id]) && isSide(run.board[id][0]) && whole(run.board[id][1]) && run.board[id][1] >= 1 && run.board[id][1] <= RULES.most)
    && run.purses && SIDES.every(side => whole(run.purses[side]))
    && Array.isArray(run.crates) && run.crates.every(isLand) && Array.isArray(run.plans) && run.plans.every(item => isLand(item?.to) && SIDES.includes(item.side))
    && strings(run.asked) && strings(run.won) && Array.isArray(run.missed) && run.missed.every(card => typeof card?.id === 'string' && isLand(card.land) && whole(card.due))
    && Array.isArray(run.results) && run.results.every(row => typeof row?.id === 'string')
    && run.scene && Object.hasOwn(SCENES, run.scene.type) && SCENES[run.scene.type](run.scene)
    // Playing needs somewhere to be.
    && (run.scene.type === 'start' || run.round > 0 && landsOf(run, ME).length > 0);
  if (!fine) return null;
  run.bought = run.bought === true;
  run.streak = Number.isInteger(run.streak) ? run.streak : 0;
  run.resume = resumeLine(run);
  return run;
}

/** A content update can take away cards. Those are left out, and a question that is gone is replaced by another about the same land. */
export function mendRun(run, deck) {
  if ([...run.missed.map(card => card.id), run.scene.card].every(id => !id || deck.has(id))) return run;
  const next = clone(run), scene = next.scene;
  next.missed = next.missed.filter(card => deck.has(card.id));
  if (scene.type !== 'question' || deck.has(scene.card)) return next;
  if (scene.answered) return act(next, {type: 'next'}, deck);
  next.purses[ME] += whole(scene.paid) ? scene.paid : 0;
  next.scene = {type: 'turn'};
  ask(next, deck, scene.to, scene.hard === true);
  return next;
}

// ---------- The result ----------

/** How far this game counts: every step won is worth more than any game on the step below. */
export const rankOf = run => run.status === 'won' ? run.step * 1000 + pointsOf(run, ME) : (run.step - 1) * 1000 + pointsOf(run, ME);
export const winKey = run => `game:erobringen:verden:${run.step}`;

/** What is left of a game when it is over. Small enough to keep, and all the last screen needs. */
export function summarise(run, now) {
  const last = new Map(run.results.map(row => [row.id, row]));
  const first = [...new Map([...run.results].reverse().map(row => [row.id, row])).values()].reverse();
  return {
    id: run.id, step: run.step, status: run.status, at: now, startedAt: run.startedAt, round: run.round,
    table: standing(run).map(({side, points, lands, regions}) => ({side, points, lands, regions})), owners: Object.fromEntries(LANDS.map(land => [land.id, ownerOf(run, land.id)])),
    half: over(run), cards: last.size, right: first.filter(row => row.right).length,
    regained: run.won, practise: [...last.values()].filter(row => !row.right || row.helped || row.approved).map(row => row.id), asked: [...last.keys()]
  };
}
