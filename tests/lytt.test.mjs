import 'fake-indexeddb/auto';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {ASLEEP, createSpeaker, expectedTime, speedOf, SPEEDS} from '../src/lib/lytt/speaker.js';
import {createPlayer} from '../src/lib/lytt/player.js';
import {chooseVoice, loadVoices, norwegianVoices, voiceLabel} from '../src/lib/lytt/voices.js';
import {createAwake} from '../src/lib/lytt/awake.js';
import {LEAVE_DUE, pickRound, roundPool, worksByEar} from '../src/lib/lytt/questions.js';
import {todaysUnits} from '../src/lib/lytt/today.js';
import {answered, atStep, closingStep, closingWords, isOpen, mendRound, newRound, roundSteps, stepOf, tally, TAIL} from '../src/lib/lytt/round.js';
import {LIMITS, emptyRecord, endRound, keepRound, mergeRecords, notePlace, placeOf, readRecord, setChoices, setCurrent, startRound} from '../src/lib/lytt/record.js';
import {changeRecord, loadRecord} from '../src/lib/lytt/store.js';
import {openDatabase, put, get} from '../src/lib/storage.js';
import {mergeStores} from '../src/lib/safety/merge.js';
import {openQuestions, waitingQuestion, GUARD_TEXT} from '../src/lib/leksikon/guard.js';
import {readUiState, saveUiState} from '../src/lib/ui-state.js';
import {seeded} from '../src/lib/seeded.js';
import {schedulingKey} from '../src/lib/knowledge-model.js';

const data = JSON.parse(fs.readFileSync(new URL('../public/knowledge/foundation.json', import.meta.url)));
const core = data.targets.filter(target => target.unitId), byId = new Map(core.map(target => [target.id, target]));
const LINE = 'Dette er en ganske vanlig setning som tar noen sekunder å lese høyt.';

/** A clock the tests move by hand. */
function clock() {
  let time = 1e6, next = 1;
  const timers = new Map();
  // `sleep`: the phone has stopped the app, so the time goes and nothing is run until it is woken.
  return {sleep: ms => { time += ms; }, now: () => time, setTimer: (run, wait) => { timers.set(next, {run, at: time + wait}); return next++; }, clearTimer: id => timers.delete(id), pending: () => timers.size,
    pass(ms) { const end = time + ms; for (;;) { const due = [...timers].filter(([, timer]) => timer.at <= end).sort((a, b) => a[1].at - b[1].at || a[0] - b[0])[0]; if (!due) break; timers.delete(due[0]); time = Math.max(time, due[1].at); due[1].run(); } time = end; }};
}
class Utterance { constructor(text) { this.text = text; } }
/** Speaks like Safari on iPhone, with the faults that are asked for. `fault(utterance, number)` names the one for this line. */
function phone(time, fault = () => '') {
  const said = [];
  let current = null, queue = [], count = 0;
  const synth = {paused: false, said, get speaking() { return Boolean(current); }, get pending() { return queue.length > 0; }, resume() { synth.paused = false; }, voices: [], getVoices: () => synth.voices,
    speak(utterance) { queue.push({utterance, kind: fault(utterance, ++count), cut: false}); if (!current) begin(); },
    cancel() { queue = []; const old = current; current = null; if (old) { old.cut = true; time.setTimer(() => old.utterance.onerror?.({error: 'canceled'}), 5); } },
    /** A call comes: the speech goes quiet, with an ordinary end, with none at all, or while still claiming to speak. */
    interrupt(kind) { const old = current; old.cut = true; if (kind === 'hangs') return; current = null; if (kind === 'ends') old.utterance.onend?.({}); }};
  function begin() {
    const line = queue[0];
    if (!line) return;
    // Refused without a word, as before the first tap.
    if (line.kind === 'refused') { queue.shift(); return; }
    if (line.kind === 'stuck') return;
    queue.shift(); current = line;
    const {utterance} = line, length = expectedTime(utterance.text, {0.7: .83, 1: 1, 1.1: 1.3, 1.2: 1.6}[utterance.rate] || 1);
    time.setTimer(() => { if (line.cut) return; said.push(utterance.text); if (line.kind !== 'no-events') utterance.onstart?.({}); }, 60);
    for (let part = 1; part <= 4; part++) time.setTimer(() => { if (!line.cut && line.kind !== 'no-events') utterance.onboundary?.({charIndex: Math.floor(utterance.text.length * part / 5), charLength: 3}); }, 60 + length * part / 5);
    time.setTimer(() => { if (line.cut) return; if (line.kind === 'never-ends') return; current = null; if (!['no-end', 'no-events'].includes(line.kind)) utterance.onend?.({}); begin(); }, 60 + length);
  }
  return synth;
}
function setup(fault) {
  const time = clock(), synth = phone(time, fault), speaker = createSpeaker({synth, Utterance, ...time}), answers = [];
  const say = (text = LINE, options = {}) => speaker.say(text, {rate: 1, onend: () => answers.push('end'), onstop: why => answers.push(why), ...options});
  return {time, synth, speaker, answers, say};
}

