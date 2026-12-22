import test from 'node:test';
import assert from 'node:assert/strict';
import {LESSONS} from '../src/lib/go/lessons.js';
import {BLACK, WHITE, groupAt, groupsOf, move, nameOf, neighbours, pointOf, score, startState} from '../src/lib/go/rules.js';
import {Solver, reach} from '../src/lib/go/solver.js';

const at = name => pointOf(name, 9), two = names => names.split(' ').map(at);
const same = (stones, a, b) => groupAt(stones, 9, a).stones.includes(b);
const area = (stones, color) => score(stones, 9, {komi: 0})[color === BLACK ? 'black' : 'white'];
/** What each kind of claim means, read from the board after the move. */
const CLAIMS = {
  takes: (after, n) => after.taken.length === n,
  atari: (after, name) => after.stones[at(name)] && groupAt(after.stones, 9, at(name)).liberties.length === 1,
  saves: (after, name) => groupAt(after.stones, 9, at(name)).liberties.length >= 3,
  joins: (after, names) => { const [a, b] = two(names); return same(after.stones, a, b); },
  cuts: (after, names, before) => { const [a, b] = two(names); if (!after.stones[a] || !after.stones[b]) return false; const shared = groupAt(before.stones, 9, a).liberties.filter(p => groupAt(before.stones, 9, b).liberties.includes(p)); return shared.length === 1 && after.last === shared[0]; },
  lives: (after, name) => !caught(after.stones, at(name), BLACK, WHITE),
  kills: (after, name) => caught(after.stones, at(name), BLACK, WHITE),
  closes: (after, n) => area(after.stones, BLACK) >= n,
  gains: (after, n, before) => area(after.stones, BLACK) - area(before.stones, BLACK) === n && !score(before.stones, 9).owner[after.last]
};
function caught(stones, target, attackerOfBlack, toMove) {
  const attacker = 3 - stones[target], problem = {size: 9, stones, area: reach(9, stones, [target], groupsOf(stones, 9).filter(g => g.color === attacker && g.stones.length < 3).flatMap(g => g.stones)), targets: [target], attacker};
  const solver = new Solver(problem); solver.start.toMove = toMove;
  return Number.isFinite(solver.distance(solver.start));
}

for (const lesson of LESSONS) test(`lesson «${lesson.id}»: every answer does what the text says, and nothing else does`, () => {
  assert.ok(lesson.title && lesson.line && lesson.steps.length >= 2);
  for (const step of lesson.steps) {
    assert.ok(groupsOf(step.stones, 9).every(group => group.liberties.length));
    assert.ok(step.text && step.after); assert.ok(step.text.length < 260, step.text);
    const before = startState({size: 9, stones: step.stones, toMove: BLACK}), legal = [...Array(81).keys()].map(p => [p, move(before, p)]).filter(([, next]) => !next.error);
    if (step.type === 'place') {
      if (step.anywhere) continue;
      assert.ok(step.miss, step.text);
      for (const p of step.answers) assert.ok(legal.some(([q]) => q === p), nameOf(p, 9));
      if (!step.claim) continue;
      const [kind, wanted] = Object.entries(step.claim)[0], good = legal.filter(([, next]) => CLAIMS[kind](next, wanted, before)).map(([p]) => nameOf(p, 9));
      assert.deepEqual(good.sort(), step.answers.map(p => nameOf(p, 9)).sort(), step.text);
    } else if (step.type === 'mark') {
      const [kind, name] = Object.entries(step.claim)[0];
      const wanted = kind === 'libertiesOf' ? groupAt(step.stones, 9, at(name)).liberties
        : kind === 'eyesOf' ? [...step.stones.keys()].filter(p => !step.stones[p] && neighbours(9)[p].every(q => step.stones[q] === step.stones[at(name)]))
        : groupsOf(step.stones, 9).filter(g => g.color === WHITE && g.stones.length === 1 && score(step.stones, 9, {dead: g.stones}).owner[g.stones[0]] === BLACK && score(step.stones, 9, {dead: [...g.stones, at('G4')]}).owner[g.stones[0]] === BLACK).flatMap(g => g.stones);
      assert.deepEqual(wanted.map(p => nameOf(p, 9)).sort(), step.answers.map(p => nameOf(p, 9)).sort());
    } else if (step.type === 'choose') {
      assert.ok(step.options[step.right]);
      if (step.claim) { const last = step.text.includes('komi'), result = score(step.stones, 9, {komi: last ? 7.5 : 0}); assert.equal(result.winner, step.options[step.right] === 'Svart' ? BLACK : WHITE); }
    } else assert.equal(step.type, 'pass');
  }
});
test('the numbers in the lessons about counting are right', () => {
  const [, , area] = LESSONS.find(l => l.id === 'omrade').steps, komi = LESSONS.find(l => l.id === 'telling').steps[2];
  assert.deepEqual([score(area.stones, 9, {komi: 0}).black, score(area.stones, 9, {komi: 0}).white], [27, 54]); assert.match(area.after, /27 .*54/s);
  assert.deepEqual([score(komi.stones, 9).black, score(komi.stones, 9).white], [37, 51.5]); assert.match(komi.after, /51,5 mot 37/);
});
test('the ko in the lesson is a ko: White may not take back at once, and may after a move elsewhere', () => {
  const [take] = LESSONS.find(l => l.id === 'ko').steps, after = move(startState({size: 9, stones: take.stones, toMove: BLACK}), at('C5'));
  assert.equal(move(after, at('B5')).error, 'ko');
  assert.ok(!move(move(move(after, at('G2')), at('J9')), at('B5')).error);
});
