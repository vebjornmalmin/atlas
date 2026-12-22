import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import 'fake-indexeddb/auto';
import {fsrs} from 'ts-fsrs';
import {attachKnowledge, schedulingKey} from '../src/lib/knowledge-model.js';
import {factKey} from '../src/lib/journey.js';
import {hydrateCard, scheduleReview} from '../src/lib/learning.js';
import {knownNameSet} from '../src/lib/progression.js';
import {openDatabase, exportDatabase, get, put, recordReview, all, validateBackup} from '../src/lib/storage.js';
import {sortRecords} from '../src/lib/safety/records.js';
import {mergeStores} from '../src/lib/safety/merge.js';
import {openQuestions} from '../src/lib/leksikon/guard.js';
import {readUiState, saveUiState} from '../src/lib/ui-state.js';
import {countsAsReview, givenAnswer, hooksFor, seenLately, SEEN_HOURS} from '../src/lib/hukommelse/rule.js';
import {recallAfter, traceMemory, factMemory, memoryCurve, calibration, estimate, CALIBRATION_MIN} from '../src/lib/hukommelse/model.js';
import {analyse, createLookup, rescueRound, thingOf, SLIP, RESCUE_SIZE, TRAINABLE} from '../src/lib/hukommelse/analysis.js';
import {advance, buildExercise, canContinue, createWorkshop, otherAngle, resultOf, stageOf} from '../src/lib/hukommelse/exercises.js';
import {emptyRecord, endRun, liveHooks, mergeRecords, noteSeen, readRecord, saveRun, setHook, LIMITS} from '../src/lib/hukommelse/record.js';
import {changeRecord} from '../src/lib/hukommelse/store.js';
import {fitLine, headline, mixLine, mixTitle, todayLine} from '../src/lib/hukommelse/wording.js';

const data = JSON.parse(fs.readFileSync(new URL('../public/knowledge/foundation.json', import.meta.url)));
const maps = ['world', 'norway'].map(id => JSON.parse(fs.readFileSync(new URL(`../public/maps/${id}.json`, import.meta.url))));
const places = maps.flatMap(dataset => dataset.regions.slice(0, 40).flatMap(region => ['map', 'outline'].map(mode => ({id: `${mode}:${dataset.id}:${region.id}`, mode, datasetId: dataset.id, regionId: region.id, answer: region.label, prompt: `Finn ${region.label} på kartet.`, collectionIds: [dataset.id], acceptedAnswers: [], explanation: '', sourceIds: []}))));
const core = attachKnowledge(data.targets.filter(target => target.unitId), data), targets = [...core, ...attachKnowledge(places, data)];
const knownNames = knownNameSet(data), workshop = createWorkshop({data, targets, maps, knownNames});
const DAY = 86400000, HOUR = 3600000, NOW = new Date('2026-06-15T12:00:00.000Z');
const card = id => targets.find(target => target.id === id);
const byAnswer = answer => core.find(target => target.mode === 'recall' && target.answerFormat === 'short' && target.answer === answer);
const recalls = core.filter(target => target.mode === 'recall' && target.answerFormat === 'short');

/** A phone that answers cards the way the app does, so the history has the same shape as a real one. */
function phone() {
  const states = new Map(), reviews = [];
  let quiz = 0;
  return {
    reviews, get states() { return [...states.values()]; },
    answer(target, daysAgo, {right = true, given = '', practice = false, session = `s${++quiz}`, retry = false, hint = false, extra = {}} = {}) {
      const at = new Date(NOW.getTime() - daysAgo * DAY), key = schedulingKey(target), rating = right ? hint ? 2 : 3 : 1, result = scheduleReview(key, states.get(key) || null, rating, at);
      if (!practice) states.set(key, result.card);
      reviews.push({id: `${session}:${reviews.length}`, targetId: target.id, timestamp: at.toISOString(), rating, mode: target.mode, correct: right, usedHint: hint, learnedFirst: false, schedulerId: key, factId: factKey(target), sessionRetry: retry, ...(practice ? {practice: true, log: null} : {log: result.log}), ...(given ? {given} : {}), ...extra});
    }
  };
}
const look = (history, extra = {}) => analyse({targets, states: history.states, reviews: history.reviews, curriculum: data.curriculum, knownNames, now: NOW, ...extra});
const runOf = (kind, row) => ({id: 'run-1', kind, key: row.key, ...(kind === 'pair' ? {a: row.a, b: row.b, asked: row.asked.map(target => target.id)} : {asked: [row.target.id]}), step: 0, answers: [], thought: '', updatedAt: NOW.toISOString()});

