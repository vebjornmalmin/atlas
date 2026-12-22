// What the game says: about a move, a group, a hint and the end. Norwegian, short, and only what the board shows.
import {BLACK, PASS, WHITE, groupAt, groupsOf, move, nameOf, neighbours} from './rules.js';

export const COLOR = {[BLACK]: 'Svart', [WHITE]: 'Hvit'}, STONE = {[BLACK]: 'svart', [WHITE]: 'hvit'};
export const many = (n, one, more) => `${n} ${n === 1 ? one : more}`;
export const liberties = n => many(n, 'frihet', 'friheter');
export const points = n => `${String(n).replace('.', ',')} poeng`;
export const REASONS = {
  occupied: 'Der står det en stein.',
  suicide: 'Der får steinen ingen friheter, så trekket er ikke lov.',
  ko: 'Ko: Trekket gir en stilling som har vært på brettet før. Spill et annet sted først.'
};

/** What is under the finger, for a screen reader. */
export function pointLabel(stones, size, p, {last = null, chosen = null, dead = null, owner = null} = {}) {
  const color = stones[p], parts = [nameOf(p, size)];
  if (color) { const group = groupAt(stones, size, p); parts.push(STONE[color], group.stones.length > 1 ? `gruppe på ${group.stones.length}, ${liberties(group.liberties.length)}` : liberties(group.liberties.length)); }
  else parts.push(owner?.[p] ? `ledig, ${STONE[owner[p]]} sitt område` : 'ledig');
  if (dead?.has(p)) parts.push('død');
  if (last === p) parts.push('siste trekk');
  if (chosen === p) parts.push('valgt');
  return parts.join(', ');
}
export function groupText(stones, size, p) {
  const group = groupAt(stones, size, p), n = group.liberties.length;
  return `${group.stones.length > 1 ? `Gruppe på ${group.stones.length}` : 'Én stein'} med ${liberties(n)}${n === 1 ? '. Den står i atari' : ''}.`;
}
export const inAtari = (stones, size) => groupsOf(stones, size).filter(group => group.liberties.length === 1);

/** The opponent's move in words, read out and shown. */
export function moveText(state, who) {
  if (state.last === PASS) return `${who} passer.`;
  const taken = state.taken.length;
  return `${who} spilte ${nameOf(state.last, state.size)}${taken ? ` og fanget ${many(taken, 'stein', 'steiner')}` : ''}.`;
}
/** What a move would do, shown before it is made when help is on. */
export function previewText(state, p) {
  const next = move(state, p);
  if (next.error) return REASONS[next.error];
  const group = groupAt(next.stones, state.size, p), parts = [];
  if (next.taken.length) parts.push(`Fanger ${many(next.taken.length, 'stein', 'steiner')}.`);
  parts.push(group.liberties.length === 1 ? `Da står ${group.stones.length > 1 ? 'gruppen' : 'steinen'} i atari.` : `${group.stones.length > 1 ? 'Gruppen' : 'Steinen'} får ${liberties(group.liberties.length)}.`);
  return parts.join(' ');
}
/** Why a hint may be good: only things that can be seen on the board. */
export function hintText(state, p) {
  if (p === PASS) return 'Det ser ikke ut til å være mer å vinne. Du kan passe.';
  const {size, stones, toMove} = state, next = move(state, p), name = nameOf(p, size), next4 = neighbours(size)[p];
  if (next.taken.length) return `${name} fanger ${many(next.taken.length, 'stein', 'steiner')}.`;
  const mine = next4.filter(q => stones[q] === toMove).map(q => groupAt(stones, size, q)), foes = next4.filter(q => stones[q] === 3 - toMove);
  const after = groupAt(next.stones, size, p);
  if (mine.some(group => group.liberties.length === 1) && after.liberties.length > 1) return `${name} redder en gruppe som står i atari.`;
  const hit = foes.map(q => groupAt(next.stones, size, q)).filter(group => group.liberties.length === 1);
  if (hit.length) return `${name} setter ${hit[0].stones.length > 1 ? `en gruppe på ${hit[0].stones.length}` : 'en stein'} i atari.`;
  if (new Set(mine.map(group => group.stones[0])).size > 1) return `${name} kobler sammen to grupper.`;
  if (foes.length && mine.length) return `${name} stenger for motspilleren og holder steinene dine samlet.`;
  if (foes.length) return `${name} går tett på motspilleren.`;
  if (mine.length) return `${name} strekker gruppen din ut.`;
  const x = p % size, y = Math.floor(p / size), edge = Math.min(x, y, size - 1 - x, size - 1 - y);
  return edge >= 2 && !near(stones, size, x, y) ? `${name} tar god plass der det er ledig.` : `${name} støtter steinene dine og utvider området.`;
}
const near = (stones, size, x, y) => { for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (stones[(y + dy) * size + x + dx]) return true; return false; };

export function resultText(result) {
  const won = result.status === 'won';
  if (result.how === 'opponent') return 'Motspilleren ga opp.';
  if (result.how === 'resigned') return 'Du ga opp partiet.';
  return `${won ? 'Du' : 'Motspilleren'} vant med ${points(result.margin)}.`;
}
/** The two sides of the count, in the order black and white. */
export const countLines = result => [BLACK, WHITE].map(color => ({color, stones: result.stones[color], area: result.area[color], komi: color === WHITE ? result.komi : 0, total: color === BLACK ? result.black : result.white}));
