// A game against the opponent: what is saved, what can happen in it and how it ends. Everything here is worked out from
// the list of moves, so a saved game that can be replayed is a whole game, and a damaged one is never opened.
import {BLACK, PASS, SIZES, WHITE, groupAt, komiFor, maxHandicap, move, other, replay, score} from './rules.js';
import {LEVELS, levelById} from './player.js';

export const RUN_VERSION = 1;
const kept = new WeakMap();
/** Every state of the game from the start. Kept per list of moves, which is never changed, only replaced. */
export function statesOf(run) {
  if (!kept.has(run.moves)) kept.set(run.moves, replay(run));
  return kept.get(run.moves);
}
export const stateOf = run => statesOf(run).at(-1);
const extend = (run, next) => { const moves = [...run.moves, next.last]; kept.set(moves, [...statesOf(run), next]); return moves; };

const title = run => `${run.size}×${run.size}`;
/** One line about the game for the start page. */
function resume(run) {
  if (run.phase === 'count') return `${title(run)} · partiet skal telles`;
  return `${title(run)} · trekk ${run.moves.length + 1} · ${stateOf(run).toMove === run.you ? 'din tur' : 'motspilleren tenker'}`;
}
const withLine = run => ({...run, resume: resume(run)});

/** `you` is the colour of the learner. Handicap stones are always Black's, so they help whoever has Black. */
export function newGame({size = 9, handicap = 0, level = 1, you = BLACK, seed, now}) {
  const board = SIZES.includes(size) ? size : 9, stones = handicap >= 2 ? Math.min(maxHandicap(board), handicap) : 0;
  return withLine({id: `go:${seed}`, version: RUN_VERSION, size: board, handicap: stones, komi: komiFor(stones), you, level: levelById(level).id, lowest: levelById(level).id, seed: String(seed), moves: [], phase: 'play', resumed: 0, count: null, hints: 0, undos: 0, startedAt: now, updatedAt: now});
}
/** Passes in a row at the end, since the players last agreed to go on. */
const passes = run => { let n = 0; for (let i = run.moves.length - 1; i >= run.resumed && run.moves[i] === PASS; i--) n++; return n; };
export const yourTurn = run => run.phase === 'play' && stateOf(run).toMove === run.you;
/** The question for the worker. The number for the chance follows the move, so the same place gives the same answer. */
export const question = (run, type) => ({type, game: {size: run.size, handicap: run.handicap, komi: run.komi, moves: run.moves}, level: run.level, seed: seedOf(run)});
function seedOf(run) { let h = 2166136261; const text = `${run.seed}:${run.moves.length}`; for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619); return h >>> 0; }

/**
 * One thing happens. Gives the new game, or the same one when it is not possible now.
 *   play {point}      the learner's stone, or −1 to pass          reply {point, moves}   the opponent's
 *   undo              back to the learner's last choice           weaker                 one level easier
 *   hint              a hint was shown                            proposal {dead, unsure}  what the worker says is dead
 *   toggle {point}    a group is dead or alive after all          goOn                   the game is not over
 */
export function act(run, action, now = run.updatedAt) {
  const done = next => withLine({...next, updatedAt: now}), state = stateOf(run);
  if (action.type === 'play' || action.type === 'reply') {
    if (run.phase !== 'play' || (state.toMove === run.you) !== (action.type === 'play')) return run;
    if (action.type === 'reply' && action.moves !== run.moves.length) return run;
    const next = move(state, action.point);
    if (next.error) return run;
    const moved = {...run, moves: extend(run, next)};
    return done(passes(moved) >= 2 ? {...moved, phase: 'count', count: null} : moved);
  }
  if (action.type === 'undo') {
    const at = lastChoice(run);
    if (at < 0) return run;
    return done({...run, moves: run.moves.slice(0, at), phase: 'play', count: null, resumed: Math.min(run.resumed, at), undos: run.undos + 1});
  }
  if (action.type === 'weaker') { const level = Math.max(1, run.level - 1); return level === run.level ? run : done({...run, level, lowest: Math.min(run.lowest, level)}); }
  if (action.type === 'hint') return done({...run, hints: run.hints + 1});
  if (run.phase !== 'count') return run;
  if (action.type === 'proposal') return run.count ? run : done({...run, count: {dead: stonesOnly(state, action.dead), proposal: stonesOnly(state, action.dead), unsure: stonesOnly(state, action.unsure)}});
  if (action.type === 'goOn') return done({...run, phase: 'play', count: null, resumed: run.moves.length});
  if (action.type === 'toggle' && run.count) {
    const group = groupAt(state.stones, run.size, action.point);
    if (!group) return run;
    const dead = new Set(run.count.dead), was = dead.has(action.point);
    for (const p of group.stones) if (was) dead.delete(p); else dead.add(p);
    return done({...run, count: {...run.count, dead: [...dead].sort((a, b) => a - b)}});
  }
  return run;
}
const stonesOnly = (state, list) => (Array.isArray(list) ? list : []).filter(p => state.stones[p]);
/** Where the learner chose last: the number of moves before it. −1 when there is nothing to take back. */
export function lastChoice(run) {
  const first = run.handicap >= 2 ? WHITE : BLACK;
  for (let i = run.moves.length - 1; i >= 0; i--) if ((i % 2 === 0 ? first : other(first)) === run.you) return i;
  return -1;
}

