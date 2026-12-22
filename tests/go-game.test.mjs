import test from 'node:test';
import assert from 'node:assert/strict';
import 'fake-indexeddb/auto';
import {openDatabase, get, put} from '../src/lib/storage.js';
import {emptyRecord, finishRun, loadRecord, mergeGames, readRecord, saveRecord} from '../src/lib/games/record.js';
import {gameChests, readWins} from '../src/lib/games/rewards.js';
import {mergeStores} from '../src/lib/safety/merge.js';
import {act, bestKey, countOf, lastChoice, newGame, noChest, question, rankOf, readResult, readRun, stateOf, statesOf, suggestLevel, summarise, winKey, winLabel, yourTurn} from '../src/lib/go/game.js';
import {LEVELS, decide, finish} from '../src/lib/go/player.js';
import {review, settle} from '../src/lib/go/judge.js';
import {createEngine} from '../src/lib/go/engine.js';
import {Stopped, createClient} from '../src/lib/go/client.js';
import {DEFAULTS, colorFor, finishLesson, finishProblem, nextLesson, nextProblem, problemRank, readChoices, readPlace, saveChoices, savePlace} from '../src/lib/go/progress.js';
import {LESSONS} from '../src/lib/go/lessons.js';
import {PROBLEMS} from '../src/lib/go/problems.js';
import {HISTORY, sourcesFor} from '../src/lib/go/history.js';
import {hintText, moveText, pointLabel, previewText, resultText} from '../src/lib/go/words.js';
import {BLACK, PASS, WHITE, isLegal, move, nameOf, pointOf, replay, score, startState} from '../src/lib/go/rules.js';
import {diagram} from './go-helpers.mjs';

const NOW = '2026-12-22T12:00:00.000Z', at = name => pointOf(name, 9);
const fresh = (more = {}) => newGame({size: 9, level: 1, seed: 'frø', now: NOW, ...more});
const copy = value => JSON.parse(JSON.stringify(value));
/** Plays points in turn, whoever is to move. */
const playOn = (run, ...names) => names.reduce((now, name) => { const point = name === 'pass' ? PASS : at(name), next = act(now, yourTurn(now) ? {type: 'play', point} : {type: 'reply', point, moves: now.moves.length}); assert.notEqual(next, now, name); return next; }, run);
const boardRun = (rows, more = {}) => { const {stones} = diagram(rows); return {stones, state: startState({size: 9, stones, toMove: BLACK}), ...more}; };

test('a game goes on turn by turn, and only the one whose turn it is can play', () => {
  let run = fresh();
  assert.ok(yourTurn(run)); assert.equal(act(run, {type: 'reply', point: 40, moves: 0}), run);
  run = act(run, {type: 'play', point: at('E5')}, '2026-12-22T12:01:00.000Z');
  assert.equal(run.moves.length, 1); assert.equal(run.updatedAt, '2026-12-22T12:01:00.000Z'); assert.match(run.resume, /motspilleren tenker/);
  assert.equal(act(run, {type: 'play', point: at('D4')}), run);
  // An answer to an older position is not used.
  assert.equal(act(run, {type: 'reply', point: at('D4'), moves: 0}), run);
  run = act(run, {type: 'reply', point: at('D4'), moves: 1}); assert.match(run.resume, /trekk 3 · din tur/);
  assert.equal(act(run, {type: 'play', point: at('D4')}), run); assert.equal(act(run, {type: 'tull'}), run);
});
test('undo goes back to the last choice, also while the opponent thinks and from the count', () => {
  let run = playOn(fresh(), 'E5', 'D4', 'C3');
  assert.equal(lastChoice(run), 2);
  run = act(run, {type: 'undo'}); assert.equal(run.moves.length, 2); assert.ok(yourTurn(run)); assert.equal(run.undos, 1);
  run = act(run, {type: 'undo'}); assert.equal(run.moves.length, 0); assert.equal(act(run, {type: 'undo'}), run);
  const counted = playOn(fresh(), 'E5', 'pass', 'pass'); assert.equal(counted.phase, 'count');
  assert.equal(act(counted, {type: 'undo'}).phase, 'play'); assert.equal(act(counted, {type: 'undo'}).moves.length, 2);
  // White with a handicap board: the learner's first move is the first of all.
  const white = newGame({size: 9, handicap: 3, level: 2, you: WHITE, seed: 'h', now: NOW});
  assert.ok(yourTurn(white)); assert.equal(lastChoice(playOn(white, 'E9', 'E8')), 0);
});
test('two passes open the count, going on needs two new passes, and one pass in between is not enough', () => {
  let run = playOn(fresh(), 'E5', 'D4', 'pass', 'pass');
  assert.equal(run.phase, 'count'); assert.equal(run.count, null); assert.equal(act(run, {type: 'play', point: at('A1')}), run);
  run = act(run, {type: 'goOn'}); assert.equal(run.phase, 'play'); assert.ok(yourTurn(run));
  run = playOn(run, 'pass'); assert.equal(run.phase, 'play');
  run = playOn(run, 'C3', 'pass', 'pass'); assert.equal(run.phase, 'count');
});

