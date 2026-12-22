// Positions written as text, for the lessons and the problems: X is black, O is white and a dot is an empty point.
// A short drawing is the lower left corner of the board, or stands where `x` and `y` say. `turn` 0–7 turns and
// mirrors the whole thing, so the problems do not all sit in the same corner.
import {nameOf, pointOf} from './rules.js';

const turned = (p, size, turn) => {
  let x = p % size, y = Math.floor(p / size);
  if (turn & 4) x = size - 1 - x;
  for (let i = 0; i < (turn & 3); i++) [x, y] = [size - 1 - y, x];
  return y * size + x;
};
/** The stones of a drawing, and a way to find the points it names after it was turned. */
export function position(text, {size = 9, x = 0, y = null, turn = 0} = {}) {
  const rows = text.trim().split(/\s+/), top = y === null ? size - rows.length : y, stones = new Uint8Array(size * size);
  rows.forEach((row, i) => [...row].forEach((sign, j) => { stones[turned((top + i) * size + x + j, size, turn)] = {X: 1, O: 2}[sign] || 0; }));
  const at = name => turned(pointOf(name, size), size, turn);
  /** Points in a text are written as {C3} and shown as the learner sees them. */
  const words = sentence => sentence.replace(/\{([A-N]\d+)\}/g, (_, name) => nameOf(at(name), size));
  return {size, stones, at, words, points: names => names ? names.split(' ').map(at) : []};
}