test('the chance of remembering is the one the repetition plan uses', () => {
  const plan = fsrs({request_retention: 0.9, enable_fuzz: false, enable_short_term: false});
  let state = null, at = NOW;
  for (const [rating, days] of [[3, 1], [3, 8], [1, 1], [3, 12]]) {
    state = scheduleReview('x', state, rating, at).card;
    for (const passed of [0, 1, 7, 40, 400]) assert.ok(Math.abs(recallAfter(passed, state.stability) - plan.get_retrievability(hydrateCard(state), new Date(at.getTime() + passed * DAY), false)) < 1e-6);
    at = new Date(at.getTime() + days * DAY);
  }
  assert.ok(Math.abs(recallAfter(10, 10) - 0.9) < 1e-9);
  assert.equal(recallAfter(5, 0), 0);
  assert.equal(recallAfter(-3, 5), 1, 'a clock set back does not give more than certainty');
});

test('how settled a card was after each answer is read from the history, and worked out again when it is missing', () => {
  const history = phone(), target = recalls[0];
  for (const ago of [60, 59, 50, 30]) history.answer(target, ago);
  const events = [...traceMemory(targets, history.states, history.reviews).values()][0].events;
  assert.deepEqual(events.map(event => event.stability), [...history.reviews.slice(1).map(review => review.log.stability), history.states[0].stability]);
  const bare = history.reviews.map(({log, ...review}) => review), again = [...traceMemory(targets, [], bare).values()][0].events;
  again.forEach((event, i) => assert.ok(Math.abs(event.stability - events[i].stability) < 1e-6));
  // The plan without its answers still counts as one card.
  assert.equal(factMemory(traceMemory(targets, history.states, [])).length, 1);
});

test('the number is the sum of the chances, and the curve ends where the number is', () => {
  const history = phone();
  recalls.slice(0, 30).forEach((target, i) => { history.answer(target, 40 - i); history.answer(target, 20 - i / 2); });
  const facts = factMemory(traceMemory(targets, history.states, history.reviews)), total = estimate(facts, NOW.getTime()), curve = memoryCurve(facts, NOW.getTime());
  const expected = history.states.reduce((sum, state) => sum + recallAfter((NOW - new Date(state.last_review)) / DAY, state.stability), 0);
  assert.equal(total.met, 30);
  assert.ok(Math.abs(total.held - expected) < 1e-9);
  assert.ok(total.low <= total.held && total.held <= total.high && total.high <= 30);
  const now = curve.find(point => point.at === NOW.getTime());
  assert.ok(Math.abs(now.held - total.held) < 1e-9 && now.met === 30);
  assert.ok(curve.filter(point => point.ahead).every((point, i, rows) => !i || point.held < rows[i - 1].held), 'without repetition it only goes down');
  assert.ok(curve.every(point => point.held <= point.met + 1e-9));
  assert.deepEqual(memoryCurve(facts, NOW.getTime() - 39.5 * DAY), [], 'no curve the first week');
});