test('a line is said at once, with the voice and the speed, and ends once', () => {
  const {time, synth, answers, say} = setup(), voice = {lang: 'nb-NO', name: 'Nora'};
  let given; const real = synth.speak; synth.speak = utterance => { given = utterance; real(utterance); };
  say(LINE, {voice, rate: 1.1});
  assert.equal(given.voice, voice); assert.equal(given.lang, 'nb-NO'); assert.equal(given.rate, 1.1, 'said before the tap is over, without waiting for anything');
  time.pass(20000);
  assert.deepEqual(answers, ['end']); assert.equal(time.pending(), 0);
});
test('faults on iPhone: the end that never comes, no events at all, and a line that never starts', () => {
  for (const kind of ['no-end', 'no-events']) { const {time, answers, say} = setup(() => kind); say(); time.pass(20000); assert.deepEqual(answers, ['end'], kind); }
  // The queue is stuck behind something: cleared once, and then it works.
  const first = setup((_, number) => number === 1 ? 'stuck' : ''); first.say(); first.time.pass(20000); assert.deepEqual(first.answers, ['end']);
  for (const kind of ['stuck', 'refused']) { const {time, synth, answers, say} = setup(() => kind); say(); time.pass(30000); assert.deepEqual(answers, ['silent'], kind); assert.equal(synth.said.length, 0); assert.equal(time.pending(), 0); }
});
test('a line that goes on far too long is cut', () => {
  const {time, synth, answers, say} = setup(() => 'never-ends'); say(); time.pass(60000);
  assert.deepEqual(answers, ['stopped']); assert.equal(synth.speaking, false);
});
test('an interruption is told as one, also when the phone calls it an ordinary end', () => {
  for (const kind of ['ends', 'silently', 'hangs']) {
    const {time, synth, answers, say} = setup(); say(); time.pass(900); synth.interrupt(kind); time.pass(60000);
    assert.deepEqual(answers, ['stopped'], kind);
  }
  // Nearly at the end it does not matter.
  const {time, synth, answers, say} = setup(); say(); time.pass(expectedTime(LINE) * .85); synth.interrupt('ends'); assert.deepEqual(answers, ['end']);
});
test('an end that arrives after a sleep does not count as heard', () => {
  const {time, synth, speaker, answers} = setup(); let last; const real = synth.speak; synth.speak = utterance => { last = utterance; real(utterance); };
  speaker.say(LINE, {onend: () => answers.push('end'), onstop: why => answers.push(why)}); time.pass(900); time.sleep(ASLEEP + 1000); last.onend({}); time.pass(60000); assert.deepEqual(answers, ['hidden']);
});
test('a new line right after another waits until the old one is gone, and only the new one answers', () => {
  const {time, synth, speaker, answers, say} = setup();
  say('Den første setningen som blir avbrutt.'); time.pass(800);
  const later = []; speaker.say('Den andre setningen.', {onend: () => later.push('end'), onstop: why => later.push(why)});
  assert.equal(synth.speaking, false, 'not said in the same breath as cancel'); time.pass(20000);
  assert.deepEqual(answers, []); assert.deepEqual(later, ['end']); assert.equal(synth.said.at(-1), 'Den andre setningen.');
  speaker.stop(); speaker.say('Etter stopp.', {onend: () => later.push('end')}); time.pass(20000); assert.equal(later.length, 2);
  say(); time.pass(500); speaker.dispose(); time.pass(30000); assert.deepEqual(answers, []); say(); time.pass(30000); assert.deepEqual(answers, []);
});
test('a refusal is told, and a broken engine does not break the app', () => {
  const {time, synth, speaker, answers} = setup();
  synth.speak = utterance => time.setTimer(() => utterance.onerror({error: 'not-allowed'}), 1);
  speaker.say(LINE, {onstop: why => answers.push(why)}); time.pass(10); assert.deepEqual(answers, ['blocked']);
  synth.speak = () => { throw new Error('nei'); }; speaker.say(LINE, {onstop: why => answers.push(why)}); time.pass(500); assert.deepEqual(answers, ['blocked', 'silent']);
});
test('the speeds are in order, and an unknown one is the ordinary', () => {
  assert.equal(speedOf('finnes ikke').id, 'vanlig');
  for (const [at, speed] of SPEEDS.entries()) if (at) assert.ok(speed.rate > SPEEDS[at - 1].rate && speed.pace > SPEEDS[at - 1].pace);
});