const WALL = ['..XO.XO..', '..XO.XO..', '.OXOXXO..', '..XO.XO..', '..XOXXO..', '..XO.XO..', '..XO.XOX.', '..XOXXO..', '..XO.XO..'];
/** A counted game with this position, made by putting the stones down one by one with passes between. */
function counted(rows, you = BLACK) {
  const {stones} = diagram(rows), moves = [], put = color => [...stones.keys()].filter(p => stones[p] === color), black = put(BLACK), white = put(WHITE);
  for (let i = 0; i < Math.max(black.length, white.length); i++) moves.push(black[i] ?? PASS, white[i] ?? PASS);
  moves.push(PASS, PASS);
  return readRun({...fresh({you}), moves, resumed: 0, phase: 'count', count: null});
}
test('the count: the proposal, a change that hurts, a change that helps, and what they mean for the result', () => {
  let run = counted(WALL);
  run = act(run, {type: 'proposal', dead: [at('B7'), at('H3'), at('A1')], unsure: []});
  assert.deepEqual(run.count.dead, [at('B7'), at('H3')], 'only stones can be dead');
  const start = countOf(run); assert.deepEqual([start.black, start.white, start.agreed], [39, 43.5, true]);
  assert.equal(act(run, {type: 'proposal', dead: [], unsure: []}), run, 'a second proposal does not wipe out what was changed');
  const worse = act(run, {type: 'toggle', point: at('B7')}); assert.equal(countOf(worse).agreed, true); assert.ok(countOf(worse).black < 39);
  const better = act(run, {type: 'toggle', point: at('D5')}); assert.equal(countOf(better).agreed, false); assert.ok(countOf(better).yours > 0);
  const result = summarise(better, 'count', NOW); assert.equal(result.status, 'won'); assert.equal(noChest(result), 'count'); assert.ok(rankOf(result) < 100);
  assert.deepEqual(act(better, {type: 'toggle', point: at('D1')}).count.dead, run.count.dead, 'the whole group goes back');
  assert.equal(act(run, {type: 'toggle', point: at('A1')}), run);
  assert.equal(summarise(act(counted(WALL, WHITE), {type: 'proposal', dead: [], unsure: []}), 'count', NOW).status, 'won');
});
test('which wins give a chest', () => {
  const won = summarise(fresh({level: 3}), 'opponent', NOW);
  assert.equal(noChest(won), ''); assert.equal(winKey(won), 'game:go:9:3'); assert.equal(winLabel(won), 'Go på 9×9, nivå 3'); assert.equal(bestKey(won), 'parti:9');
  assert.equal(noChest({...won, hints: 1}), 'hint'); assert.equal(noChest({...won, handicap: 2}), 'handicap'); assert.equal(noChest({...won, handicap: 2, you: WHITE}), '');
  assert.equal(noChest(summarise(fresh(), 'resigned', NOW)), 'lost'); assert.equal(noChest({...won, undos: 9}), '');
  // Making it easier on the way counts for the easiest level.
  const easier = act(act(fresh({level: 4}), {type: 'weaker'}), {type: 'weaker'}); assert.deepEqual([easier.level, easier.lowest], [2, 2]);
  assert.equal(winKey(summarise(easier, 'opponent', NOW)), 'game:go:9:2'); const lowest = fresh(); assert.equal(act(lowest, {type: 'weaker'}), lowest);
});
test('the same win is counted once, and never more than one chest a day', () => {
  let record = emptyRecord('go');
  const finishOne = (level, size, day, seed) => { const over = summarise(newGame({size, level, seed, now: day}), 'opponent', day); record = finishRun(record, {summary: over, bestKey: bestKey(over), rank: rankOf(over), best: {step: over.lowest, won: true}, win: {key: winKey(over), at: day, label: winLabel(over)}}); };
  for (let i = 0; i < 20; i++) finishOne(1, 9, NOW, `a${i}`);
  assert.equal(record.wins.length, 1); finishOne(1, 13, NOW, 'b'); finishOne(2, 9, NOW, 'c');
  assert.equal(record.wins.length, 3); assert.equal(gameChests(record.wins, new Date(NOW)).length, 1);
  assert.equal(record.best['parti:9'].cleared, 2); assert.equal(suggestLevel(record, 9), 3); assert.equal(suggestLevel(record, 13), 2); assert.equal(suggestLevel(emptyRecord('go'), 9), 1);
  for (let i = 0; i < 3; i++) { const over = summarise(fresh({level: 3, seed: `t${i}`}), 'resigned', NOW); record = finishRun(record, {summary: over, bestKey: bestKey(over), rank: rankOf(over)}); }
  assert.equal(suggestLevel(record, 9), 2, 'three losses in a row on a level: one easier'); assert.equal(record.best['parti:9'].cleared, 2);
});