test('0 and 20 answers say what is missing and invent nothing', () => {
  const none = look(phone());
  assert.deepEqual([none.mixUps, none.stuck, none.slipping, none.soon, none.curve, none.subjects], [[], [], [], [], [], []]);
  assert.equal(headline(none).ready, false);
  assert.equal(none.fit.ready, false);
  assert.equal(todayLine(none, {done: true}), null);
  const few = phone();
  recalls.slice(0, 15).forEach((target, i) => few.answer(target, 3, {right: i % 3 > 0, given: i % 3 ? '' : 'husker ikke'}));
  recalls.slice(0, 5).forEach(target => few.answer(target, 1));
  const result = look(few);
  assert.equal(headline(result).ready, false);
  assert.match(headline(result).text, /15 kort/);
  assert.deepEqual([result.mixUps, result.stuck, result.curve], [[], [], []]);
  assert.match(fitLine(result.fit), /Nå er det 5\./);
});

const pairOf = () => { const unit = data.curriculum.units.map(({id}) => recalls.filter(target => target.unitId === id)).find(rows => rows.length >= 4); return unit; };

test('a mix-up is found from either side, counted once for each quiz, and named by what was answered', () => {
  const [a, b, c] = pairOf(), history = phone();
  history.answer(a, 20, {right: false, given: b.answer});
  history.answer(a, 20, {right: false, given: b.answer, session: 's1', retry: true});
  history.answer(b, 10, {right: false, given: `  ${a.answer.toUpperCase()} `});
  history.answer(c, 9, {right: false, given: a.answer});
  history.answer(c, 8, {right: false, given: 'noe helt annet qqq'});
  const {mixUps} = look(history);
  assert.equal(mixUps.length, 2);
  const [pair, single] = mixUps;
  assert.deepEqual([pair.times, pair.aToB, pair.bToA, pair.both, pair.pattern], [2, 1, 1, true, true]);
  assert.deepEqual(new Set([pair.a.label, pair.b.label]), new Set([a.answer, b.answer]));
  assert.equal(mixLine(pair), 'Byttet om to ganger, begge veier.');
  assert.deepEqual([single.times, single.pattern], [1, false], 'once is not a pattern');
});

test('a spelling slip still names the other thing, and a year only counts within its topic', () => {
  const history = phone(), jesus = byAnswer('Christian Michelsen') || recalls.find(target => target.answer.length > 12 && recalls.some(other => other.unitId === target.unitId && other !== target));
  const asked = recalls.find(target => target.unitId === jesus.unitId && target !== jesus);
  history.answer(asked, 5, {right: false, given: `${jesus.answer.slice(0, 6)}${jesus.answer.slice(7)}`});
  assert.equal(look(history).mixUps[0]?.key, [thingOf(asked), thingOf(jesus)].sort().join('|'));
  const years = core.filter(target => target.answerFormat === 'year'), first = years[0], elsewhere = years.find(target => target.unitId !== first.unitId && target.answer !== first.answer);
  const other = phone();
  other.answer(first, 5, {right: false, given: elsewhere.answer});
  assert.deepEqual(look(other).mixUps, []);
});

test('a tempting wrong choice is told as one, not as two things that are mixed up', () => {
  const target = core.find(item => item.mode === 'recognition' && createLookup(targets).cardsFor(`svar:${item.options[1].toLowerCase()}`).length === 0 && item.answer !== item.options[1] && item.options[1].length > 25), history = phone();
  history.answer(target, 9, {right: false, given: target.options[1]});
  history.answer(target, 4, {right: false, given: target.options[1]});
  const [pair] = look(history).mixUps;
  assert.deepEqual([pair.both, pair.times], [false, 2]);
  assert.equal(mixTitle(pair), target.prompt);
  assert.ok(!`${mixTitle(pair)} ${mixLine(pair)}`.includes(target.answer), 'the list does not give the answer away');
  const exercise = buildExercise(runOf('pair', pair), workshop);
  assert.ok(exercise.clues.length && exercise.clues.every(clue => clue.side === 'a'));
});