function playing(steps, fault) {
  const time = clock(), synth = phone(time, fault), log = [];
  const player = createPlayer({speaker: createSpeaker({synth, Utterance, ...time}), ...time, onchange: state => log.push({...state})});
  player.load(steps);
  return {time, synth, player, log};
}
const lines = ['Første setning i teksten.', 'Andre setning i teksten.', 'Tredje setning i teksten.'].map(say => ({say}));

test('the player goes from line to line and is done', () => {
  const {time, synth, player, log} = playing(lines);
  assert.equal(player.state.status, 'ready'); player.play(); time.pass(60000);
  assert.deepEqual(synth.said, lines.map(line => line.say)); assert.equal(player.state.status, 'done'); assert.equal(log.filter(state => state.status === 'done').length, 1);
  player.play(); time.pass(2500); assert.equal(player.state.at, 1, 'from the start again');
});
test('a pause cuts the line, and going on starts the same line again', () => {
  const {time, synth, player} = playing(lines);
  player.play(); time.pass(3000); assert.equal(player.state.at, 1);
  player.pause(); time.pass(60000); assert.deepEqual([player.state.status, player.state.at, player.state.reason], ['paused', 1, '']);
  player.play(); time.pass(60000); assert.deepEqual(synth.said, [lines[0].say, lines[1].say, lines[1].say, lines[2].say]);
  player.pause('hidden'); assert.equal(player.state.status, 'done', 'nothing to pause');
});
test('the screen is locked, a call comes, the voice is silent: always paused in the same place, never on its own again', () => {
  // Asleep in the middle of a line: awake again, the voice is gone, or it even finished the line. Either way it waits there.
  for (const silent of [true, false]) {
    const locked = playing(lines); locked.player.play(); locked.time.pass(3000); if (silent) locked.synth.interrupt('silently'); locked.time.sleep(600000); locked.time.pass(600000);
    assert.deepEqual([locked.player.state.status, locked.player.state.reason, locked.player.state.at], ['paused', 'hidden', 1]); assert.ok(locked.synth.said.length <= 2);
  }
  const thinking = playing([{say: LINE}, {wait: 5000}, {say: 'Svaret.'}]); thinking.player.play(); while (thinking.player.state.at < 1) thinking.time.pass(100); thinking.time.sleep(60000); thinking.time.pass(60000);
  assert.deepEqual([thinking.player.state.status, thinking.player.state.reason, thinking.player.state.at], ['paused', 'hidden', 1]); assert.ok(!thinking.synth.said.includes('Svaret.'), 'the answer is not said to an empty room');
  const call = playing([{say: LINE}, {say: LINE}]); call.player.play(); call.time.pass(900); call.synth.interrupt('silently'); call.time.pass(600000);
  assert.deepEqual([call.player.state.status, call.player.state.reason, call.player.state.at], ['paused', 'stopped', 0]); assert.equal(call.synth.said.length, 1);
  const mute = playing(lines, () => 'refused'); mute.player.play(); mute.time.pass(60000); assert.deepEqual([mute.player.state.status, mute.player.state.reason, mute.player.state.at], ['paused', 'silent', 0]);
});
test('behind a locked screen that lets it go on, it goes on', () => {
  // Timers come a couple of seconds apart in the background, as measured. That is not sleep.
  const {time, synth, player} = playing(lines); player.play();
  for (let i = 0; i < 40; i++) { time.sleep(1900); time.pass(100); } assert.ok(ASLEEP > 4000); assert.equal(player.state.status, 'done'); assert.equal(synth.said.length, 3);
});
test('jumping keeps the player going, or keeps it still', () => {
  const {time, synth, player} = playing(lines);
  player.jump(1); assert.deepEqual([player.state.status, player.state.at], ['paused', 1]); time.pass(10000); assert.equal(synth.said.length, 0);
  player.play(); time.pass(300); player.jump(2); time.pass(60000); assert.equal(synth.said.at(-1), lines[2].say); assert.equal(player.state.status, 'done');
  player.jump(0); assert.equal(player.state.status, 'paused'); player.jump(99); assert.equal(player.state.status, 'done'); player.jump(-5); assert.equal(player.state.at, 0);
  // Tapping fast never leaves two voices.
  player.play(); for (let i = 0; i < 20; i++) player.jump(i % 3); time.pass(60000); assert.equal(player.state.status, 'done');
});
test('a new speed is heard at once, and does nothing while it is quiet', () => {
  const {time, synth, player} = playing([{say: LINE}, {wait: 5000}, {say: LINE}]);
  player.play(); time.pass(1500); player.tune({rate: 1.2, pace: 1.6}); time.pass(400); assert.equal(synth.said.length, 2);
  time.pass(4000); assert.equal(player.state.at, 1); const {until} = player.state.waiting; player.tune({rate: 1}); assert.equal(player.state.waiting.until, until, 'thinking time is not started again');
  player.tune({rate: 1}); time.pass(60000); assert.equal(player.state.status, 'done');
});
test('nothing to play, and a player that is gone, stay quiet', () => {
  const {time, player, log} = playing([]); player.play(); player.jump(3); player.pause(); assert.equal(player.state.status, 'done');
  player.load(lines, 50); assert.deepEqual([player.state.status, player.state.at], ['paused', 2]); player.play(); player.dispose(); const seen = log.length; time.pass(60000); player.play(); assert.equal(log.length, seen);
});