// ---------- Saving ----------
test('a game read back in every state goes on in the same way', () => {
  const states = [fresh(), fresh({you: WHITE}), playOn(fresh(), 'E5'), playOn(fresh(), 'E5', 'D4'), playOn(fresh(), 'E5', 'pass'), playOn(fresh(), 'E5', 'pass', 'pass'),
    act(playOn(fresh(), 'E5', 'pass', 'pass'), {type: 'proposal', dead: [], unsure: [at('E5')]}), act(playOn(fresh(), 'E5', 'pass', 'pass'), {type: 'goOn'}), newGame({size: 13, handicap: 9, level: 7, you: BLACK, seed: 's', now: NOW}), act(fresh(), {type: 'hint'})];
  for (const run of states) { const back = readRun(copy(run)); assert.deepEqual(copy(back), copy(run)); assert.deepEqual(question(back, 'move'), question(run, 'move')); assert.deepEqual([...stateOf(back).stones], [...stateOf(run).stones]); }
});
test('damaged games are refused, and never throw', () => {
  const good = copy(playOn(fresh(), 'E5', 'D4'));
  const broken = [null, 5, 'x', [], {}, {...good, version: 2}, {...good, id: ''}, {...good, size: 19}, {...good, size: '9'}, {...good, you: 3}, {...good, moves: null}, {...good, moves: [40, 40]}, {...good, moves: [40, 'a']}, {...good, moves: [40, null]}, {...good, moves: [999]}, {...good, moves: [40, -2]}, {...good, level: 9}, {...good, lowest: null}, {...good, handicap: 1}, {...good, handicap: 99}, {...good, komi: 0}, {...good, phase: 'slutt'}, {...good, phase: 'count'}, {...good, updatedAt: 'tull'}];
  for (const saved of broken) assert.equal(readRun(copy(saved ?? null)), null, JSON.stringify(saved));
  // Small things are mended instead: a missing proposal is asked for again, and a strange count of hints costs the chest.
  assert.equal(readRun({...copy(counted(WALL)), count: {dead: [0], proposal: [], unsure: []}}).count, null);
  assert.equal(readRun({...good, hints: 'mange'}).hints, 1); assert.equal(readRun({...good, resumed: 999}).resumed, 0);
  const {record, lost} = readRecord({id: 'game:go', version: 1, run: {...good, moves: [1, 1]}, best: {'leksjon:ko': {rank: 1}}, wins: [{key: 'game:go:9:1', at: NOW, label: ''}]}, 'go', readRun);
  assert.deepEqual([record.run, lost, record.wins.length, Boolean(record.best['leksjon:ko'])], [null, true, 1, true]);
  for (const saved of [null, {}, {size: 9, you: 1, moves: [1, 1], status: 'won'}, {size: 9, you: 1, moves: [], status: 'x'}]) assert.equal(readResult(saved), null);
});
test('the record goes through the database, and the win is found by the chests', async () => {
  const db = await openDatabase('go-post'), run = playOn(fresh(), 'E5', 'D4');
  await saveRecord(db, {...emptyRecord('go'), run}); assert.equal((await loadRecord(db, 'go', readRun)).record.run.moves.length, 2);
  const over = summarise(run, 'opponent', NOW), record = finishRun((await loadRecord(db, 'go', readRun)).record, {summary: over, bestKey: bestKey(over), rank: rankOf(over), best: {step: 1, won: true}, win: {key: winKey(over), at: NOW, label: winLabel(over)}});
  await saveRecord(db, record); assert.deepEqual((await readWins(db)).map(win => win.key), ['game:go:9:1']);
  assert.ok(readResult((await get(db, 'settings', 'game:go')).finished[0])); db.close();
});
test('two phones: lessons, problems, wins and choices from both, and the game played last', () => {
  const day = n => `2026-12-${n}T10:00:00.000Z`;
  let mine = saveChoices(finishProblem(finishLesson(emptyRecord('go'), 'ko'), 'nett', false), {...DEFAULTS, size: 9}, 1000), theirs = saveChoices(finishProblem(finishLesson(emptyRecord('go'), 'atari'), 'nett', true), {...DEFAULTS, size: 13}, 2000);
  mine = {...mine, run: {...fresh({seed: 'min'}), updatedAt: day(20)}, updatedAt: day(20)}; theirs = {...theirs, run: {...fresh({seed: 'deres'}), updatedAt: day(21)}, updatedAt: day(21)};
  const merged = mergeGames(copy(mine), copy(theirs));
  assert.equal(merged.run.id, 'go:deres'); assert.ok(merged.best['leksjon:ko'] && merged.best['leksjon:atari']); assert.equal(problemRank(merged, 'nett'), 2); assert.equal(readChoices(merged).size, 13);
  const stores = settings => ({settings, reviews: [], states: [], sessions: [], logs: []});
  const whole = mergeStores(stores([copy(mine)]), stores([copy({...theirs, finished: [{...summarise(fresh({seed: 'min'}), 'resigned', day(21))}]})])).settings[0];
  assert.equal(whole.run.id, 'go:deres'); assert.ok(readRun(whole.run));
});
test('lessons, problems, choices and the place', () => {
  let record = emptyRecord('go');
  assert.equal(nextLesson(record).id, LESSONS[0].id); record = finishLesson(record, LESSONS[0].id); assert.equal(nextLesson(record).id, LESSONS[1].id); assert.equal(finishLesson(record, LESSONS[0].id), record);
  record = finishProblem(record, 'fang', true); assert.equal(finishProblem(record, 'fang', false), record); assert.equal(nextProblem(record).id, PROBLEMS[1].id);
  for (const item of PROBLEMS) record = finishProblem(record, item.id, true);
  assert.equal(nextProblem(record), null);
  assert.deepEqual(readChoices(emptyRecord('go')), DEFAULTS);
  assert.deepEqual(readChoices({best: {valg: {rank: 1, size: 7, handicap: 40, level: 99, you: 'rosa', help: 'ja', direct: 1}}}), {...DEFAULTS, handicap: 5});
  assert.equal(colorFor({you: 'bytt'}, {finished: [{you: BLACK}]}), WHITE); assert.equal(colorFor({you: 'bytt'}, {finished: []}), BLACK);
  const map = new Map(), storage = {getItem: key => map.get(key) ?? null, setItem: (key, value) => map.set(key, value), removeItem: key => map.delete(key)};
  savePlace(storage, {screen: 'lesson', id: 'ko', step: 99}); assert.deepEqual(readPlace(storage), {screen: 'lesson', id: 'ko', step: LESSONS.find(l => l.id === 'ko').steps.length - 1});
  savePlace(storage, {screen: 'problem', id: 'borte'}); assert.equal(readPlace(storage), null); map.set('atlas-go-place', '{'); assert.equal(readPlace(storage), null); savePlace(storage, null); assert.equal(map.size, 0);
});

