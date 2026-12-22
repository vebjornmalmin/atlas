import test from 'node:test';
import assert from 'node:assert/strict';
import {BLACK, WHITE, PASS, groupAt, groupsOf, handicapPoints, isLegal, komiFor, maxHandicap, move, nameOf, place, pointOf, replay, score, startState} from '../src/lib/go/rules.js';
import {FastBoard, boardFrom} from '../src/lib/go/fast.js';
import {seeded} from '../src/lib/seeded.js';
import {diagram, at} from './go-helpers.mjs';

const text = (stones, size) => Array.from({length: size}, (_, y) => Array.from(stones.slice(y * size, y * size + size), c => '.XO'[c]).join('')).join('\n');
const state = (rows, toMove = BLACK) => { const {size, stones} = diagram(rows); return startState({size, stones, toMove}); };
const play = (from, ...names) => names.reduce((now, name) => { const next = move(now, name === 'pass' ? PASS : pointOf(name, now.size)); assert.ok(!next.error, `${name}: ${next.error}`); return next; }, from);
/** Rows for the lower left corner; the rest of the 9×9 board is empty. */
const corner = rows => [...Array(9 - rows.length).fill('.........'), ...rows.map(row => row.padEnd(9, '.'))];

test('one stone, a chain and a whole corner are captured when the last liberty is filled', () => {
  let now = play(state(corner(['.X...', 'XO...', '.X...'])), 'C2');
  assert.deepEqual(now.taken, [at('B2', 9)]); assert.equal(now.captured[BLACK], 1); assert.equal(now.stones[at('B2', 9)], 0);
  now = play(state(corner(['XXX..', 'OOO..'])), 'D1');
  assert.equal(now.captured[BLACK], 3);
  // Two groups with one shared last liberty go at the same time.
  now = play(state(corner(['.X.X.', 'XOXOX', 'XO.OX', '.XXX.'])), 'C2');
  assert.equal(now.captured[BLACK], 4);
});

test('capturing comes before the check of one\'s own liberties, and suicide is not allowed', () => {
  const eye = state(corner(['OO...', '.O...']), BLACK);
  assert.equal(move(eye, at('A1', 9)).error, 'suicide');
  // Suicide of several stones at once is not allowed either.
  assert.equal(move(state(corner(['OOO..', 'XX.O.', 'OOO..'].slice(0, 2)), BLACK), at('C1', 9)).error, 'suicide');
  // The same point is allowed when it takes the last liberty of what surrounds it.
  const taking = play(state(corner(['XX...', 'OOX..', '.OX..']), BLACK), 'A1');
  assert.equal(taking.captured[BLACK], 3); assert.equal(taking.stones[at('A1', 9)], BLACK);
  assert.equal(move(eye, at('A2', 9)).error, 'occupied');
  for (const wrong of [81, -2, 1.5, NaN, null, 'A1']) assert.equal(place(eye.stones, 9, wrong, BLACK).error, 'occupied');
});

const KO = corner(['.XO...', 'XO.O..', '.XO...']);
test('ko: the stone cannot be taken back at once, but it can after a move elsewhere', () => {
  const taken = play(state(KO, BLACK), 'C2');
  assert.equal(taken.captured[BLACK], 1);
  assert.equal(move(taken, at('B2', 9)).error, 'ko');
  const later = play(taken, 'G7', 'G5');
  assert.equal(play(later, 'B2').captured[WHITE], 1);
});
test('ko: passing twice does not lift the ban, because the whole board would still repeat', () => {
  const taken = play(state(KO, BLACK), 'C2', 'pass', 'pass');
  assert.equal(move(taken, at('B2', 9)).error, 'ko');
});

test('snapback: the capturing group can be taken at once, on the very point the stone stood', () => {
  const start = state(corner(['XXXXX.', 'XOOOX.', 'XO..X.'])), thrown = play(start, 'C1');
  assert.deepEqual(groupAt(thrown.stones, 9, at('C1', 9)).liberties, [at('D1', 9)]);
  const eaten = play(thrown, 'D1');
  assert.deepEqual(eaten.taken, [at('C1', 9)]);
  const back = play(eaten, 'C1');
  assert.equal(back.captured[BLACK], 5); assert.equal(back.stones[at('B2', 9)], 0);
});

