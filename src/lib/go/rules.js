// The rules of Go, written to be easy to check: every move gives a new position, and nothing is kept up to date on the
// side. The opponent has a faster board of its own (fast.js); the tests play thousands of games on both and compare.
//
// The rules are the Chinese ones: area scoring, no suicide, and no move may bring back a whole-board position that has
// been there before (positional superko). A point is a number from 0, row by row from the top left. A pass is −1.
export const SIZES = [9, 13];
export const PASS = -1, EMPTY = 0, BLACK = 1, WHITE = 2;
export const KOMI = 7.5, HANDICAP_KOMI = 0.5;
export const other = color => 3 - color;

const around = new Map();
/** The points next to each point, worked out once per board size. */
export function neighbours(size) {
  if (!around.has(size)) around.set(size, Array.from({length: size * size}, (_, p) => {
    const x = p % size, y = Math.floor(p / size), list = [];
    if (y > 0) list.push(p - size); if (x > 0) list.push(p - 1); if (x < size - 1) list.push(p + 1); if (y < size - 1) list.push(p + size);
    return list;
  }));
  return around.get(size);
}

/** The group a stone belongs to, with its liberties. */
export function groupAt(stones, size, point) {
  const color = stones[point], next = neighbours(size);
  if (!color) return null;
  const members = new Set([point]), liberties = new Set(), queue = [point];
  while (queue.length) for (const q of next[queue.pop()]) {
    if (!stones[q]) liberties.add(q);
    else if (stones[q] === color && !members.has(q)) { members.add(q); queue.push(q); }
  }
  return {color, stones: [...members].sort((a, b) => a - b), liberties: [...liberties].sort((a, b) => a - b)};
}
export function groupsOf(stones, size) {
  const seen = new Set(), groups = [];
  for (let p = 0; p < stones.length; p++) if (stones[p] && !seen.has(p)) { const group = groupAt(stones, size, p); group.stones.forEach(q => seen.add(q)); groups.push(group); }
  return groups;
}

/** Puts a stone down and takes what it captures. Says nothing about ko, which needs the history. */
export function place(stones, size, point, color) {
  if (!Number.isInteger(point) || point < 0 || point >= size * size || stones[point]) return {error: 'occupied'};
  const next = Uint8Array.from(stones), captured = [];
  next[point] = color;
  for (const q of neighbours(size)[point]) if (next[q] === other(color)) {
    const group = groupAt(next, size, q);
    if (!group.liberties.length) for (const s of group.stones) { next[s] = EMPTY; captured.push(s); }
  }
  if (!groupAt(next, size, point).liberties.length) return {error: 'suicide'};
  return {stones: next, captured: captured.sort((a, b) => a - b)};
}

const STAR = {9: [2, 4, 6], 13: [3, 6, 9]};
/** The points with a dot on the board. */
export function starPoints(size) {
  const [a, m, b] = STAR[size], at = (x, y) => y * size + x;
  return [at(b, a), at(a, b), at(b, b), at(a, a), at(m, m), at(a, m), at(b, m), at(m, a), at(m, b)];
}
export const maxHandicap = size => size === 9 ? 5 : 9;
/** Handicap stones on the star points, in the usual order. */
export function handicapPoints(size, count) {
  if (count < 2) return [];
  const [ne, sw, se, nw, middle, w, e, n, s] = starPoints(size);
  return {2: [ne, sw], 3: [ne, sw, se], 4: [ne, sw, se, nw], 5: [ne, sw, se, nw, middle], 6: [ne, sw, se, nw, w, e], 7: [ne, sw, se, nw, w, e, middle], 8: [ne, sw, se, nw, w, e, n, s], 9: [ne, sw, se, nw, w, e, n, s, middle]}[count] || [];
}
export const komiFor = handicap => handicap >= 2 ? HANDICAP_KOMI : KOMI;