const voice = (name, lang, voiceURI, extra = {}) => ({name, lang, voiceURI, localService: true, default: true, ...extra});
test('the best Norwegian voice is chosen, never one from another language', () => {
  const list = [voice('Alva', 'sv-SE', 'com.apple.voice.compact.sv-SE.Alva'), voice('Nora', 'nb-NO', 'com.apple.voice.super-compact.nb-NO.Nora'), voice('Nora', 'nb-NO', 'com.apple.voice.compact.nb-NO.Nora'), voice('Nora (Enhanced)', 'nb-NO', 'com.apple.voice.enhanced.nb-NO.Nora'), voice('Nora', 'nb-NO', 'com.apple.voice.compact.nb-NO.Nora')];
  assert.equal(chooseVoice(list).voiceURI, 'com.apple.voice.enhanced.nb-NO.Nora'); assert.equal(norwegianVoices(list).length, 3, 'the same one only once');
  assert.equal(chooseVoice(list, 'com.apple.voice.compact.nb-NO.Nora').voiceURI, 'com.apple.voice.compact.nb-NO.Nora'); assert.equal(chooseVoice(list, 'er slettet').voiceURI, 'com.apple.voice.enhanced.nb-NO.Nora');
  assert.equal(chooseVoice([list[0]]), null); assert.equal(chooseVoice(null), null); assert.equal(chooseVoice([voice('X', 'no_NO', 'x')]).name, 'X');
  assert.equal(voiceLabel(list[3]), 'Nora (forbedret)'); assert.equal(voiceLabel(list[2]), 'Nora');
});
test('voices that come late are found, with and without the event', async () => {
  const nora = voice('Nora', 'nb-NO', 'n');
  assert.deepEqual(await loadVoices({getVoices: () => [nora]}), [nora]); assert.deepEqual(await loadVoices(undefined), []);
  const time = clock(), late = new EventTarget(); let list = []; late.getVoices = () => list;
  let found = loadVoices(late, time); list = [nora]; late.dispatchEvent(new Event('voiceschanged')); assert.deepEqual(await found, [nora]);
  list = []; found = loadVoices(late, time); list = [nora]; time.pass(800); assert.deepEqual(await found, [nora]);
  list = []; found = loadVoices(late, time); time.pass(5000); assert.deepEqual(await found, []); assert.equal(time.pending(), 0);
});
test('the screen is kept on while something plays, also after the phone took it away', async () => {
  const doc = new EventTarget(); doc.visibilityState = 'visible'; const states = []; let asked = 0, last;
  const nav = {wakeLock: {request: async () => { asked++; last = new EventTarget(); last.release = async () => {}; return last; }}}, settle = () => new Promise(done => setTimeout(done, 0));
  const awake = createAwake({nav, doc, onchange: state => states.push(state)});
  awake.on(); awake.on(); await settle(); assert.equal(asked, 1); assert.equal(awake.state, 'on');
  last.dispatchEvent(new Event('release')); assert.equal(awake.state, 'off'); doc.dispatchEvent(new Event('visibilitychange')); await settle(); assert.equal(asked, 2); assert.equal(awake.state, 'on');
  awake.off(); doc.dispatchEvent(new Event('visibilitychange')); await settle(); assert.equal(asked, 2, 'nothing plays, so the phone may sleep');
  assert.equal(createAwake({nav: {}, doc}).state, 'none');
  const refused = createAwake({nav: {wakeLock: {request: async () => { throw new Error('nei'); }}}, doc}); refused.on(); await settle(); assert.equal(refused.state, 'refused'); awake.dispose();
});