// ---------- The opponent ----------
test('every level gives a legal move on both boards, and the same one when it is asked again', () => {
  for (const size of [9, 13]) for (const {id} of LEVELS) {
    const run = act(newGame({size, level: id, you: BLACK, seed: `n${id}`, now: NOW}), {type: 'play', point: Math.floor(size * size / 2)}), state = stateOf(run), level = {...LEVELS[id - 1], games: {9: Math.min(400, LEVELS[id - 1].games[9]), 13: Math.min(200, LEVELS[id - 1].games[13])}};
    const ask = () => finish(decide(state, {level, komi: run.komi, seed: question(run).seed})), first = ask();
    assert.ok(isLegal(state, first.point)); assert.deepEqual(ask(), first);
  }
});
test('it never plays a move the rules forbid because the board would repeat', () => {
  const {stones} = diagram(['.........', '.........', '.........', '..XO.....', '.X.XO....', '..XO.....', '.........', '.........', '.........']);
  // Black has just taken in the ko at D5 from the other side: build it by playing.
  let state = startState({size: 9, stones: Uint8Array.from(stones, (c, p) => p === at('D5') ? 0 : p === at('C5') ? WHITE : c), toMove: BLACK});
  state = move(state, at('D5')); assert.deepEqual(state.taken, [at('C5')]); assert.equal(move(state, at('C5')).error, 'ko');
  for (let seed = 1; seed < 25; seed++) assert.notEqual(finish(decide(state, {level: 1 + seed % 3, komi: 7.5, seed})).point, at('C5'));
});
test('it takes a group in atari, and saves its own', () => {
  const long = diagram(['.........', '.........', '......OO.', '.XXXXXX..', 'XOOOOOO..', '.XXXXXX..', '......OO.', '.........', '.........']).stones;
  for (const toMove of [BLACK, WHITE]) for (const seed of [1, 2, 3]) assert.equal(nameOf(finish(decide(startState({size: 9, stones: long, toMove}), {level: 5, komi: 7.5, seed})).point, 9), 'H5');
});
test('it passes when nothing is left to win, plays the last point worth something, and does not pass early', () => {
  const settled = diagram(['.XXXO.OO.', '.XXXO.OO.', '.XXXO.OO.', '.XXXO.OO.', 'XXXXOOOO.', '.XXXO.OO.', '.XXXO.OO.', '.XXXO.OO.', '.XXXO.OO.']).stones, level = 4;
  for (const toMove of [BLACK, WHITE]) assert.equal(finish(decide({...startState({size: 9, stones: settled, toMove}), last: PASS}, {level, komi: 7.5, seed: 9})).point, PASS);
  const open = diagram(['.XXXO.OO.', '.XXXO.OO.', '.XXXO.OO.', '.XXXO.OO.', 'XXXX.OOO.', '.XXXO.OO.', '.XXXO.OO.', '.XXXO.OO.', '.XXXO.OO.']).stones;
  for (const toMove of [BLACK, WHITE]) for (const id of [1, 4]) assert.equal(nameOf(finish(decide({...startState({size: 9, stones: open, toMove}), last: PASS}, {level: id, komi: 7.5, seed: 9})).point, 9), 'E5');
  assert.notEqual(finish(decide({...startState({size: 9}), last: PASS, toMove: WHITE}, {level: 1, komi: 7.5, seed: 1})).point, PASS);
});
test('the proposal finds dead stones, keeps two eyes and a seki, and says when a group is not settled', () => {
  const judge = rows => finish(settle(boardRun(rows).state, {komi: 7.5}));
  assert.deepEqual(judge(WALL).dead, [at('B7'), at('H3')]); assert.deepEqual(judge(WALL).unsure, []);
  const eyes = judge(['.X.XO....', 'XXXXO....', 'OOOOO....', '.........', '.........', '.........', '.........', '.........', '.........']); assert.deepEqual([eyes.dead, eyes.unsure], [[], []]);
  const seki = judge(['OX.OX....', 'OXOOX....', 'OX.OX....', 'OXXOX....', 'OOOXX....', '.OOXX....', 'OOOX.....', '.OOX.....', 'OOXX.....']); assert.deepEqual([seki.dead, seki.unsure], [[], []]);
  // Three points in a row with nobody in the middle: it depends on who plays first.
  const open = judge(['.........', '.........', '.........', '.........', '.........', '.........', 'XXXXX....', 'OOOOX....', '...OX....']); assert.ok(open.unsure.includes(at('A2'))); assert.deepEqual(open.dead, []);
});
test('the review finds the move that lost a large group', () => {
  // Black leaves ten stones in atari and plays far away; White takes them.
  const moves = ['E5', 'E6', 'D6', 'D7', 'D5', 'F5', 'C6', 'F4', 'C7', 'C8', 'E4', 'F3', 'B8', 'E3', 'D4', 'D3', 'B7', 'C4', 'J1', 'C5', 'J9', 'B6', 'G8', 'B5'].map(at), states = replay({size: 9, moves});
  assert.ok(states); const seen = finish(review(states, {komi: 7.5, games: 200, deep: 800}));
  assert.equal(seen.lead.length, moves.length + 1); assert.ok(seen.turns.length <= 3); assert.ok(seen.turns.every(item => item.points >= 3 && item.better !== moves[item.at - 1]));
  assert.ok(seen.turns.some(item => [9, 11, 13, 15, 17, 19, 21, 23].includes(item.at)), JSON.stringify(seen.turns));
});

