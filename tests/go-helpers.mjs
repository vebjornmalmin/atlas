import {pointOf} from '../src/lib/go/rules.js';
/** A position drawn with X for black, O for white and dots for empty points. */
export function diagram(rows) {
  const size = rows.length;
  if (rows.some(row => row.length !== size)) throw new Error(`Not square: ${rows.join('/')}`);
  return {size, stones: Uint8Array.from(rows.join(''), c => ({X: 1, O: 2, '.': 0})[c])};
}
export const at = pointOf;