const NOW = Date.parse('2026-12-22T12:00:00Z'), day = 86400000;
const review = (id, days, correct = true) => ({id: `r:${id}:${days}`, targetId: id, timestamp: new Date(NOW - days * day).toISOString(), rating: correct ? 3 : 1, correct});
test('only cards that work by ear are asked, spread over topics, without the same answer twice', () => {
  for (const seed of ['a', 'b', 'c', 'd']) {
    const {ids} = pickRound({targets: core, size: 20, random: seeded(seed), now: NOW}), cards = ids.map(id => byId.get(id));
    assert.equal(ids.length, 20); assert.equal(new Set(ids).size, 20); assert.ok(cards.every(worksByEar)); assert.ok(new Set(cards.map(card => card.unitId)).size >= 16);
    assert.equal(new Set(cards.map(card => String(card.answer).toLowerCase())).size, 20);
  }
  assert.equal(worksByEar(null), false); assert.equal(worksByEar({id: 'geo-capital-nor', prompt: 'x', answer: 'y', mode: 'recall'}), false);
});
test('what is asked soon in the ordinary session is not told in a round', () => {
  const unitId = data.curriculum.units[0].id, cards = core.filter(target => target.unitId === unitId && worksByEar(target)), [due, soon, later, fresh] = cards;
  const state = (target, days) => ({id: schedulingKey(target), due: new Date(NOW + days * day).toISOString(), stability: 5, difficulty: 5, reps: 1, state: 2});
  const pool = roundPool({targets: core, states: [state(due, -1), state(soon, 1), state(later, 9)], reviews: [review(due.id, 5), review(soon.id, 5), review(later.id, 5), review(fresh.id, .1)], source: {units: [unitId]}, now: NOW}), ids = pool.cards.map(card => card.id);
  assert.ok(!ids.includes(due.id) && !ids.includes(soon.id) && !ids.includes(fresh.id)); assert.ok(ids.includes(later.id)); assert.equal(pool.resting, 3); assert.ok(LEAVE_DUE >= 2 * day);
  const none = pickRound({targets: core, states: cards.map(card => state(card, 0)), reviews: [], source: {units: [unitId]}, random: seeded('x'), now: NOW});
  assert.deepEqual([none.ids.length, none.resting], [0, cards.length]);
});
test('a question that is open somewhere else is neither asked nor hinted at', () => {
  const open = core.find(worksByEar), {ids} = pickRound({targets: core, source: {units: [open.unitId, data.curriculum.units.at(-1).id]}, closed: [open.id], size: 20, random: seeded('y'), now: NOW});
  assert.ok(ids.length > 3); assert.ok(ids.every(id => byId.get(id).unitId !== open.unitId));
});
test('the round follows what the learner has met, and what was not known by ear', () => {
  const met = core.filter(worksByEar).slice(0, 40).map(card => review(card.id, 10)), {ids} = pickRound({targets: core, reviews: met, source: {met: true}, size: 10, random: seeded('z'), now: NOW});
  assert.equal(ids.length, 10); assert.ok(ids.every(id => met.some(row => row.targetId === id)));
  const domain = pickRound({targets: core, source: {domainId: 'okonomi'}, size: 10, random: seeded('z'), now: NOW}); assert.ok(domain.ids.every(id => byId.get(id).domainId === 'okonomi'));
  for (const item of data.curriculum.domains) assert.equal(pickRound({targets: core, source: {domainId: item.id}, size: 20, random: seeded(item.id), now: NOW}).ids.length, 20, item.id);
  const cards = core.filter(target => target.domainId === 'okonomi' && worksByEar(target)), at = new Date(NOW - 5 * day).toISOString(), missed = new Set(cards.slice(0, 20).map(card => card.id));
  const share = heard => { let hit = 0; for (let i = 0; i < 40; i++) hit += pickRound({targets: core, heard, source: {domainId: 'okonomi'}, size: 5, random: seeded(`m${i}`), now: NOW}).ids.filter(id => missed.has(id)).length; return hit; };
  assert.ok(share([...missed].map(id => ({id, at, knew: false}))) > 1.4 * share([]));
  const just = [...missed].map(id => ({id, at: new Date(NOW - 3600000).toISOString(), knew: true})); assert.ok(share(just) < .2 * share([]));
});
test('the topics of the day', () => {
  const queue = [{reason: 'Unit lesson', unitId: 'a'}, {reason: 'Due review', unitId: 'x'}, {reason: 'Unit introduction', unitId: 'a'}, {reason: 'New knowledge', unitId: 'b'}, {reason: 'Perspektiv', unitId: 'y'}];
  assert.deepEqual(todaysUnits({queue, units: ['c']}), ['a', 'b']); assert.deepEqual(todaysUnits({queue: null, units: ['c', 'd', 'e', 'f']}), ['c', 'd', 'e']); assert.deepEqual(todaysUnits({queue: [], units: ['c', 'd'], known: id => id === 'd'}), ['d']); assert.deepEqual(todaysUnits(), []);
});

