// How the opponent finds a move: Monte Carlo tree search. It plays the game out many times from here with quick,
// sensible moves, and looks deeper at the moves that did well. The first impression of a move comes from simple
// knowledge (captures, ladders, shapes, the distance to the last move), and moves that did well later in the playouts
// count a little too (RAVE). All chance comes from the seed, so the same question gets the same answer.
import {BLACK, EMPTY, FRAME, WHITE, FastBoard} from './fast.js';
import {LadderReader} from './ladder.js';
import {shapeAt} from './patterns.js';

const EXPAND = 6, EVEN = 10, NEAR = [0, 24, 22, 8], RAVE_WEIGHT = 1 / 3000;
// Most of the reward is for winning. The rest is for the size of the win, so it does not play carelessly when far ahead.
const SCORE_SHARE = 0.25;

export class Search {
  constructor(size, {maxNodes = size === 9 ? 260000 : 420000} = {}) {
    this.size = size; this.max = maxNodes;
    this.root = new FastBoard(size); this.board = new FastBoard(size); this.ladders = new LadderReader(size);
    const all = this.root.all;
    this.moves = new Int16Array(maxNodes); this.kids = new Int32Array(maxNodes); this.many = new Int16Array(maxNodes);
    this.v = new Float32Array(maxNodes); this.w = new Float32Array(maxNodes); this.rv = new Float32Array(maxNodes); this.rw = new Float32Array(maxNodes);
    this.pv = new Float32Array(maxNodes); this.pw = new Float32Array(maxNodes);
    this.first = new Uint8Array(all); this.own = new Float64Array(all); this.near = new Uint8Array(all); this.addV = new Float32Array(all); this.addW = new Float32Array(all);
    this.path = new Int32Array(1024); this.found = new Int16Array(64); this.queue = new Int16Array(all);
  }
  /** `banned` are moves the rules forbid here because the whole board would repeat. */
  begin(board, {komi, seed = 1, banned = []}) {
    this.root.copy(board); this.komi = komi; this.state = (seed >>> 0) || 1; this.banned = new Set(banned);
    if (this.banned.size === 1) this.root.ko = [...this.banned][0];
    this.nodes = 1; this.kids[0] = 0; this.many[0] = 0; this.v[0] = 0; this.w[0] = 0;
    this.own.fill(0); this.games = 0; this.points = 0; this.pointsSquared = 0;
    this.expand(0, this.root);
    this.seen = Float32Array.from(this.addW);
  }
  random() { let s = this.state; s ^= s << 13; s ^= s >>> 17; s ^= s << 5; this.state = s >>> 0; return this.state / 4294967296; }

