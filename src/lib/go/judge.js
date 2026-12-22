// Judging a position: which stones are dead when both have passed, who owns what, and where a game turned.
import {BLACK, WHITE, groupsOf} from './rules.js';
import {prepare, run} from './player.js';

/** Who owns each point, from −1 (White) to 1 (Black), as the average of Black and White playing first. */
function* ownership(state, {komi, seed, games}) {
  const own = new Float32Array(state.stones.length);
  for (const toMove of [BLACK, WHITE]) {
    const search = prepare({...state, toMove, last: null}, {komi, seed: seed + toMove});
    yield* run(search, games);
    const part = search.summary().own;
    for (let p = 0; p < own.length; p++) own[p] += part[p] / 2;
  }
  return own;
}
/**
 * The proposal when both have passed: `dead` stones to take off, and `unsure` stones where it depends on who plays
 * first. Those groups are left on the board, and the app says that they should be played out.
 */
export function* settle(state, {komi, seed = 1, games = state.size === 9 ? 1200 : 900}) {
  const own = yield* ownership(state, {komi, seed, games}), dead = [], unsure = [];
  for (const group of groupsOf(state.stones, state.size)) {
    const side = group.color === BLACK ? 1 : -1, held = group.stones.reduce((sum, p) => sum + own[p] * side, 0) / group.stones.length;
    if (held < -0.5) dead.push(...group.stones); else if (held < 0.5) unsure.push(...group.stones);
  }
  return {dead: dead.sort((a, b) => a - b), unsure: unsure.sort((a, b) => a - b), own};
}

/** What the search thinks of one state: Black's lead in points, Black's share of won games and the best move. */
function* look(state, {komi, seed, games}) {
  const search = prepare(state, {komi, seed});
  yield* run(search, games);
  const {lead, black} = search.summary(), best = search.list()[0];
  return {lead, black, best: best ? search.root.index(best.move) : -1};
}
export const TURNS = 3, TURN_POINTS = 3, TURN_SHARE = 0.05;
/**
 * Goes through a finished game: the expected lead after every move, and the moves that cost most. A move is a turning
 * point when it lost at least three points and one in twenty of the chances to win. The largest ones are looked at once
 * more, much longer, and only those that still hold are told.
 */
export function* review(states, {komi, seed = 1, games = states[0].size === 9 ? 500 : 300, deep = 4000, onseen = () => {}}) {
  const seen = [];
  for (let n = 0; n < states.length; n++) { seen.push(yield* look(states[n], {komi, seed: seed + n, games})); onseen(n + 1, states.length); }
  const cost = (before, after, black) => ({points: (before.lead - after.lead) * (black ? 1 : -1), share: (before.black - after.black) * (black ? 1 : -1)});
  const counts = loss => loss.points >= TURN_POINTS && loss.share >= TURN_SHARE;
  const moves = states.slice(1).map((state, i) => ({at: i + 1, black: states[i].toMove === BLACK, ...cost(seen[i], seen[i + 1], states[i].toMove === BLACK)}));
  const turns = [];
  for (const item of moves.filter(counts).sort((a, b) => b.share - a.share).slice(0, TURNS * 3)) {
    const before = yield* look(states[item.at - 1], {komi, seed: seed + 7, games: deep}), after = yield* look(states[item.at], {komi, seed: seed + 11, games: deep});
    const loss = cost(before, after, item.black);
    if (counts(loss) && before.best !== states[item.at].last) turns.push({at: item.at, points: Math.round(loss.points), better: before.best});
    if (turns.length === TURNS) break;
  }
  // Whoever is to move looks a little better than they are, so the curve is evened out over the neighbours.
  const lead = seen.map((item, n) => { const a = seen[n - 1] || item, b = seen[n + 1] || item; return Math.round((a.lead + 2 * item.lead + b.lead) * 2.5) / 10; });
  return {lead, turns: turns.sort((a, b) => a.at - b.at)};
}