const three = core.filter(target => worksByEar(target) && target.answerFormat !== 'explanation').slice(0, 2), explain = core.find(target => target.answerFormat === 'explanation');
const makeRound = (extra = {}) => newRound({ids: [three[0].id, explain.id, three[1].id], title: 'Prøve', pause: 6, at: '2026-12-22T10:00:00.000Z', ...extra});
test('a round goes from question to thinking to answer and why', () => {
  const steps = roundSteps(makeRound(), byId);
  assert.deepEqual([...new Set(steps.filter(step => step.card === 0).map(step => step.phase))], ['question', 'think', 'answer', 'why', 'last']);
  assert.equal(steps.find(step => step.phase === 'think' && step.card === 0).wait, 6000); assert.equal(steps.find(step => step.phase === 'think' && step.card === 1).wait, 12000, 'more time to explain');
  assert.equal(steps.at(-1).wait, TAIL);
  // The answer is never in anything said before it.
  for (const card of [0, 2]) assert.ok(!steps.filter(step => step.card === card && isOpen(step.phase)).some(step => step.say?.includes(String(byId.get(steps.find(item => item.card === card).id).answer))));
});
test('a pause while thinking asks the question again, and one in the answer goes on there', () => {
  const steps = roundSteps(makeRound(), byId), {time, player} = playing(steps), think = stepOf(steps, 0, 'think');
  player.play(); while (player.state.at < think) time.pass(200);
  assert.ok(player.state.waiting); time.pass(2000); player.pause('hidden'); assert.equal(player.state.waiting, null); time.pass(60000); assert.equal(player.state.at, think);
  player.play(); assert.equal(steps[player.state.at].phase, 'question'); assert.equal(player.state.at, 0);
  while (steps[player.state.at].phase !== 'why') time.pass(200); const at = player.state.at; player.pause(); player.play(); assert.equal(player.state.at, at);
  time.pass(600000); assert.equal(player.state.status, 'done');
});
test('the round knows where it is, what was known, and what was only heard', () => {
  let round = makeRound(); const steps = roundSteps(round, byId);
  assert.equal(atStep(round, steps[0]), round, 'the same place is the same round'); assert.equal(isOpen(round.phase), true);
  round = atStep(round, steps[stepOf(steps, 0, 'answer')]); assert.equal(isOpen(round.phase), false); assert.deepEqual(tally(round).silent, [three[0].id]);
  round = answered(round, three[0].id, true); round = atStep(round, steps[stepOf(steps, 1)]); assert.deepEqual(tally(round), {knew: [three[0].id], missed: [], silent: []});
  round = atStep(round, steps[stepOf(steps, 1, 'answer')]); round = answered(round, explain.id, false); assert.match(closingWords(round), /Du kunne en av to\./); assert.equal(closingWords(makeRound()), 'Runden er ferdig.');
  assert.deepEqual(tally(round), {knew: [three[0].id], missed: [explain.id], silent: []}, 'a question that is skipped has not been heard');
  assert.deepEqual(tally(atStep(round, closingStep(round, () => ''))).silent, []);
  round = atStep(round, steps[stepOf(steps, 2, 'answer')]); assert.deepEqual(tally(round).silent, [three[1].id]);
});
test('cards that are gone are taken out without losing the place', () => {
  const round = {...makeRound(), index: 2, phase: 'answer', results: {[three[0].id]: true}};
  assert.equal(mendRound(round, () => true), round);
  const fewer = mendRound(round, id => id !== three[0].id); assert.deepEqual([fewer.index, fewer.phase, fewer.results], [1, 'answer', {}]);
  const current = mendRound(round, id => id !== three[1].id); assert.deepEqual([current.index, current.phase], [1, 'question']);
  assert.equal(mendRound(round, () => false), null); assert.equal(mendRound(null, () => true), null);
});