test('positional superko: a cycle through three kos is stopped at the move that would repeat the board', () => {
  // Three kos side by side, each already open for one of them. Going round takes six moves back to the start.
  const board = ['.XO......', 'XO.O.....', '.XO......', '.XO......', 'X.XO.....', '.XO......', '.XO......', 'XO.O.....', '.XO......'];
  let now = state(board, BLACK);
  // Black takes the first, White the second, Black the third, White the first, Black the second. White would then
  // take the third and bring back the very first position.
  now = play(now, 'C8', 'B5', 'C2', 'B8', 'C5');
  const last = move(now, at('B2', 9));
  assert.equal(last.error, 'ko');
  assert.equal(place(now.stones, 9, at('B2', 9), WHITE).error, undefined, 'only the repetition stops it, not the simple rule');
  assert.ok(isLegal(now, at('J9', 9)));
});

test('handicap: the stones are there, White begins and gives half a point', () => {
  for (const size of [9, 13]) for (let n = 0; n <= maxHandicap(size); n++) {
    const start = startState({size, handicap: n}), points = handicapPoints(size, n);
    assert.equal(points.length, n < 2 ? 0 : n); assert.equal(new Set(points).size, points.length);
    assert.equal(start.toMove, n >= 2 ? WHITE : BLACK); assert.equal(komiFor(n), n >= 2 ? 0.5 : 7.5);
    // The board looks the same from both sides for an even number of stones.
    if (n % 2 === 0) for (const p of points) assert.ok(points.includes(size * size - 1 - p));
  }
});

test('coordinates have no I, count from the bottom and can be read back', () => {
  for (const size of [9, 13]) for (let p = 0; p < size * size; p++) assert.equal(pointOf(nameOf(p, size), size), p);
  assert.equal(nameOf(0, 9), 'A9'); assert.equal(nameOf(80, 9), 'J1'); assert.equal(nameOf(168, 13), 'N1'); assert.equal(nameOf(PASS, 9), 'pass');
  assert.equal(pointOf(' d 4 ', 9), at('D4', 9));
  for (const wrong of ['I5', 'K1', 'A10', 'A0', '', 'D', '44', null, undefined, 'D4x']) assert.equal(pointOf(wrong, 9), null, String(wrong));
});

test('a game with an illegal move in it cannot be replayed', () => {
  assert.equal(replay({size: 9, moves: [40, 40]}), null);
  assert.equal(replay({size: 9, moves: [40, 'x']}), null);
  assert.equal(replay({size: 9, moves: [40, PASS, 41]}).length, 4);
});