const key = stones => stones.join('');
/** A position to start from: an empty board, a board with handicap stones or one from the lessons. */
export function startState({size, handicap = 0, stones = null, toMove = 0}) {
  const board = stones ? Uint8Array.from(stones) : new Uint8Array(size * size);
  if (!stones) for (const p of handicapPoints(size, handicap)) board[p] = BLACK;
  return {size, stones: board, toMove: toMove || (!stones && handicap >= 2 ? WHITE : BLACK), captured: {[BLACK]: 0, [WHITE]: 0}, passes: 0, last: null, taken: [], number: 0, seen: new Set([key(board)])};
}
/** One move. Gives the new state, or {error} with the reason it is not allowed: occupied, suicide or ko. */
export function move(state, point) {
  const color = state.toMove;
  if (point === PASS) return {...state, toMove: other(color), passes: state.passes + 1, last: PASS, taken: [], number: state.number + 1};
  const result = place(state.stones, state.size, point, color);
  if (result.error) return result;
  const position = key(result.stones);
  if (state.seen.has(position)) return {error: 'ko'};
  return {...state, stones: result.stones, toMove: other(color), captured: {...state.captured, [color]: state.captured[color] + result.captured.length}, passes: 0, last: point, taken: result.captured, number: state.number + 1, seen: new Set(state.seen).add(position)};
}
export const isLegal = (state, point) => !move(state, point).error;
/** All states of a game from the first to the last. Null when a move in it is not allowed, as in a damaged save. */
export function replay({size, handicap = 0, stones = null, toMove = 0, moves}) {
  const states = [startState({size, handicap, stones, toMove})];
  for (const point of moves) {
    const next = move(states.at(-1), point);
    if (next.error) return null;
    states.push(next);
  }
  return states;
}

/**
 * Area scoring: a point for every stone on the board and every empty point that only one colour surrounds. Dead stones
 * are taken off first. Empty points between both colours belong to no one, as in a seki.
 */
export function score(stones, size, {dead = [], komi = KOMI} = {}) {
  const board = Uint8Array.from(stones), owner = new Uint8Array(size * size), next = neighbours(size);
  for (const p of dead) board[p] = EMPTY;
  const seen = new Set(), count = {[BLACK]: 0, [WHITE]: 0}, onBoard = {[BLACK]: 0, [WHITE]: 0};
  for (let p = 0; p < board.length; p++) {
    if (board[p]) { owner[p] = board[p]; count[board[p]]++; onBoard[board[p]]++; continue; }
    if (seen.has(p)) continue;
    const region = [p], touches = new Set(); seen.add(p);
    for (let i = 0; i < region.length; i++) for (const q of next[region[i]]) {
      if (board[q]) touches.add(board[q]); else if (!seen.has(q)) { seen.add(q); region.push(q); }
    }
    if (touches.size === 1) { const [color] = touches; for (const q of region) owner[q] = color; count[color] += region.length; }
  }
  const black = count[BLACK], white = count[WHITE] + komi;
  return {black, white, komi, stones: onBoard, area: {[BLACK]: black - onBoard[BLACK], [WHITE]: count[WHITE] - onBoard[WHITE]}, neutral: size * size - count[BLACK] - count[WHITE], owner, margin: black - white, winner: black > white ? BLACK : WHITE};
}

// ---------- Coordinates: letters without I from the left, numbers from the bottom ----------
const LETTERS = 'ABCDEFGHJKLMN';
export const columnName = x => LETTERS[x];
export const nameOf = (point, size) => point === PASS ? 'pass' : `${LETTERS[point % size]}${size - Math.floor(point / size)}`;
/** The point someone has typed, such as «d4» or «D 4». Null when it is not on the board. */
export function pointOf(text, size) {
  const match = String(text ?? '').trim().toUpperCase().match(/^([A-Z])\s*(\d{1,2})$/);
  if (!match) return null;
  const x = LETTERS.indexOf(match[1]), row = Number(match[2]);
  return x < 0 || x >= size || row < 1 || row > size ? null : (size - row) * size + x;
}