const at = minutes => new Date(NOW + minutes * 60000);
test('a damaged, older or newer record never stops anything', () => {
  for (const value of [null, undefined, 5, [], 'x', {}, {version: 1, choices: 7, places: 'x', round: [], current: 4, heard: {}, ended: 'x'}]) assert.deepEqual(readRecord(value), {record: emptyRecord(), locked: false});
  assert.equal(readRecord({version: 2, places: [1]}).locked, true);
  const {record} = readRecord({version: 1, choices: {speed: 'lyn', pause: 900, size: 0, dark: 1, voice: 3}, places: [{id: 'a', at: 'tull'}, {id: 'b', at: at(0).toISOString(), line: -4, lines: 1.5}, null], heard: [{id: 'k', at: at(1).toISOString(), knew: 'ja'}, {id: 'k', at: at(0).toISOString(), knew: true}],
    round: {ids: ['x', 'x', 7, 'y'], at: at(0).toISOString(), index: 99, phase: 'tull', results: {x: true, z: true, y: 'nei'}, pause: -1}});
  assert.deepEqual(record.choices, emptyRecord().choices); assert.deepEqual(record.places, [{id: 'b', at: at(0).toISOString(), section: '', mark: '', line: 0, lines: 0, done: false}]); assert.deepEqual(record.heard, [{id: 'k', at: at(1).toISOString(), knew: null}]);
  assert.deepEqual([record.round.ids, record.round.index, record.round.phase, record.round.results, record.round.pause], [['x', 'y'], 1, 'question', {x: true}, 6]);
});
test('places, choices and rounds are kept, within limits and with a clock that goes backwards', () => {
  let record = emptyRecord();
  for (let i = 0; i < 90; i++) record = notePlace(record, `unit:${i}`, {line: i, lines: 100}, at(i));
  assert.equal(record.places.length, LIMITS.places); assert.equal(placeOf(record, 'unit:89').line, 89); assert.equal(placeOf(record, 'unit:0'), null);
  record = notePlace(record, 'unit:89', {line: 3}, at(-5000)); assert.equal(placeOf(readRecord(record).record, 'unit:89').line, 3, 'the last choice counts, whatever the clock says');
  record = setChoices(record, {pause: 10}, at(0)); record = setCurrent(record, {ids: ['unit:1'], title: 'A'}, at(0)); assert.deepEqual(readRecord(JSON.parse(JSON.stringify(record))).record, record);
  assert.equal(setCurrent(record, null).current, null);
});
test('two phones: the latest place, the round that is not ended, and nothing twice', () => {
  let mine = emptyRecord(), theirs = emptyRecord();
  mine = notePlace(mine, 'unit:a', {line: 5}, at(1)); theirs = notePlace(theirs, 'unit:a', {line: 9}, at(2)); theirs = notePlace(theirs, 'unit:b', {line: 1}, at(1));
  mine = setChoices(mine, {pause: 20}, at(5)); theirs = setChoices(theirs, {pause: 3}, at(4));
  mine = startRound(mine, makeRound(), at(3)); const shared = structuredClone(mine.round); theirs = {...theirs, round: shared}; theirs = keepRound(theirs, {...shared, index: 1}, at(6));
  let both = mergeRecords(mine, theirs); assert.equal(placeOf(both, 'unit:a').line, 9); assert.equal(both.places.length, 2); assert.equal(both.choices.pause, 20); assert.equal(both.round.index, 1);
  assert.deepEqual(mergeRecords(theirs, mine), both, 'the same from both sides'); assert.deepEqual(mergeRecords(both, both), both);
  // Ended on one phone is ended, also when the other one used it later. Another round is not touched.
  const ended = endRound(mine, [{id: three[0].id, knew: false}], at(4)); both = mergeRecords(ended, theirs); assert.equal(both.round, null); assert.deepEqual(both.heard.map(item => item.knew), [false]);
  assert.equal(readRecord({...theirs, ended: ended.ended}).record.round, null);
  const other = startRound(emptyRecord(), makeRound(), at(1)); assert.ok(mergeRecords(ended, other).round);
  const newer = {id: 'lytt', version: 9, x: 1}; assert.equal(mergeRecords(newer, mine), newer); assert.equal(mergeRecords(mine, newer), newer); assert.deepEqual(mergeRecords(null, mine), readRecord(mine).record);
});
test('copies carry the record, and it is merged with its own rule', () => {
  const mine = {settings: [notePlace(emptyRecord(), 'unit:a', {line: 1}, at(1))]}, theirs = {settings: [notePlace(emptyRecord(), 'unit:b', {line: 1}, at(1))]};
  assert.equal(mergeStores(mine, theirs).settings.find(item => item.id === 'lytt').places.length, 2);
});
test('the record is written in one transaction, and a newer one is left alone', async () => {
  const db = await openDatabase('lytt-test');
  assert.deepEqual(await loadRecord(db), emptyRecord());
  await Promise.all([changeRecord(db, value => notePlace(value, 'unit:a', {line: 1})), changeRecord(db, value => notePlace(value, 'unit:b', {line: 2}))]); assert.equal((await loadRecord(db)).places.length, 2);
  await put(db, 'settings', {id: 'lytt', version: 7, secret: 1}); await changeRecord(db, value => notePlace(value, 'unit:c')); assert.deepEqual(await get(db, 'settings', 'lytt'), {id: 'lytt', version: 7, secret: 1}); db.close();
});