// ---------- Scoring ----------
const wall = ['...XO....', '...XO....', '...XO....', '...XO....', '...XO....', '...XO....', '...XO....', '...XO....', '...XO....'];
test('area scoring: stones and surrounded points, dead stones off the board first', () => {
  const {stones} = diagram(wall), plain = score(stones, 9);
  assert.deepEqual([plain.black, plain.white, plain.neutral], [36, 45 + 7.5, 0]);
  const inside = diagram(wall.map((row, i) => i === 4 ? '.O.XO....' : row)).stones;
  // Before the dead stone is taken off, the whole left side touches both colours.
  assert.equal(score(inside, 9).neutral, 26);
  assert.equal(score(inside, 9, {dead: [at('B5', 9)]}).black, 36);
});
test('area scoring: filling one\'s own area or passing changes nothing', () => {
  const {stones} = diagram(wall), before = score(stones, 9).margin;
  assert.equal(score(diagram(wall.map((row, i) => i === 4 ? '.X.XO....' : row)).stones, 9).margin, before);
});
test('area scoring: dead stones may be played out without losing by it', () => {
  // White answers nothing, Black takes the stone with four moves inside. The score is what it was with the stone marked.
  let now = startState({size: 9, stones: diagram(wall.map((row, i) => i === 4 ? '.O.XO....' : row)).stones, toMove: BLACK});
  const marked = score(now.stones, 9, {dead: [at('B5', 9)]}).margin;
  now = play(now, 'B6', 'pass', 'B4', 'pass', 'A5', 'pass', 'C5');
  assert.equal(now.captured[BLACK], 1); assert.equal(score(now.stones, 9).margin, marked);
});
test('seki: both groups live, their stones count and the shared liberties belong to no one', () => {
  // Black on B9–C6 and White on D9–C8 share C9 and C7. The one who fills one of them is captured on the other.
  const rows = ['OX.OX....', 'OXOOX....', 'OX.OX....', 'OXXOX....', 'OOOXX....', '.OOXX....', 'OOOX.....', '.OOX.....', 'OOX......'];
  const seki = diagram(rows), result = score(seki.stones, 9);
  assert.deepEqual([result.owner[at('C9', 9)], result.owner[at('C7', 9)], result.owner[at('B8', 9)], result.owner[at('D8', 9)]], [0, 0, BLACK, WHITE]);
  assert.equal(result.neutral, 2);
  assert.equal(play(state(rows), 'C9', 'C7').captured[WHITE], 6); assert.equal(play(state(rows, WHITE), 'C9', 'C7').captured[BLACK], 6);
});
test('komi decides who wins, and there is never a draw', () => {
  const {stones} = diagram(wall);
  assert.equal(score(stones, 9, {komi: 0.5}).winner, WHITE);
  assert.equal(score(new Uint8Array(81), 9).winner, WHITE); assert.equal(score(new Uint8Array(81), 9).margin, -7.5);
});

// ---------- The fast board agrees with the rules ----------
test('the fast board and the rules agree in thousands of random moves on both boards', () => {
  const random = seeded('to brett');
  for (let game = 0; game < 24; game++) {
    const size = game % 3 ? 9 : 13;
    let now = startState({size});
    const fast = new FastBoard(size);
    for (let n = 0; n < size * size * 2; n++) {
      const legal = [], simple = [];
      for (let p = 0; p < size * size; p++) {
        const result = move(now, p), quick = fast.legal(fast.point(p), now.toMove);
        // The fast board only knows the simple ko; the rules may also stop a longer repetition.
        if (!result.error) { assert.ok(quick, `${nameOf(p, size)} should be allowed`); legal.push(p); }
        else if (result.error !== 'ko') assert.ok(!quick, `${nameOf(p, size)} should be ${result.error}`);
        else if (!quick) simple.push(p);
      }
      assert.ok(simple.length <= 1);
      if (!legal.length) break;
      const p = legal[Math.floor(random() * legal.length)], color = now.toMove, q = fast.point(p);
      const promised = Math.min(4, fast.after(q, color, 4)), predicted = fast.joined;
      now = move(now, p); fast.play(q);
      const group = groupAt(now.stones, size, p);
      assert.equal(promised, Math.min(4, group.liberties.length));
      if (promised < 4) assert.equal(predicted, group.stones.length);
      assert.equal(fast.taken, now.taken.length);
      for (let i = 0; i < size * size; i++) assert.equal(fast.cells[fast.point(i)], now.stones[i]);
      assert.equal(fast.left, now.stones.filter(c => !c).length);
      if (n % 7 === 0) for (const g of groupsOf(now.stones, size)) {
        const h = fast.head[fast.point(g.stones[0])];
        assert.equal(fast.count[h], g.stones.length);
        assert.equal(fast.liberties(h, 99), g.liberties.length);
        assert.equal(fast.atari(h), g.liberties.length === 1);
        if (g.liberties.length === 1) assert.equal(fast.liberty(h), fast.point(g.liberties[0]));
      }
    }
    assert.equal(text(boardFrom(size, now.stones, BLACK).cells.filter(c => c !== 3), size), text(now.stones, size));
  }
});