test('places tapped on the map and swapped lines are mix-ups too', () => {
  const one = card(`map:world:${maps[0].regions[0].id}`), two = maps[0].regions[1], history = phone();
  const kept = givenAnswer(one, {correct: false, region: two});
  assert.deepEqual(kept, {given: two.label, givenId: two.id});
  history.answer(one, 5, {right: false, extra: kept});
  history.answer(card(`outline:world:${two.id}`), 4, {right: false, given: one.answer});
  const match = core.find(target => target.mode === 'matching' && target.pairs.length >= 3), [p, q, r] = match.pairs;
  const lines = givenAnswer(match, {correct: false, draft: {[p.id]: q.id, [q.id]: p.id, [r.id]: r.id}});
  assert.deepEqual(lines, {givenPairs: [[p.id, q.id], [q.id, p.id]]});
  history.answer(match, 3, {right: false, extra: lines});
  const {mixUps} = look(history), place = mixUps.find(pair => pair.key.startsWith('sted:')), swap = mixUps.find(pair => pair.key.startsWith('par:'));
  assert.deepEqual([place.times, swap.times], [2, 1]);
  assert.deepEqual(new Set([place.a.label, place.b.label]), new Set([one.answer, two.label]));
  const map = buildExercise(runOf('pair', place), workshop);
  assert.equal(map.clues.length, 4);
  assert.ok(map.clues.every(clue => clue.region === (clue.side === 'a' ? map.regions[0] : map.regions[1])));
  const sorted = buildExercise(runOf('pair', swap), workshop);
  for (const clue of sorted.clues) assert.equal(match.pairs.find(pair => pair.label === sorted[clue.side].label).answer, clue.text);
});

test('a mix-up leaves the list after two later right answers without help, but not after answers with the solution near', () => {
  const [a, b] = pairOf(), make = extra => { const history = phone(); history.answer(a, 20, {right: false, given: b.answer}); history.answer(a, 15, {right: false, given: b.answer}); history.answer(a, 14, extra); history.answer(a, 5, extra); return look(history).mixUps.length; };
  assert.equal(make({}), 0);
  assert.equal(make({hint: true}), 1);
  assert.equal(make({extra: {nearAnswer: true}}), 1);
});

test('a card that does not stick needs misses on several days, and leaves the list when it sticks', () => {
  const target = recalls[5], history = phone();
  for (const ago of [30, 25]) history.answer(target, ago, {right: false});
  history.answer(target, 25, {right: false, retry: true, practice: true});
  history.answer(target, 24.9, {right: false, practice: true});
  assert.deepEqual(look(history).stuck, [], 'three misses on two days are not enough');
  history.answer(target, 20, {right: true});
  history.answer(target, 10, {right: false});
  const [row] = look(history).stuck;
  assert.deepEqual([row.target.id, row.misses, row.asked, row.days], [target.id, 4, 5, 3]);
  history.answer(target, 5);
  assert.equal(look(history).stuck.length, 1, 'one right answer is not enough');
  history.answer(target, 2);
  assert.deepEqual(look(history).stuck, []);
});

test('cards about to slip are due and below four in five, lowest first, and the round gives no answer away', () => {
  const history = phone();
  recalls.slice(0, 40).forEach((target, i) => history.answer(target, 5 + i * 3));
  const result = look(history), {slipping, soon} = result;
  assert.ok(slipping.length > 10 && soon.length > 0);
  assert.ok(slipping.every((row, i) => row.chance < SLIP && row.due <= NOW.getTime() && (!i || slipping[i - 1].chance <= row.chance)));
  assert.ok(soon.every(row => row.chance >= SLIP));
  const round = rescueRound(slipping), seen = new Set(round.map(factKey));
  assert.ok(round.length <= RESCUE_SIZE && round.length === new Set(round.map(target => target.id)).size);
  assert.ok(rescueRound(slipping, seen).every(target => !seen.has(factKey(target))));
  assert.equal(result.recent.size, 0);
  history.answer(slipping[0].target, 0.1, {practice: true});
  assert.ok(!rescueRound(look(history).slipping, look(history).recent).includes(slipping[0].target), 'its answer was on the screen today');
  assert.match(todayLine(result, {done: true}).text, /^\d+ kort er i ferd med å glippe\.$/);
});