test('nothing in Lytt writes to the answers or the repetition plan', () => {
  const folder = new URL('../src/lib/lytt/', import.meta.url);
  for (const name of fs.readdirSync(folder)) { const text = fs.readFileSync(new URL(name, folder), 'utf8'); assert.doesNotMatch(text, /recordReview|scheduleReview|objectStore\('(states|reviews|sessions)'\)|'readwrite'\)[^]*'reviews'/, name); }
});
test('an open question in a round counts for the encyclopedia, until the answer is said', () => {
  const card = {id: 'core:x'}, ask = listen => openQuestions({listen});
  assert.deepEqual(ask({card, answered: false}), [{key: 'lytt:core:x', kind: 'lytt', card: 'core:x', locked: false}]); assert.deepEqual(ask({card, answered: true}), []); assert.deepEqual(ask({card: null, answered: false}), []); assert.deepEqual(ask(null), []);
  assert.ok(GUARD_TEXT.lytt.back); assert.equal(waitingQuestion(ask({card, answered: false}), ['lytt:core:x']), null);
  // A quiz that waits as well comes first.
  const both = openQuestions({session: {status: 'active', sessionId: 's', index: 0}, current: {id: 'q'}, listen: {card, answered: false}}); assert.deepEqual(both.map(item => item.kind), ['quiz', 'lytt']);
});
test('the open screen and its question survive a restart, but not a long break', () => {
  const kept = new Map(), storage = {getItem: key => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, value)};
  saveUiState(storage, {view: 'today', listen: {mode: 'round', ids: [], card: 'core:x'}}, NOW);
  assert.deepEqual(readUiState(storage, NOW + 1000).listen, {mode: 'round', ids: [], card: 'core:x'});
  assert.deepEqual(readUiState(storage, NOW + 20 * 3600000).listen, {mode: '', ids: [], card: 'core:x'}, 'the question is still open');
  for (const listen of [null, 4, {mode: 'x', ids: 'y', card: 3}, {ids: [1, 'a']}]) { saveUiState(storage, {listen}, NOW); const read = readUiState(storage, NOW).listen; assert.equal(read.mode, ''); assert.ok(read.ids.every(id => typeof id === 'string')); }
});
