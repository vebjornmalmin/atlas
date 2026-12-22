// The opponent: how much it thinks at each level, which move it settles on, when it passes and when it gives up.
// Everything is written as generators that stop now and then, so the worker can hear that it is no longer needed.
import {boardFrom} from './fast.js';
import {Search} from './search.js';
import {BLACK, PASS, move} from './rules.js';

/**
 * games    how many games it plays out in its head before a move, on 9×9 and 13×13
 * slip     how often it plays by the first impression alone and overlooks captures
 * spread   how evenly it chooses among the moves it liked; 0 is always the best one
 * resigns  whether it gives up a lost game. The easy ones play on, so a beginner gets to finish and count
 */
export const LEVELS = [
  {id: 1, name: 'Første steg', line: 'Overser mye. For de aller første partiene.', games: {9: 20, 13: 20}, slip: 0.7, spread: 1, resigns: false},
  {id: 2, name: 'Lett', line: 'Ser noen fangster, men tenker kort.', games: {9: 70, 13: 70}, slip: 0.3, spread: 0.45, resigns: false},
  {id: 3, name: 'Rolig', line: 'Ser de fleste fangster og gjør noen feil.', games: {9: 150, 13: 150}, slip: 0.14, spread: 0.25, resigns: false},
  {id: 4, name: 'Middels', line: 'Overser sjelden en fangst.', games: {9: 300, 13: 300}, slip: 0, spread: 0, resigns: true},
  {id: 5, name: 'Krevende', line: 'Leser stiger og enkle kamper.', games: {9: 1200, 13: 800}, slip: 0, spread: 0, resigns: true},
  {id: 6, name: 'Sterk', line: 'Leser lengre og straffer løse grupper.', games: {9: 6000, 13: 4000}, slip: 0, spread: 0, resigns: true},
  {id: 7, name: 'Sterkest', line: 'Tenker så lenge telefonen bør, noen sekunder.', games: {9: 40000, 13: 40000}, slip: 0, spread: 0, resigns: true}
];
export const levelById = id => LEVELS.find(level => level.id === id) || LEVELS[0];
export const MOST_TIME = 5000;
const CHUNK = 200;

const searches = new Map();
const searchFor = size => { if (!searches.has(size)) searches.set(size, new Search(size)); return searches.get(size); };

/** Points where the rules say no although the board has no simple ko there: a longer repetition. */
const bannedIn = state => { const out = []; for (let p = 0; p < state.stones.length; p++) if (!state.stones[p] && move(state, p).error === 'ko') out.push(p); return out; };

/** A search from a state of the rules, ready to run. */
export function prepare(state, {komi, seed}) {
  const search = searchFor(state.size), board = boardFrom(state.size, state.stones, state.toMove);
  board.last = state.last === null ? 0 : board.point(state.last);
  search.begin(board, {komi, seed, banned: bannedIn(state).map(p => board.point(p))});
  return search;
}
/** Runs a search in small steps. Stops early when the time is up or when the choice can no longer change. */
export function* run(search, games, {now = () => 0, most = Infinity} = {}) {
  const from = now();
  for (let done = 0; done < games;) {
    const step = Math.min(CHUNK, games - done);
    search.run(step); done += step;
    if (now() - from > most) return;
    if (done > games / 3) { const [a, b] = search.list(); if (!b || a.visits - b.visits > games - done) return; }
    yield done / games;
  }
}
const sign = (state, value) => state.toMove === BLACK ? value : -value;

/** What the one to move can expect after this move, in points. */
function* leadAfter(state, point, {komi, seed, games}) {
  const search = prepare(move(state, point), {komi, seed: seed + 17});
  yield* run(search, games);
  return sign(state, search.summary().lead);
}
/** Points nobody clearly owns. When there are few of them, the game is near its end. */
export const openPoints = (own, stones) => own.reduce((sum, value, p) => sum + (Math.abs(value) < (stones[p] ? 0.6 : 0.85) ? 1 : 0), 0);

/**
 * The opponent's move from this state: {point, rate, lead} with −1 for a pass, or {resign: true}. `rate` is the share
 * of games won and `lead` the expected points for the one to move.
 */
export function* decide(state, {level, komi, seed, now = () => 0, most = MOST_TIME}) {
  const {games, slip, spread, resigns} = typeof level === 'object' ? level : levelById(level), {size, stones} = state;
  const search = prepare(state, {komi, seed});
  yield* run(search, games[size], {now, most});
  const list = search.list().filter(item => item.move), sum = search.summary(), rate = sign(state, sum.black - 0.5) + 0.5, lead = sign(state, sum.lead);
  const index = p => search.root.index(p), answer = point => ({point, rate, lead});
  if (!list.length) return answer(PASS);
  let pick = list[0];
  if (slip && search.random() < slip) {
    const calm = list.filter(item => item.prior > 0.4);
    pick = weigh(calm.length ? calm : list, item => item.blind ** 1.5, search);
  } else if (spread) {
    const most = list[0].visits, near = list.filter(item => item.visits >= most * (1 - spread) * 0.6 && item.visits > 0);
    if (near.length) pick = weigh(near, item => item.visits, search);
  }
  const rough = games[size] < 600, chosen = index(pick.move), passed = state.last === PASS;
  let best = index(list[0].move);
  // Near the end, and when the other side has passed, every level checks properly whether a move gains anything at all.
  let own = sum.own;
  if (rough) { const second = prepare(state, {komi, seed: seed + 3}); yield* run(second, 600); own = second.summary().own; const first = second.list().find(item => item.move); if (first) best = index(first.move); }
  if (passed || openPoints(own, stones) <= size) {
    const checked = {komi, seed, games: size === 9 ? 800 : 600}, gain = yield* leadAfter(state, best, checked);
    // Half a point or more is worth a move. A slip that costs a point is not made this late; it would only look odd.
    if (gain - (yield* leadAfter(state, PASS, checked)) < 0.5) return answer(PASS);
    if (chosen !== best && gain - (yield* leadAfter(state, chosen, checked)) >= 0.5) return answer(best);
  }
  if (resigns && state.number > size * size * 0.35 && rate < 0.08 && lead < (size === 9 ? -12 : -20)) return {...answer(chosen), resign: true};
  return answer(chosen);
}
function weigh(list, weight, search) {
  const total = list.reduce((sum, item) => sum + weight(item), 0);
  let at = search.random() * total;
  for (const item of list) { at -= weight(item); if (at < 0) return item; }
  return list[0];
}

/** Runs a generator to its end in one go: for tests and measurements. */
export function finish(steps) { let step = steps.next(); while (!step.done) step = steps.next(); return step.value; }