test('the estimate is checked against the answers, and says which way it misses', () => {
  const make = share => { const history = phone(); recalls.slice(0, 120).forEach((target, i) => { history.answer(target, 30); history.answer(target, 20, {right: (i * 37 % 100) / 100 < share}); }); return look(history); };
  const first = make(1).fit;
  assert.ok(first.ready && first.n === 120 && first.n >= CALIBRATION_MIN);
  assert.equal(make(first.believed).fit.verdict, 'hits');
  const low = make(0.5);
  assert.equal(low.fit.verdict, 'high');
  assert.ok(low.total.low < make(first.believed).total.low, 'a miss that is measured makes the span wider');
  assert.match(fitLine(low.fit), /husker altså mindre/);
  assert.equal(low.fit.bins.reduce((sum, bin) => sum + bin.n, 0), 120);
  // The same day says nothing about the model, and explanations are assessed by the learner.
  const history = phone(), explain = core.find(target => target.answerFormat === 'explanation');
  history.answer(recalls[0], 3); history.answer(recalls[0], 2.9); history.answer(explain, 9); history.answer(explain, 3);
  assert.equal(calibration(traceMemory(targets, history.states, history.reviews)).n, 0);
});

test('an answer moves the plan once, and only when it was fetched from memory', () => {
  const target = recalls[0], state = scheduleReview('x', null, 3, new Date(NOW - 5 * DAY)).card, rule = extra => countsAsReview({state, now: NOW, ...extra});
  assert.equal(countsAsReview({state: null, seen: true, rescue: true}), true, 'the first answer starts the plan');
  assert.equal(rule({}), true);
  assert.equal(rule({usedHint: true}), true, 'an ordinary quiz is as before');
  assert.equal(rule({rescue: true}), true);
  assert.equal(rule({rescue: true, usedHint: true}), false);
  assert.equal(rule({rescue: true, learnedFirst: true}), false);
  assert.equal(rule({seen: true}), false);
  const after = scheduleReview('x', state, 3, NOW).card;
  assert.equal(countsAsReview({state: after, now: new Date(+NOW + HOUR)}), false, 'never twice the same day');
  assert.equal(countsAsReview({state: after, rescue: true, now: new Date(+NOW + 2 * DAY)}), false, 'not due yet');
  assert.ok(new Date(after.due) > new Date(state.due));
  const record = noteSeen(emptyRecord(), [factKey(target)], NOW);
  assert.equal(seenLately(record, target, new Date(+NOW + (SEEN_HOURS - 1) * HOUR)), true);
  assert.equal(seenLately(record, target, new Date(+NOW + (SEEN_HOURS + 1) * HOUR)), false);
  assert.equal(seenLately(record, recalls[1], NOW), false);
  for (const damaged of [null, {}, {seen: 'x'}, {seen: [null, {}, {key: factKey(target), at: 'x'}]}]) assert.equal(seenLately(damaged, target, NOW), false);
});

test('a due card can be answered in time: no due card is held back by the twelve hours', () => {
  let state = null, at = NOW;
  for (const rating of [3, 1, 1, 2, 3, 4, 1]) { state = scheduleReview('x', state, rating, at).card; assert.ok(new Date(state.due) - at >= SEEN_HOURS * HOUR); at = new Date(state.due); assert.equal(countsAsReview({state, rescue: true, now: at}), true); }
});

