// Reads a small problem to the end: can a target group be captured, whatever the other side does? The problems in the
// app are checked with this in the tests, and it answers the learner's moves while a problem is played.
//
// It tries every move inside the area of the problem. The defender may also pass. A capture counts only when it is
// forced within `deep` moves. The defender is safe when the attacker has nothing left to try, when the targets have more
// than `free` liberties with the attacker to move, or when the moves run out.
//
// Ko can make a problem depend on the rest of the board. `master` is the side that may always take a ko back at once,
// as if it had the better threats. A problem has one answer when the right move works even with the other side as
// master, and every other move fails even with the learner as master.
import {FastBoard, boardFrom} from './fast.js';

const EMPTY = 0, FRAME = 3;

export class Solver {
  /** `area` is a list of points where moves may be tried. `targets` are stones of the groups in question: the attacker
   *  has done it when one of them is captured. */
  constructor({size, stones, area, targets, attacker, free = 9, deep = 21, master = 0, open = false, budget = 4e6}) {
    this.size = size; this.start = boardFrom(size, stones, attacker);
    this.area = area.map(p => this.start.point(p)); this.targets = targets.map(p => this.start.point(p));
    this.attacker = attacker; this.free = free; this.deep = deep; this.master = master; this.open = open; this.budget = budget;
    this.boards = Array.from({length: deep + 3}, () => new FastBoard(size)); this.known = new Map(); this.nodes = 0;
  }
  key(board) {
    let key = `${board.toMove}:${board.ko}`, part = 0;
    for (let i = 0; i < this.area.length; i++) { part = part * 3 + board.cells[this.area[i]]; if (i % 30 === 29) { key += `:${part}`; part = 0; } }
    return `${key}:${part}`;
  }
  gone(board) { for (const p of this.targets) if (board.cells[p] !== 3 - this.attacker) return true; return false; }
  allowed(board, p) {
    if (board.cells[p] !== EMPTY) return false;
    const ko = board.ko;
    if (ko === p && this.master === board.toMove) board.ko = 0;
    const ok = board.legal(p, board.toMove);
    board.ko = ko;
    return ok;
  }
  /** Moves worth trying, the most urgent first: captures and the liberties of the target. */
  moves(board) {
    const out = [], color = board.toMove, {cells, sides, head} = board, near = new Set();
    for (const t of this.targets) { const n = board.liberties(head[t], 60); for (let i = 0; i < n; i++) near.add(board.queue[i]); }
    // On an open board only the fight itself is read: the liberties of the target, the points beside them for the
    // attacker, and the liberties of attacking stones that are short of them.
    const fight = this.open ? new Set(near) : null;
    if (fight) {
      if (color === this.attacker && this.free > 2) for (const p of near) for (let i = 0; i < 4; i++) fight.add(p + sides[i]);
      for (const t of this.targets) {
        let s = head[t]; const h = s;
        do { for (let i = 0; i < 4; i++) { const q = s + sides[i]; if (cells[q] === this.attacker) { const n = board.liberties(head[q], 4); if (n <= 2) for (let j = 0; j < n; j++) fight.add(board.queue[j]); } } s = board.next[s]; } while (s !== h);
      }
    }
    for (const p of this.area) {
      if (fight && !fight.has(p) || !this.allowed(board, p)) continue;
      let weight = near.has(p) ? 2 : 0;
      for (let i = 0; i < 4; i++) { const c = cells[p + sides[i]]; if (c === 3 - color && board.atari(head[p + sides[i]])) weight += 4; else if (c !== EMPTY && c !== FRAME) weight += 0.5; }
      out.push([weight, p]);
    }
    return out.sort((x, y) => y[0] - x[0]).map(item => item[1]);
  }
  step(board, p, depth) { const next = this.boards[depth].copy(board); if (p && next.ko === p) next.ko = 0; next.play(p); return next; }

