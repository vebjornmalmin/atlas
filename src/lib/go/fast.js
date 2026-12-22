// The board the opponent thinks on. It keeps groups and liberties up to date after every stone, so thousands of games
// can be played out in a second. rules.js is the one that decides what is allowed in a real game.
//
// The board has a frame around it: point (x, y) is number (y + 1) · W + x + 1 with W = size + 2, and 0 means pass.
// Liberties are counted once per stone they touch. Together with their sum and the sum of their squares that is
// enough to see whether a group has just one, and which.
export const EMPTY = 0, BLACK = 1, WHITE = 2, FRAME = 3;

export class FastBoard {
  constructor(size) {
    const W = size + 2, all = W * W;
    this.size = size; this.W = W; this.all = all;
    this.cells = new Uint8Array(all).fill(FRAME);
    this.head = new Int16Array(all); this.next = new Int16Array(all); this.count = new Int16Array(all);
    this.libs = new Int32Array(all); this.sum = new Int32Array(all); this.squares = new Float64Array(all);
    this.empties = new Int16Array(size * size); this.where = new Int16Array(all); this.left = 0;
    this.ko = 0; this.last = 0; this.before = 0; this.toMove = BLACK; this.taken = 0;
    this.mark = new Int32Array(all); this.opened = new Int32Array(all); this.stamp = 0; this.queue = new Int16Array(all);
    this.sides = [-W, -1, 1, W]; this.corners = [-W - 1, -W + 1, W - 1, W + 1];
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const p = (y + 1) * W + x + 1; this.cells[p] = EMPTY; this.where[p] = this.left; this.empties[this.left++] = p; }
  }
  copy(from) {
    this.cells.set(from.cells); this.head.set(from.head); this.next.set(from.next); this.count.set(from.count);
    this.libs.set(from.libs); this.sum.set(from.sum); this.squares.set(from.squares);
    this.empties.set(from.empties); this.where.set(from.where); this.left = from.left;
    this.ko = from.ko; this.last = from.last; this.before = from.before; this.toMove = from.toMove; this.taken = from.taken;
    return this;
  }
  point(index) { return index < 0 ? 0 : (Math.floor(index / this.size) + 1) * this.W + index % this.size + 1; }
  index(p) { return p ? (Math.floor(p / this.W) - 1) * this.size + p % this.W - 1 : -1; }

  /** Only one liberty left, seen from the head of the group. */
  atari(h) { return this.libs[h] * this.squares[h] === this.sum[h] * this.sum[h]; }
  liberty(h) { return this.sum[h] / this.libs[h]; }

  legal(p, color) {
    const {cells, sides, head} = this;
    if (cells[p] !== EMPTY || p === this.ko) return false;
    for (let i = 0; i < 4; i++) {
      const q = p + sides[i], c = cells[q];
      if (c === EMPTY) return true;
      if (c === FRAME) continue;
      const alone = this.atari(head[q]);
      if (c === color ? !alone : alone) return true;
    }
    return false;
  }

  /** Puts down a stone for the one to move. The move must be legal; 0 passes. */
  play(p) {
    const color = this.toMove;
    this.before = this.last; this.last = p; this.toMove = 3 - color; this.ko = 0; this.taken = 0;
    if (!p) return;
    const {cells, sides, head, next, count, libs, sum, squares, empties, where} = this;
    cells[p] = color;
    const at = where[p], moved = empties[--this.left]; empties[at] = moved; where[moved] = at;
    head[p] = p; next[p] = p; count[p] = 1; libs[p] = 0; sum[p] = 0; squares[p] = 0;
    for (let i = 0; i < 4; i++) {
      const q = p + sides[i], c = cells[q];
      if (c === EMPTY) { libs[p]++; sum[p] += q; squares[p] += q * q; }
      else if (c !== FRAME) { const h = head[q]; libs[h]--; sum[h] -= p; squares[h] -= p * p; }
    }
    for (let i = 0; i < 4; i++) { const q = p + sides[i]; if (cells[q] === color && head[q] !== head[p]) this.join(head[p], head[q]); }
    let gone = 0, spot = 0;
    for (let i = 0; i < 4; i++) { const q = p + sides[i]; if (cells[q] === 3 - color && libs[head[q]] === 0) { spot = q; gone += this.lift(head[q]); } }
    this.taken = gone;
    const h = head[p];
    if (gone === 1 && count[h] === 1 && libs[h] === 1) this.ko = spot;
  }
  join(a, b) {
    const {head, next, count, libs, sum, squares} = this;
    if (count[a] < count[b]) { const t = a; a = b; b = t; }
    let s = b;
    do { head[s] = a; s = next[s]; } while (s !== b);
    const t = next[a]; next[a] = next[b]; next[b] = t;
    count[a] += count[b]; libs[a] += libs[b]; sum[a] += sum[b]; squares[a] += squares[b];
  }
  lift(h) {
    const {cells, sides, head, next, libs, sum, squares, empties, where} = this;
    let s = h, taken = 0;
    do { cells[s] = EMPTY; where[s] = this.left; empties[this.left++] = s; taken++; s = next[s]; } while (s !== h);
    do {
      for (let i = 0; i < 4; i++) { const q = s + sides[i], c = cells[q]; if (c === BLACK || c === WHITE) { const g = head[q]; libs[g]++; sum[g] += s; squares[g] += s * s; } }
      s = next[s];
    } while (s !== h);
    return taken;
  }

  /** A point that is, or will be, an eye of this colour. Filling one is never a good move. */
  eye(p, color) {
    const {cells, sides, corners} = this, foe = 3 - color;
    for (let i = 0; i < 4; i++) { const c = cells[p + sides[i]]; if (c !== color && c !== FRAME) return false; }
    let bad = 0, edge = 0;
    for (let i = 0; i < 4; i++) { const c = cells[p + corners[i]]; if (c === foe) bad++; else if (c === FRAME) edge = 1; }
    return bad + edge < 2;
  }

  /** How many different liberties the group has, counted up to `limit`. They are left in `queue`. */
  liberties(h, limit, skip = 0) {
    const {cells, sides, next, mark, queue} = this, stamp = ++this.stamp;
    if (skip) mark[skip] = stamp;
    let found = 0, s = h;
    do {
      for (let i = 0; i < 4; i++) { const q = s + sides[i]; if (cells[q] === EMPTY && mark[q] !== stamp) { mark[q] = stamp; queue[found++] = q; if (found >= limit) return found; } }
      s = next[s];
    } while (s !== h);
    return found;
  }
  /** How many liberties the stone would have with its group, counted up to `limit`. Its size is left in `joined`. */
  after(p, color, limit = 2) {
    const {cells, sides, head, next, mark, opened, count} = this, stamp = ++this.stamp;
    let found = 0, captures = false; this.joined = 1; mark[p] = stamp;
    for (let i = 0; i < 4; i++) {
      const q = p + sides[i], c = cells[q];
      if (c === EMPTY) { if (mark[q] !== stamp) { mark[q] = stamp; found++; } }
      else if (c === 3 - color && this.atari(head[q])) {
        // What is captured opens the points it stood on.
        if (opened[q] !== stamp) { captures = true; let s = q; do { opened[s] = stamp; s = next[s]; } while (s !== q); }
        if (mark[q] !== stamp) { mark[q] = stamp; found++; }
      }
    }
    if (found >= limit) return found;
    for (let i = 0; i < 4; i++) {
      const q = p + sides[i];
      if (cells[q] !== color || mark[head[q]] === stamp) continue;
      const h = head[q]; mark[h] = stamp; this.joined += count[h];
      let s = h;
      do {
        for (let j = 0; j < 4; j++) { const r = s + sides[j]; if (mark[r] !== stamp && (cells[r] === EMPTY || captures && opened[r] === stamp)) { mark[r] = stamp; found++; if (found >= limit) return found; } }
        s = next[s];
      } while (s !== h);
    }
    return found;
  }

  /** Black points minus white points on the board as it stands, with single empty points given to the one around them. */
  balance() {
    const {cells, sides, size, W} = this;
    let total = 0;
    for (let y = 1; y <= size; y++) for (let p = y * W + 1, end = p + size; p < end; p++) {
      const c = cells[p];
      if (c === BLACK) total++; else if (c === WHITE) total--;
      else { let b = 0, w = 0; for (let i = 0; i < 4; i++) { const d = cells[p + sides[i]]; if (d === BLACK) b++; else if (d === WHITE) w++; } if (b && !w) total++; else if (w && !b) total--; }
    }
    return total;
  }
}

/** The fast board after a list of moves from rules.js, or from a position with stones already on it. */
export function boardFrom(size, stones, toMove) {
  const board = new FastBoard(size);
  for (let i = 0; i < stones.length; i++) if (stones[i]) { board.toMove = stones[i]; board.play(board.point(i)); }
  board.ko = 0; board.last = 0; board.before = 0; board.toMove = toMove;
  return board;
}