  // ---------- The tree ----------
  expand(node, board) {
    const color = board.toMove, {empties, left, cells, W, size} = board;
    if (this.nodes + left + 1 > this.max) return false;
    this.nearby(board); this.tactics(board, color);
    const start = this.nodes, {moves, kids, many, v, w, rv, rw, pv, pw, near, addV, addW} = this;
    let at = start;
    for (let i = 0; i < left; i++) {
      const p = empties[i];
      if (!board.legal(p, color) || board.eye(p, color) || (node === 0 && this.banned.has(p))) continue;
      let seen = EVEN, won = EVEN / 2;
      const d = near[p];
      if (d) { seen += NEAR[d]; won += NEAR[d]; }
      if (shapeAt(board, p)) { seen += 10; won += 10; }
      if (addV[p]) { seen += addV[p]; won += addW[p]; }
      if (board.after(p, color, 2) < 2) { seen += 20; if (board.joined === 1) won += 2; }
      const x = p % W - 1, y = (p / W | 0) - 1, line = Math.min(x, y, size - 1 - x, size - 1 - y);
      if (line <= 2 && this.lonely(board, x, y)) { seen += 10; if (line === 2) won += 10; }
      moves[at] = p; kids[at] = 0; many[at] = 0; v[at] = w[at] = rv[at] = rw[at] = 0; pv[at] = seen; pw[at] = won; at++;
    }
    // Passing is always possible. It only becomes the choice when every other move is worse, as in a seki.
    moves[at] = 0; kids[at] = 0; many[at] = 0; v[at] = w[at] = rv[at] = rw[at] = 0; pv[at] = EVEN; pw[at] = at === start ? EVEN / 2 : 1; at++;
    kids[node] = start; many[node] = at - start; this.nodes = at;
    return true;
  }
  /** Steps from the last move, where a whole group counts as one step. */
  nearby(board) {
    const {near, queue} = this, {cells, sides, last, head, next} = board;
    near.fill(0);
    if (!last) return;
    const visit = (p, d) => { if (cells[p] === EMPTY) { if (!near[p]) { near[p] = d; queue[tail++] = p; } } else if (cells[p] !== FRAME && !near[p]) { let s = p; do { if (!near[s]) { near[s] = d; queue[tail++] = s; } s = next[s]; } while (s !== p); } };
    let tail = 0, from = 0;
    visit(last, 1);
    // The group of the last stone is at distance 0, so its liberties are at 1.
    for (let d = 1; d <= 3; d++) { const end = tail; for (; from < end; from++) for (let i = 0; i < 4; i++) visit(queue[from] + sides[i], d); }
  }
  lonely(board, x, y) {
    const {cells, W, size} = board;
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3 + Math.abs(dy); dx <= 3 - Math.abs(dy); dx++) {
      const a = x + dx, b = y + dy;
      if (a >= 0 && b >= 0 && a < size && b < size && cells[(b + 1) * W + a + 1] !== EMPTY) return false;
    }
    return true;
  }
  /** Moves that capture, save or start a ladder, for every group on the board. */
  tactics(board, color) {
    const {cells, head, count, W, size, all} = board, {addV, addW, ladders} = this;
    addV.fill(0); addW.fill(0);
    const good = (p, n) => { addV[p] += n; addW[p] += n; };
    for (let h = W + 1; h < all; h++) {
      const c = cells[h];
      if (c !== BLACK && c !== WHITE || head[h] !== h) continue;
      const weight = count[h] > 1 ? 30 : 15;
      if (board.atari(h)) {
        const p = board.liberty(h);
        if (c !== color) good(p, weight);
        else {
          for (const q of ladders.counters(board, h)) good(q, weight);
          if (board.legal(p, color) && board.after(p, color, 3) >= 2 && !this.hopeless(board, h, p)) good(p, weight);
        }
      } else if (board.libs[h] <= 8 && board.liberties(h, 3) === 2) {
        const keep = board.toMove, a = ladders.attacks(board, h); board.toMove = keep;
        if (c !== color) for (const p of a) good(p, weight);
        else if (a.length) { board.liberties(h, 3); const one = board.queue[0], two = board.queue[1]; if (board.after(one, color, 3) >= 3) good(one, weight); if (board.after(two, color, 3) >= 3) good(two, weight); }
      }
    }
  }
  hopeless(board, h, p) {
    const keep = board.toMove, lost = this.ladders.lost(board, h); board.toMove = keep;
    return lost;
  }
  /** The child to look at next. A first impression is read against how the position goes for the one to move: an
   *  ordinary move in a won game is a good move. Otherwise the search would stay with the first winning move it met. */
  choose(node) {
    const start = this.kids[node], end = start + this.many[node], {v, w, rv, rw, pv, pw} = this;
    const goes = v[node] ? Math.min(0.95, Math.max(0.05, 1 - w[node] / v[node])) : 0.5;
    let best = start, top = -1;
    for (let c = start; c < end; c++) {
      const share = pw[c] / pv[c], up = share * goes, first = up / (up + (1 - share) * (1 - goes));
      const n = v[c] + pv[c], mean = (w[c] + first * pv[c]) / n, r = rv[c];
      let value = mean;
      if (r > 0) { const b = r / (r + n + r * n * RAVE_WEIGHT); value = b * rw[c] / r + (1 - b) * mean; }
      if (value > top) { top = value; best = c; }
    }
    return best;
  }

  /** Plays `times` games from the root and learns from them. */
  run(times) {
    const {board, path, first, moves, kids, many, v, w, rv, rw} = this;
    for (let t = 0; t < times; t++) {
      board.copy(this.root); first.fill(0);
      let node = 0, depth = 0; path[depth++] = 0;
      while (depth < 1000) {
        if (!kids[node]) { if (v[node] < EXPAND || !this.expand(node, board)) break; }
        node = this.choose(node); path[depth++] = node; board.play(moves[node]);
      }
      const reward = this.playOut(board);
      let color = depth % 2 ? 3 - this.root.toMove : this.root.toMove;
      // `color` made the move into the last node of the path.
      for (let i = depth - 1; i >= 0; i--) {
        const n = path[i];
        if (kids[n]) {
          const mover = 3 - color, gain = mover === BLACK ? reward : 1 - reward;
          for (let c = kids[n], end = c + many[n]; c < end; c++) if (first[moves[c]] === mover) { rv[c]++; rw[c] += gain; }
        }
        v[n]++; w[n] += color === BLACK ? reward : 1 - reward;
        if (moves[n] && i) first[moves[n]] = color;
        color = 3 - color;
      }
    }
  }

  // ---------- Playing a game out ----------
  playOut(board) {
    const {first} = this, limit = board.size * board.size * 3;
    let passes = 0;
    for (let n = 0; n < limit && passes < 2; n++) {
      const p = this.quick(board);
      if (p) { passes = 0; if (!first[p]) first[p] = board.toMove; } else passes++;
      board.play(p);
    }
    const {cells, sides, size, W} = board, {own} = this;
    let total = 0;
    for (let y = 1; y <= size; y++) for (let p = y * W + 1, end = p + size; p < end; p++) {
      const c = cells[p];
      let side = 0;
      if (c === BLACK) side = 1; else if (c === WHITE) side = -1;
      else { let b = 0, h = 0; for (let i = 0; i < 4; i++) { const d = cells[p + sides[i]]; if (d === BLACK) b++; else if (d === WHITE) h++; } side = b && !h ? 1 : h && !b ? -1 : 0; }
      total += side; own[p] += side;
    }
    this.games++; this.points += total; this.pointsSquared += total * total;
    const ahead = total - this.komi, share = ahead / (size * size);
    return (1 - SCORE_SHARE) * (ahead > 0 ? 1 : 0) + SCORE_SHARE * (share + 1) / 2;
  }
  quick(board) {
    const {cells, sides, corners, head, last, before} = board, color = board.toMove, foe = 3 - color, {found} = this;
    if (last && this.random() < 0.9) {
      let n = 0;
      for (let i = -1; i < 4; i++) {
        const q = i < 0 ? last : last + sides[i], c = cells[q];
        if (c === FRAME || c === EMPTY) continue;
        const h = head[q];
        if (!board.atari(h)) continue;
        const p = board.liberty(h);
        if (c === foe) { if (board.legal(p, color)) found[n++] = p; }
        else {
          if (board.legal(p, color) && board.after(p, color, 2) >= 2) found[n++] = p;
          // Or take a neighbour that is in atari itself.
          let s = h, looked = 0;
          do { for (let j = 0; j < 4; j++) { const r = s + sides[j]; if (cells[r] === foe && n < 40 && board.atari(head[r])) { const x = board.liberty(head[r]); if (board.legal(x, color)) found[n++] = x; } } s = board.next[s]; } while (s !== h && ++looked < 30);
        }
      }
      if (n) return found[this.random() * n | 0];
    }
    if (last && this.random() < 0.95) {
      let n = 0;
      for (let turn = 0; turn < 2; turn++) {
        const from = turn ? before : last;
        if (!from) continue;
        for (let i = 0; i < 8; i++) {
          const p = from + (i < 4 ? sides[i] : corners[i - 4]);
          if (cells[p] === EMPTY && shapeAt(board, p) && board.legal(p, color) && !board.eye(p, color)) found[n++] = p;
        }
      }
      while (n) { const i = this.random() * n | 0, p = found[i]; if (board.after(p, color, 2) >= 2) return p; found[i] = found[--n]; }
    }
    const {empties, left} = board, start = this.random() * left | 0;
    let spare = 0;
    for (let i = 0; i < left; i++) {
      const p = empties[(start + i) % left];
      if (!board.legal(p, color) || board.eye(p, color)) continue;
      if (board.after(p, color, 2) >= 2) return p;
      // Throwing in a few stones can be right inside an eye. Larger groups are never put in atari.
      if (!spare && (board.joined === 1 ? this.random() < 0.5 : board.joined < 5 && this.random() < 0.1)) spare = p;
    }
    return spare;
  }

  // ---------- What it found ----------
  /** The moves by how often they were tried, with the share of games won for the one to
   *  move. `blind` is the first impression without captures and ladders, as someone who overlooks them would see it. */
  list() {
    const out = [], start = this.kids[0];
    for (let c = start; c < start + this.many[0]; c++) out.push({move: this.moves[c], visits: this.v[c], rate: this.v[c] ? this.w[c] / this.v[c] : 0, prior: this.pw[c] / this.pv[c], blind: this.pw[c] - this.seen[this.moves[c]]});
    return out.sort((a, b) => b.visits - a.visits || b.prior - a.prior);
  }
  /** Black's share of won games, the expected lead for Black on the board, and who owns each point from −1 to 1. */
  summary() {
    const games = Math.max(1, this.games), own = new Float32Array(this.size * this.size);
    for (let i = 0; i < own.length; i++) own[i] = this.own[this.root.point(i)] / games;
    // The root counts wins for the one who moved last.
    const rate = this.v[0] ? this.w[0] / this.v[0] : 0.5;
    return {black: this.root.toMove === WHITE ? rate : 1 - rate, lead: this.points / games - this.komi, own, games: this.games};
  }
}