test('training writes only its own record: answers and plan are the same before and after', async () => {
  const db = await openDatabase('hukommelse-plan'), history = phone(), [a, b] = pairOf();
  history.answer(a, 20, {right: false, given: b.answer}); history.answer(a, 15, {right: false, given: b.answer});
  for (const review of history.reviews) await recordReview(db, history.states.find(state => state.id === review.schedulerId), review);
  const before = JSON.stringify([await all(db, 'states'), await all(db, 'reviews')]);
  const [pair] = look(history).mixUps;
  let run = runOf('pair', pair);
  const exercise = buildExercise(run, workshop);
  await changeRecord(db, record => noteSeen(saveRun(record, run, NOW), exercise.facts, NOW));
  while (stageOf(run, exercise) !== 'compare') {
    run = advance(advance(run, exercise, {type: 'answer', choice: 'a'}), exercise, {type: 'next', thought: 'min tanke'});
    await changeRecord(db, record => saveRun(record, run, NOW));
  }
  const {record} = await changeRecord(db, value => endRun(setHook(value, {key: pair.key, text: 'En regel', cards: exercise.facts}, NOW), resultOf(run), NOW));
  assert.equal(JSON.stringify([await all(db, 'states'), await all(db, 'reviews')]), before);
  assert.equal(record.run, null);
  assert.deepEqual([record.trained[0].key, record.trained[0].total], [pair.key, exercise.clues.length]);
  assert.deepEqual(hooksFor(await get(db, 'settings', 'hukommelse'), a), ['En regel']);
  const backup = await exportDatabase(db);
  validateBackup(backup);
  assert.ok(backup.stores.settings.some(item => item.id === 'hukommelse'));
  db.close();
});

test('the exercise is the same when it is built again, grades by the cards, and a step is only taken once', () => {
  const [a, b] = pairOf(), history = phone();
  history.answer(a, 9, {right: false, given: b.answer}); history.answer(b, 8, {right: false, given: a.answer});
  const run = runOf('pair', look(history).mixUps[0]), exercise = buildExercise(run, workshop);
  assert.deepEqual(buildExercise(JSON.parse(JSON.stringify(run)), createWorkshop({data, targets, maps, knownNames})), exercise);
  assert.ok(exercise.both && exercise.clues.some(clue => clue.side === 'a') && exercise.clues.some(clue => clue.side === 'b'));
  for (const clue of exercise.clues) assert.equal(card(clue.card).answer, exercise[clue.side].label);
  assert.equal(advance(run, exercise, {type: 'answer', choice: 'a'}), run, 'nothing to answer yet');
  const asked = advance(run, exercise, {type: 'next'});
  assert.equal(advance(asked, exercise, {type: 'next'}), asked, 'a question is not skipped');
  const answered = advance(asked, exercise, {type: 'answer', choice: exercise.clues[0].side});
  assert.equal(answered.answers[0].correct, true);
  assert.equal(advance(answered, exercise, {type: 'answer', choice: 'b'}), answered);
  assert.equal(canContinue(answered, exercise), true);
  assert.equal(canContinue({...answered, answers: [{id: 'borte', choice: 'a', correct: true}]}, exercise), false);
  assert.equal(buildExercise({...run, a: {key: 'svar:finnes ikke', label: 'x'}, b: {key: 'svar:heller ikke', label: 'y'}, asked: []}, workshop), null);
});

test('every core card has a way in, and its other angle has one right answer that is not given away', () => {
  let angles = 0;
  for (const target of core) {
    if (!TRAINABLE.includes(target.mode)) continue;
    const exercise = buildExercise(runOf('stuck', {key: factKey(target), target}), workshop);
    assert.ok(exercise, target.id);
    if (!exercise.angle) continue;
    angles++;
    const {options, right, text} = exercise.angle;
    assert.equal(options.filter(option => option.id === right).length, 1, target.id);
    assert.equal(new Set(options.map(option => option.label)).size, options.length, target.id);
    assert.ok(text.length > 5);
    if (target.mode === 'recognition') for (const option of options) if (option.id !== right) assert.notEqual(thingOf(card(option.id)), thingOf(target));
  }
  assert.ok(angles / core.length > 0.8, `${angles} of ${core.length}`);
  assert.ok(otherAngle(card(`map:norway:${maps[1].regions[0].id}`), workshop).options.length === 3);
  assert.deepEqual([...new Set(core.map(target => target.domainId))].sort(), data.curriculum.domains.map(domain => domain.id).sort());
});