/** The score with the stones marked now, and whether the opponent would agree to it. */
export function countOf(run) {
  const {stones} = stateOf(run), {dead = [], proposal = []} = run.count || {}, result = score(stones, run.size, {dead, komi: run.komi}), side = run.you === BLACK ? 1 : -1;
  const offered = score(stones, run.size, {dead: proposal, komi: run.komi});
  return {...result, yours: result.margin * side, agreed: result.margin * side <= offered.margin * side + 1e-9};
}

/** The end of a game. `how` is count, resigned (the learner) or opponent (it gave up). */
export function summarise(run, how, now) {
  const base = {id: run.id, at: now, how, size: run.size, handicap: run.handicap, komi: run.komi, you: run.you, level: run.level, lowest: run.lowest, moves: run.moves, hints: run.hints, undos: run.undos};
  if (how !== 'count') return {...base, status: how === 'opponent' ? 'won' : 'lost', dead: [], agreed: true, margin: null};
  const result = countOf(run);
  return {...base, status: result.yours > 0 ? 'won' : 'lost', dead: run.count.dead, agreed: result.agreed, margin: Math.abs(result.margin), black: result.black, white: result.white};
}
/** Why a win gives no chest, or '' when it does: hints, handicap for the learner, or a count the opponent disagrees with. */
export function noChest(result) {
  if (result.status !== 'won') return 'lost';
  if (!result.agreed) return 'count';
  if (result.hints) return 'hint';
  if (result.handicap >= 2 && result.you === BLACK) return 'handicap';
  return '';
}
/** One chest per board and level, for the easiest level that was used in the game. So there are fourteen in all. */
export const winKey = result => `game:go:${result.size}:${result.lowest}`;
export const winLabel = result => `Go på ${title(result)}, nivå ${result.lowest}`;
export const bestKey = result => `parti:${result.size}`;
/** Higher levels rank first, and a win before a loss. */
export const rankOf = result => result.status === 'won' && result.agreed ? 100 + result.lowest : result.lowest;

const count = (value, most = 1e6) => Number.isInteger(value) && value >= 0 && value <= most;
/** A saved game, checked. Null when any part of it cannot be right. */
export function readRun(saved) {
  if (!saved || saved.version !== RUN_VERSION || typeof saved.id !== 'string' || !saved.id || !SIZES.includes(saved.size) || ![BLACK, WHITE].includes(saved.you)) return null;
  if (!count(saved.handicap, maxHandicap(saved.size)) || saved.handicap === 1 || saved.komi !== komiFor(saved.handicap) || !['play', 'count'].includes(saved.phase)) return null;
  if (!LEVELS.some(level => level.id === saved.level) || !LEVELS.some(level => level.id === saved.lowest) || !Array.isArray(saved.moves) || !Number.isFinite(new Date(saved.updatedAt).getTime())) return null;
  const run = {...saved, moves: saved.moves, seed: String(saved.seed ?? saved.id), lowest: Math.min(saved.lowest, saved.level), hints: count(saved.hints) ? saved.hints : 1, undos: count(saved.undos) ? saved.undos : 0, resumed: count(saved.resumed, saved.moves.length) ? saved.resumed : 0, count: null};
  const states = statesOf(run);
  if (!states) return null;
  if (run.phase === 'count') {
    if (passes(run) < 2) return null;
    // Without a proposal that makes sense, the worker is asked again.
    const {dead, proposal, unsure} = saved.count || {}, good = list => Array.isArray(list) && list.every(p => count(p, run.size ** 2 - 1) && states.at(-1).stones[p]);
    if (good(dead) && good(proposal) && good(unsure)) run.count = {dead, proposal, unsure};
  }
  return withLine(run);
}
/** A finished game from the record, or null when it can no longer be shown. */
export function readResult(saved) {
  if (!saved || !SIZES.includes(saved.size) || ![BLACK, WHITE].includes(saved.you) || !Array.isArray(saved.moves) || !['won', 'lost'].includes(saved.status) || !statesOf({...saved, handicap: saved.handicap || 0})) return null;
  return {...saved, handicap: saved.handicap || 0, komi: komiFor(saved.handicap || 0), level: levelById(saved.level).id, dead: (Array.isArray(saved.dead) ? saved.dead : []).filter(p => count(p, saved.size ** 2 - 1)), margin: Number.isFinite(saved.margin) ? saved.margin : null};
}

/** The level to suggest next: one up from the highest won on this board, and one down after three losses in a row. */
export function suggestLevel(record, size) {
  const won = record.best[`parti:${size}`]?.cleared || 0, games = record.finished.map(readResult).filter(item => item?.size === size), last = games.slice(-3);
  const next = Math.min(LEVELS.length, won + 1);
  if (last.length === 3 && last.every(item => item.status === 'lost' && item.level === last[2].level)) return Math.max(1, last[2].level - 1);
  return next;
}
