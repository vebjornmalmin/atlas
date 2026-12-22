// Small shapes worth a look: the eight points around a move, for the side to move. They are the 3 × 3 shapes that
// programs have used in playouts since 2006 (hane, cuts and blocks along the edge). X is one side, O the other,
// x and o mean «not that one», ? is anything and a blank is beyond the edge. The middle is the move.
import {BLACK, WHITE, EMPTY, FRAME} from './fast.js';

const SHAPES = [
  'XOX ... ???', 'XO. ... ?.?', 'XO? X.. x.?', '.O. X.. ...',   // hane and shoulder
  'XO? O.o ?o?', 'XO? O.X ???', '?X? O.O ooo', 'OX? o.O ???',   // cuts
  'X.? O.? ___', 'OX? X.O ___', '?X? x.O ___', '?XO x.x ___', '?OX X.O ___'   // along the edge
];
const MEANS = {X: 'X', O: 'O', '.': '.', _: '_', x: '.O_', o: '.X_', '?': 'XO._'};
const CODE = {'.': EMPTY, X: BLACK, O: WHITE, _: FRAME};

const turn = s => s[6] + s[3] + s[0] + s[7] + s[4] + s[1] + s[8] + s[5] + s[2];
const flip = s => s[2] + s[1] + s[0] + s[5] + s[4] + s[3] + s[8] + s[7] + s[6];
const swap = s => s.replace(/[XOxo]/g, c => ({X: 'O', O: 'X', x: 'o', o: 'x'})[c]);

/** 1 for every neighbourhood that matches a shape. The number is two bits per point, read row by row without the middle. */
export const SHAPE = new Uint8Array(65536);
for (const source of SHAPES) {
  const all = new Set();
  let s = source.replaceAll(' ', '');
  for (let r = 0; r < 4; r++) { s = turn(s); for (const t of [s, flip(s)]) { all.add(t); all.add(swap(t)); } }
  for (const shape of all) {
    let codes = [0], place = 0;
    for (let i = 0; i < 9; i++) if (i !== 4) { codes = codes.flatMap(code => [...MEANS[shape[i]]].map(c => code | CODE[c] << place * 2)); place++; }
    for (const code of codes) SHAPE[code] = 1;
  }
}
export function shapeAt(board, p) {
  const c = board.cells, W = board.W;
  return SHAPE[c[p - W - 1] | c[p - W] << 2 | c[p - W + 1] << 4 | c[p - 1] << 6 | c[p + 1] << 8 | c[p + W - 1] << 10 | c[p + W] << 12 | c[p + W + 1] << 14];
}
