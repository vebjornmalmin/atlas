import test from 'node:test';
import assert from 'node:assert/strict';
import {PROBLEMS, TIERS} from '../src/lib/go/problems.js';
import {bestMove, outcomes, succeeds} from '../src/lib/go/solver.js';
import {BLACK, WHITE, groupsOf, move, nameOf, startState} from '../src/lib/go/rules.js';

const names = (list, size) => list.map(item => nameOf(item.point, size)).join(' ');
const right = (problem, master, extra = {}) => { const p = {...problem, ...extra}; return outcomes(p, {toMove: p.learner, master}).filter(item => succeeds(p, item.distance)); };

for (const problem of PROBLEMS) test(`problem «${problem.id}» has one right move, whoever has the ko threats`, () => {
  for (const master of [0, BLACK, WHITE]) assert.equal(names(right(problem, master), 9), nameOf(problem.answer, 9), `master ${master}`);
  if (problem.open) {
    // Read as a ladder and as a net, whichever it is: no other move may work either way.
    const ladder = right(problem, BLACK, {free: 2, deep: 60}), net = right(problem, BLACK, {free: 3, deep: 9});
    for (const item of [...ladder, ...net]) assert.equal(nameOf(item.point, 9), nameOf(problem.answer, 9));
  }
});

test('every position is legal, and the marked stones are where the text says', () => {
  assert.equal(new Set(PROBLEMS.map(p => p.id)).size, PROBLEMS.length);
  for (const problem of PROBLEMS) {
    assert.ok(groupsOf(problem.stones, 9).every(group => group.liberties.length), problem.id);
    assert.ok(problem.targets.every(p => problem.stones[p] === (problem.goal === 'ta' ? WHITE : BLACK)), problem.id);
    assert.ok(!/[{}]/.test(problem.why + problem.hint), problem.id);
    // The hint does not give the point away.
    assert.ok(!problem.hint.includes(nameOf(problem.answer, 9)), problem.id);
  }
  for (const tier of TIERS) assert.ok(PROBLEMS.filter(p => p.tier === tier.id).length >= 7);
});

test('played to the end with best play from both, every problem gives what it promises', () => {
  for (const problem of PROBLEMS) {
    let state = startState({size: 9, stones: problem.stones, toMove: BLACK}), mine = 0;
    const said = [];
    while (mine < problem.moves) {
      const reply = mine ? bestMove(problem, {stones: state.stones, toMove: BLACK}) : {point: problem.answer};
      state = move(state, reply.point); assert.ok(!state.error, `${problem.id} ${state.error}`); mine++; said.push(nameOf(reply.point, 9));
      if (problem.targets.some(p => state.stones[p] !== 3 - problem.attacker)) break;
      const answer = bestMove(problem, {stones: state.stones, toMove: WHITE, real: true});
      if (mine === problem.moves) { if (answer) assert.ok(succeeds(problem, answer.distance), problem.id); break; }
      assert.ok(answer, problem.id);
      assert.notEqual(answer.point, -1, `${problem.id}: White has nothing to answer after ${said.join(' ')}, so fewer moves are needed`);
      state = move(state, answer.point); assert.ok(!state.error); said.push(nameOf(answer.point, 9));
    }
    if (process.env.SHOW) console.log(problem.id.padEnd(18), said.join(' '));
  }
});