  /** True when the attacker captures the target within `left` moves from here. */
  caught(board, left, depth = 0) {
    if (this.gone(board)) return true;
    if (left <= 0) return false;
    if (++this.nodes > this.budget) throw new Error('too large');
    const attacking = board.toMove === this.attacker;
    if (attacking) {
      let safe = true;
      for (const t of this.targets) {
        const h = board.head[t];
        if (board.atari(h) && this.allowed(board, board.liberty(h))) return true;
        if (safe && board.liberties(h, this.free + 1) <= this.free) safe = false;
      }
      if (safe || left === 1) return false;
    }
    const key = this.key(board), before = this.known.get(key);
    if (before) { if (before.yes <= left) return true; if (before.no >= left) return false; }
    let result = !attacking;
    for (const p of this.moves(board)) {
      const lost = this.caught(this.step(board, p, depth), left - 1, depth + 1);
      if (attacking && lost) { result = true; break; }
      if (!attacking && !lost) { result = false; break; }
    }
    if (!attacking && result) result = this.caught(this.step(board, 0, depth), left - 1, depth + 1);
    const saved = before || {yes: Infinity, no: 0};
    if (result) saved.yes = Math.min(saved.yes, left); else saved.no = Math.max(saved.no, left);
    if (this.known.size > 2e6) this.known.clear();
    this.known.set(key, saved);
    return result;
  }
  /** The fewest moves the capture takes, or Infinity when it cannot be forced. */
  distance(board, from = 0) {
    if (this.gone(board)) return 0;
    for (let left = 1; left <= this.deep - from; left++) if (this.caught(board, left, from)) return left;
    return Infinity;
  }
}

const boardAt = (solver, stones, toMove, ko) => { const board = boardFrom(solver.size, stones, toMove); board.ko = ko < 0 ? 0 : board.point(ko); return board; };

/**
 * What every move in the area leads to, for the side to move: `distance` to the capture, or Infinity when the target
 * is safe. A pass is the point −1 and is only tried for the defender.
 */
export function outcomes(problem, {stones = problem.stones, toMove, ko = -1, master = 0} = {}) {
  const solver = new Solver({...problem, stones, master}), board = boardAt(solver, stones, toMove, ko), out = [];
  for (const p of solver.moves(board)) out.push({point: board.index(p), distance: solver.distance(solver.step(board, p, solver.deep + 1), 1)});
  if (toMove !== problem.attacker) out.push({point: -1, distance: solver.distance(solver.step(board, 0, solver.deep + 1), 1)});
  return out;
}
/** Does this result give the learner what the problem asks for? */
export const succeeds = (problem, distance) => (problem.attacker === problem.learner) === Number.isFinite(distance);

/** The best move for one side: the attacker captures as fast as it can, and the defender lives or holds out longest.
 *  With `real` a defender that has a move left does not pass, so the learner gets to see the capture. */
export function bestMove(problem, {stones = problem.stones, toMove, ko = -1, master = 0, real = false} = {}) {
  const solver = new Solver({...problem, stones, master}), board = boardAt(solver, stones, toMove, ko), attacking = toMove === problem.attacker;
  const caught = (p, left) => solver.caught(solver.step(board, p, solver.deep + 1), left, 1);
  // The most urgent moves come first, and a pass only when nothing else is as good.
  let open = solver.moves(board); if (!attacking && !(real && open.length)) open.push(0);
  if (!open.length) return null;
  for (let left = 0; left < solver.deep; left++) {
    const taken = open.filter(p => caught(p, left));
    if (attacking && taken.length) return {point: board.index(taken[0]), distance: left};
    if (!attacking) { if (taken.length === open.length) return {point: board.index(open[0]), distance: left}; open = open.filter(p => !taken.includes(p)); }
  }
  return {point: board.index(open[0]), distance: Infinity};
}

/** The area of a closed problem: every empty point that can be reached from the target without crossing the wall. */
export function reach(size, stones, targets, inside = []) {
  const color = stones[targets[0]], open = new Set(inside), seen = new Set(targets), queue = [...targets];
  while (queue.length) {
    const p = queue.pop(), x = p % size;
    for (const q of [p - size, x > 0 ? p - 1 : -1, x < size - 1 ? p + 1 : -1, p + size]) {
      if (q < 0 || q >= size * size || seen.has(q)) continue;
      if (stones[q] === EMPTY || stones[q] === color || open.has(q)) { seen.add(q); queue.push(q); }
    }
  }
  return [...seen].sort((a, b) => a - b);
}