// ---------- The worker ----------
const ticks = () => { let time = 0; return {now: () => time += 10, pause: () => new Promise(done => setImmediate(done))}; };
test('the worker answers each kind of question, reports progress, and says when it cannot', async () => {
  const out = [], engine = createEngine(message => out.push(message), ticks()), run = playOn(fresh({level: 4}), 'E5');
  await engine.handle({...question(run, 'move'), id: 1}); assert.equal(out.at(-1).type, 'answer'); assert.equal(out.at(-1).id, 1); assert.ok(isLegal(stateOf(run), out.at(-1).point));
  await engine.handle({...question(playOn(run, 'D4'), 'hint'), id: 2, level: 1}); assert.equal(out.at(-1).id, 2);
  await engine.handle({...question(playOn(run, 'pass', 'pass'), 'count'), id: 3}); assert.ok(Array.isArray(out.at(-1).dead)); assert.equal(out.at(-1).own.length, 81); assert.ok(structuredClone(out.at(-1)));
  await engine.handle({...question(playOn(run, 'D4', 'C3'), 'review'), id: 4}); assert.equal(out.at(-1).lead.length, 4); 
  for (const wrong of [{id: 5}, {id: 5, type: 'move', game: {size: 9, moves: [1, 1]}}, {id: 5, type: 'tull', game: {size: 9, handicap: 0, komi: 7.5, moves: []}}]) { await engine.handle(wrong); assert.equal(out.at(-1).type, 'failed'); }
});
test('a new question or a stop ends the one before, without an answer', async () => {
  const out = [], engine = createEngine(message => out.push(message), ticks()), run = playOn(fresh({level: 7}), 'E5');
  const first = engine.handle({...question(run, 'move'), id: 1}), second = engine.handle({...question({...run, level: 1}, 'move'), id: 2}); await Promise.all([first, second]);
  assert.deepEqual(out.filter(item => item.type === 'answer').map(item => item.id), [2]);
  const third = engine.handle({...question(run, 'move'), id: 3}); engine.handle({type: 'stop'}); await third; assert.ok(!out.some(item => item.id === 3 && item.type === 'answer'));
});
/** A worker that does what the test says. */
function fake(answers) {
  const made = [], timers = new Set();
  return {made, tick: n => { for (let i = 0; i < n; i++) for (const work of [...timers]) work(); }, options: {every: work => { timers.add(work); return work; }, clear: work => timers.delete(work)}, timers,
    make: () => { const worker = {sent: [], gone: false, postMessage(message) { this.sent.push(message); answers(message, this, made.length); }, terminate() { this.gone = true; }}; made.push(worker); return worker; }};
}
test('late answers are thrown away, and a new question replaces the old', async () => {
  const world = fake(() => {}), client = createClient(world.make, world.options), first = client.ask({type: 'move'}), second = client.ask({type: 'hint'});
  await assert.rejects(first, Stopped); const [worker] = world.made;
  worker.onmessage({data: {id: 1, type: 'answer', point: 1}}); worker.onmessage({data: {id: 2, type: 'answer', point: 2}});
  assert.equal((await second).point, 2); assert.equal(world.timers.size, 0); worker.onmessage({data: {id: 2, type: 'answer', point: 3}});
  const third = client.ask({type: 'move'}); client.stop(); await assert.rejects(third, Stopped); assert.equal(worker.sent.at(-1).type, 'stop');
  client.close(); assert.ok(worker.gone);
});
test('a worker that dies or falls silent is replaced once and asked again, and then the learner is told', async () => {
  const dying = fake((message, worker, n) => { if (message.type !== 'stop') queueMicrotask(() => n === 1 ? worker.onerror({}) : worker.onmessage({data: {id: message.id, type: 'answer', point: 7}})); });
  assert.equal((await createClient(dying.make, dying.options).ask({type: 'move'})).point, 7); assert.equal(dying.made.length, 2); assert.ok(dying.made[0].gone);
  const silent = fake(() => {}), client = createClient(silent.make, silent.options), asked = client.ask({type: 'move'}); let said = '';
  asked.catch(failure => { said = failure.message; });
  silent.tick(20); assert.equal(silent.made.length, 1); silent.made[0].onmessage({data: {id: 1, type: 'progress', done: 0, total: 0}}); silent.tick(20); assert.equal(silent.made.length, 1, 'a sign of life starts the wait again');
  silent.tick(1); assert.equal(silent.made.length, 2); silent.tick(21); await new Promise(done => setImmediate(done)); assert.equal(said, 'No answer');
  const never = createClient(() => { throw new Error('ingen worker'); }, silent.options); await assert.rejects(never.ask({type: 'move'}), /ingen worker/);
});
test('a whole game against the opponent ends with a count both can use', async () => {
  let run = newGame({size: 9, level: 1, you: BLACK, seed: 'helt', now: NOW});
  for (let n = 0; run.phase === 'play' && n < 300; n++) { const reply = finish(decide(stateOf(run), {level: yourTurn(run) ? 3 : 1, komi: run.komi, seed: question(run).seed})); run = act(run, yourTurn(run) ? {type: 'play', point: reply.point} : {type: 'reply', point: reply.point, moves: run.moves.length}); run = readRun(copy(run)); assert.ok(run); }
  assert.equal(run.phase, 'count'); run = act(run, {type: 'proposal', ...finish(settle(stateOf(run), {komi: run.komi}))});
  const over = summarise(run, 'count', NOW); assert.ok(over.agreed); assert.equal(over.margin, Math.abs(score(stateOf(run).stones, 9, {dead: over.dead, komi: 7.5}).margin)); assert.match(resultText(over), /vant med \d+(,5)? poeng/); assert.equal(statesOf(over).length, run.moves.length + 1);
});

