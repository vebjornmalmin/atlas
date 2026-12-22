// Reading ladders: can a group with one or two liberties be captured by atari after atari? The answer goes into the
// first impression of a move, so the search does not have to find a long ladder by itself.
import {FastBoard} from './fast.js';

const DEEP = 60;
export class LadderReader {
  constructor(size) { this.boards = Array.from({length: DEEP + 2}, () => new FastBoard(size)); this.caught = new Int16Array(size * size); }

  /** Liberties of groups next to this one that can be captured, as ways out. */
  counters(board, s) {
    const {cells, sides, head, next} = board, foe = 3 - cells[s], h = head[s], out = [];
    let at = h;
    do { for (let i = 0; i < 4; i++) { const q = at + sides[i]; if (cells[q] === foe && board.atari(head[q])) { const p = board.liberty(head[q]); if (!out.includes(p)) out.push(p); } } at = next[at]; } while (at !== h);
    return out;
  }
  /** The group at s has one liberty and its side is to move. True when it is lost whatever it does. */
  lost(board, s, depth = 0) {
    if (depth >= DEEP) return false;
    const color = board.cells[s], ways = this.counters(board, s), out = board.liberty(board.head[s]);
    if (!ways.includes(out)) ways.push(out);
    for (const p of ways) {
      board.toMove = color;
      if (!board.legal(p, color)) continue;
      const mine = this.boards[depth].copy(board); mine.play(p);
      const free = mine.liberties(mine.head[s], 3);
      if (free >= 3) return false;
      if (free === 1) continue;
      const a = mine.queue[0], b = mine.queue[1];
      if (!this.driven(mine, s, a, depth) && !this.driven(mine, s, b, depth)) return false;
    }
    return true;
  }
  driven(board, s, p, depth) {
    const color = 3 - board.cells[s];
    if (!board.legal(p, color)) return false;
    const theirs = this.boards[depth + 1].copy(board); theirs.toMove = color; theirs.play(p);
    return this.lost(theirs, s, depth + 2);
  }
  /** The moves that start a ladder that works on a group with two liberties. */
  attacks(board, s) {
    if (board.liberties(board.head[s], 3) !== 2) return [];
    const a = board.queue[0], b = board.queue[1];
    return [a, b].filter(p => this.driven(board, s, p, 0));
  }
}