test('the wrong answer is kept only when there is one, and old answers without it still work', () => {
  assert.deepEqual(givenAnswer(recalls[0], {correct: true, answer: 'x'}), {});
  assert.deepEqual(givenAnswer(recalls[0], {correct: null, answer: ''}), {});
  assert.deepEqual(givenAnswer(recalls[0], {correct: false, answer: '  '}), {});
  assert.deepEqual(givenAnswer(recalls[0], {correct: false, answer: ' Feil '}), {given: 'Feil'});
  assert.equal(givenAnswer(recalls[0], {correct: false, answer: 'x'.repeat(500)}).given.length, 120);
  assert.deepEqual(givenAnswer(core.find(target => target.answerFormat === 'explanation'), {correct: false, answer: 'lang tekst'}), {});
  const history = phone();
  history.answer(recalls[0], 5, {right: false});
  const result = look(history);
  assert.deepEqual([result.wrong, result.wrongKept, result.mixUps.length], [1, 0, 0]);
  assert.equal(sortRecords({reviews: [{...history.reviews[0], given: 'x', givenPairs: []}]}).good.reviews.length, 1);
});

test('damaged answers and records are read past', () => {
  const history = phone(), target = recalls[0];
  history.answer(target, 5, {right: false}); history.answer(target, 2);
  const match = core.find(item => item.mode === 'matching');
  const odd = [{}, null, {id: 'x', targetId: 'borte', timestamp: 'nei', rating: 1}, {id: 'y:1', targetId: target.id, timestamp: NOW.toISOString(), rating: 1, correct: false, given: 7}, {id: 'z:1', targetId: match.id, timestamp: NOW.toISOString(), rating: 1, correct: false, givenPairs: [null, ['a'], 'x', [match.pairs[0].id, 'borte']]}, {id: 'q:1', targetId: `map:world:${maps[0].regions[0].id}`, timestamp: NOW.toISOString(), rating: 1, correct: false, givenId: {}, given: []}];
  const result = analyse({targets, states: history.states, reviews: [...history.reviews, ...odd], curriculum: data.curriculum, knownNames, now: NOW});
  assert.equal(result.mixUps.length, 0);
  assert.ok(Number.isFinite(result.total.held));
  for (const value of [null, 7, 'x', [], {}, {version: 'x', hooks: 'a', run: 1, seen: {}, trained: [null, {key: 'k', at: 'nei'}]}]) assert.deepEqual(readRecord(value).record, emptyRecord());
  const {record} = readRecord({version: 1, hooks: [null, {key: 'a', at: 'x', text: 'b'}, {key: 'b', at: NOW.toISOString(), text: ' god ', cards: [1, 'c']}], run: {id: 'r', kind: 'pair', key: 'k', updatedAt: NOW.toISOString()}});
  assert.deepEqual(record.hooks, [{key: 'b', at: NOW.toISOString(), text: 'god', label: '', cards: ['c']}]);
  assert.equal(record.run, null, 'a pair without its two things cannot go on');
  assert.equal(readRecord({version: 2, hooks: []}).locked, true);
});

test('hooks can be changed and deleted, and a deleted one leaves no words', () => {
  let record = setHook(emptyRecord(), {key: 'k', text: ' Rimer på noe ', label: 'Spørsmål', cards: ['f']}, NOW);
  assert.equal(setHook(record, {key: 'k', text: 'Rimer på noe'}, NOW), record);
  // Even with the clock set back the change is the latest one.
  record = setHook(record, {key: 'k', text: 'Ny'}, new Date(+NOW - DAY));
  assert.deepEqual([liveHooks(record)[0].text, liveHooks(record)[0].label, liveHooks(record)[0].cards], ['Ny', 'Spørsmål', ['f']]);
  const gone = setHook(record, {key: 'k', text: ''}, NOW);
  assert.deepEqual(liveHooks(gone), []);
  assert.ok(!JSON.stringify(gone).includes('Ny') && !JSON.stringify(gone).includes('Spørsmål'));
  assert.deepEqual(liveHooks(mergeRecords(gone, record)), [], 'an older copy does not bring it back');
  assert.deepEqual(liveHooks(mergeRecords(record, gone)), []);
  assert.equal(setHook(record, {key: 'l', text: 'x'.repeat(999)}, NOW).hooks[0].text.length, LIMITS.text);
});