test('the words: labels, previews and hints say what the board shows', () => {
  const state = startState({size: 9, stones: diagram(['.........', '.........', '.........', '....X....', '...XO....', '....X....', '.........', '.........', '.........']).stones, toMove: BLACK});
  assert.equal(pointLabel(state.stones, 9, at('E5')), 'E5, hvit, 1 frihet'); assert.equal(pointLabel(state.stones, 9, at('A1'), {chosen: 0}), 'A1, ledig');
  assert.equal(pointLabel(state.stones, 9, at('A1'), {owner: Array(81).fill(BLACK)}), 'A1, ledig, svart sitt område');
  assert.equal(previewText(state, at('F5')), 'Fanger 1 stein. Steinen får 4 friheter.'); assert.equal(hintText(state, at('F5')), 'F5 fanger 1 stein.'); assert.match(hintText(state, PASS), /passe/);
  assert.equal(moveText(move(state, at('F5')), 'Du'), 'Du spilte F5 og fanget 1 stein.'); assert.equal(moveText(move(state, PASS), 'Motspilleren'), 'Motspilleren passer.');
});
test('the history has a source for every part', () => { for (const part of HISTORY) { assert.ok(part.text.length && sourcesFor(part.sources).every(source => source?.url.startsWith('https://'))); } });