test('two phones become one record: later changes win, and what is finished stays finished', () => {
  const later = new Date(+NOW + HOUR), run = {...runOf('stuck', {key: 'k', target: recalls[0]})};
  const here = endRun(saveRun(setHook(emptyRecord(), {key: 'a', text: 'min'}, NOW), run, NOW), {right: 1, total: 2}, later);
  const there = saveRun(setHook(setHook(emptyRecord(), {key: 'a', text: 'din'}, later), {key: 'b', text: 'b'}, NOW), run, NOW);
  const merged = mergeRecords(here, there);
  assert.equal(merged.run, null);
  assert.deepEqual(new Set(liveHooks(merged).map(hook => hook.text)), new Set(['din', 'b']));
  assert.deepEqual(merged.trained, here.trained);
  assert.deepEqual(mergeRecords(there, here), merged);
  assert.deepEqual(mergeRecords(merged, merged), merged);
  const newer = {id: 'hukommelse', version: 9, x: 1};
  assert.equal(mergeRecords(newer, here), newer);
  assert.equal(mergeRecords(here, newer), newer);
  const stores = record => ({settings: [record], states: [], reviews: [], sessions: [], logs: []});
  assert.deepEqual(mergeStores(stores(here), stores(there)).settings[0], merged);
});

test('a record from a newer app is not written over', async () => {
  const db = await openDatabase('hukommelse-nyere');
  await put(db, 'settings', {id: 'hukommelse', version: 5, hooks: 'annen form'});
  const {locked} = await changeRecord(db, record => setHook(record, {key: 'a', text: 'b'}));
  assert.equal(locked, true);
  assert.equal((await get(db, 'settings', 'hukommelse')).hooks, 'annen form');
  db.close();
});

test('the place and an open question survive closing the app, and warn before something is looked up', () => {
  const saved = new Map(), storage = {getItem: key => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, value)};
  saveUiState(storage, {view: 'me', progressTab: 'memory', training: true, trainingCard: {key: 'r:1', answered: false, card: {id: 'core:x'}}}, 1000);
  const state = readUiState(storage, 2000);
  assert.deepEqual([state.view, state.progressTab, state.training], ['me', 'memory', true]);
  assert.deepEqual(openQuestions({training: state.trainingCard}), [{key: 'trening:r:1', kind: 'trening', card: 'core:x', locked: false}]);
  assert.deepEqual(openQuestions({training: {...state.trainingCard, answered: true}}), []);
  assert.equal(readUiState(storage, 1000 + 13 * HOUR).training, false);
  saveUiState(storage, {view: 'me', training: 'ja', trainingCard: 'x'}, 1000);
  assert.deepEqual([readUiState(storage, 2000).training, readUiState(storage, 2000).trainingCard], [false, null]);
});

test('20 000 answers are worked out fast enough', () => {
  const history = phone(), pool = core.filter(target => target.mode !== 'timeline');
  for (let i = 0; i < 20000; i++) { const target = pool[i * 7 % pool.length], wrong = i % 6 === 0; history.answer(target, 400 - i / 50, {right: !wrong, given: wrong ? pool[(i * 13 + 5) % pool.length].answer : '', session: `s${Math.floor(i / 15)}`}); }
  const start = performance.now(), result = look(history), took = performance.now() - start;
  assert.equal(result.answers, 20000);
  assert.ok(headline(result).ready && result.fit.ready && result.curve.length > 40);
  assert.ok(took < 2500, `${Math.round(took)} ms`);
  console.log(`20 000 answers: ${Math.round(took)} ms`);
});
