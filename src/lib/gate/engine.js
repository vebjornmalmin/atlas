// The rules of Dagens gåte. A riddle in progress is small: which clue is showing and what has been guessed. Everything here
// is worked out from what is given, so the screen only shows and saves.
//   started riddle  {n, id, own, marks, guesses, startedAt, updatedAt}
//   marks           one letter for each clue that is used up: g wrong guess, s skipped, r right
//   own             begun on the day it belongs to; only those can give a chest
//   result          record.best[n] = {rank, id, own, marks, guesses, clues, at}; clues is 0 when it was not solved
import {CLUES, dateLabel, numberFor} from './schedule.js';

export const GAME = 'dagens-gate';
/** The ID of the one run that holds every riddle in progress. It never changes and is never finished. */
export const RUN = 'gate';
const HOUR = 3600000;

const object = value => value && typeof value === 'object' && !Array.isArray(value) ? value : null;
const text = (value, max = 120) => typeof value === 'string' ? value.slice(0, max) : '';
const date = value => typeof value === 'string' && Number.isFinite(new Date(value).getTime());

export const isOver = state => state.marks.includes('r') || state.marks.length >= CLUES;
/** How many clues are showing. */
export const shown = state => Math.min(CLUES, state.marks.length + (isOver(state) ? 0 : 1));

export const start = (n, id, today, now = new Date()) => ({n, id, own: n === today, marks: '', guesses: [], startedAt: now.toISOString(), updatedAt: now.toISOString()});

/** The state after a guess. `near` is what a wrong guess tells. A guess made before costs nothing and changes nothing. */
export function guess(state, entry, right, near = [], now = new Date()) {
  if (isOver(state) || !right && state.guesses.some(item => item.id === entry.id)) return state;
  return {...state, marks: state.marks + (right ? 'r' : 'g'), updatedAt: now.toISOString(),
    guesses: right ? state.guesses : [...state.guesses, {id: entry.id, name: entry.name, clue: state.marks.length + 1, near: near.map(({key, level, text}) => ({key, level, text}))}]};
}
/** The next clue without guessing. On the last clue it means giving up. */
export const skip = (state, now = new Date()) => isOver(state) ? state : {...state, marks: `${state.marks}s`, updatedAt: now.toISOString()};

function readGuess(value) {
  if (!object(value) || !text(value.name) || !(Number.isInteger(value.clue) && value.clue >= 1 && value.clue <= CLUES)) return null;
  return {id: text(value.id, 200), name: text(value.name), clue: value.clue, near: (Array.isArray(value.near) ? value.near : []).filter(item => object(item) && text(item.text)).slice(0, 3).map(item => ({key: text(item.key, 10), level: [0, 1, 2].includes(item.level) ? item.level : 0, text: text(item.text)}))};
}
const readGuesses = value => (Array.isArray(value) ? value : []).map(readGuess).filter(Boolean).slice(0, CLUES);
const goodMarks = marks => typeof marks === 'string' && marks.length <= CLUES && /^[gs]*r?$/.test(marks);

function readState(value) {
  if (!object(value) || !Number.isInteger(value.n) || value.n < 1 || !text(value.id) || !goodMarks(value.marks)) return null;
  return {n: value.n, id: text(value.id), own: value.own === true, marks: value.marks, guesses: readGuesses(value.guesses), startedAt: date(value.startedAt) ? value.startedAt : '', updatedAt: date(value.updatedAt) ? value.updatedAt : ''};
}
/** The saved run, checked riddle by riddle. A damaged one is dropped and the others go on. */
export function readRun(value) {
  if (!object(value)) return null;
  const open = new Map();
  for (const state of (Array.isArray(value.open) ? value.open : []).map(readState)) if (state && !isOver(state) && !open.has(state.n)) open.set(state.n, state);
  return open.size ? {id: RUN, updatedAt: date(value.updatedAt) ? value.updatedAt : '', current: open.has(value.current) ? value.current : 0, open: [...open.values()].sort((a, b) => a.n - b.n)} : null;
}

/** One finished riddle as it is shown again, or null when the entry is damaged. */
export function readResult(record, n) {
  const value = object(record?.best?.[String(n)]);
  if (!value || !text(value.id) || !goodMarks(value.marks) || !value.marks) return null;
  const solved = value.marks.endsWith('r');
  return {n: Number(n), id: text(value.id), own: value.own === true, marks: value.marks, guesses: readGuesses(value.guesses), clues: solved ? value.marks.length : 0, at: date(value.at) ? value.at : ''};
}
export const openState = (record, n) => record?.run?.open?.find(state => state.n === n) || null;

/** The record with this riddle in progress. `current` is the one on the screen, so the app opens on it again. */
export function keep(record, state, now = new Date()) {
  const open = [...(record.run?.open || []).filter(item => item.n !== state.n), state].sort((a, b) => a.n - b.n);
  return {...record, run: {id: RUN, updatedAt: now.toISOString(), current: state.n, open}};
}
/** The record when the learner goes back from a riddle, or to another one. */
export const show = (record, n) => record.run ? {...record, run: {...record.run, current: openState(record, n) ? n : 0}} : record;

/** The record with a finished riddle. A riddle already finished, here or on another phone, keeps its first result. */
export function finish(record, state, now = new Date()) {
  const open = (record.run?.open || []).filter(item => item.n !== state.n), key = String(state.n), solved = state.marks.endsWith('r');
  const run = open.length ? {...record.run, current: 0, open, updatedAt: now.toISOString()} : null;
  if (readResult(record, state.n)) return {...record, run};
  const at = now.toISOString(), win = {key: winKey(state.n), at, label: `Dagens gåte, ${dateLabel(state.n)}`};
  return {...record, run, best: {...record.best, [key]: {rank: solved ? CLUES + 1 - state.marks.length : 0, id: state.id, own: state.own, marks: state.marks, guesses: state.guesses, clues: solved ? state.marks.length : 0, at}},
    wins: solved && state.own && !record.wins.some(item => item.key === win.key) ? [...record.wins, win] : record.wins};
}
export const winKey = n => `game:${GAME}:${n}`;

/** The record made whole: riddles that are finished, or that this version does not know, are no longer in progress. */
export function mend(record, known = null) {
  if (!record.run) return record;
  const open = record.run.open.filter(state => !readResult(record, state.n) && (!known || known(state.id)));
  return {...record, run: open.length ? {...record.run, open, current: open.some(state => state.n === record.run.current) ? record.run.current : 0} : null};
}

/** Which riddle the game opens on: today's, or the one that was on the screen when the app was closed a short while ago. */
export function opening(record, now = new Date()) {
  const today = numberFor(now), run = record.run, age = now.getTime() - new Date(run?.updatedAt || 0).getTime();
  return run?.current && run.current <= today && age >= 0 && age < 3 * HOUR ? run.current : today;
}

/**
 * Which riddle was on the screen while the app has been open, so going back from an article leads to the same one. I dag
 * writes 'today' when its line is used, because then it is today's that is asked for.
 */
const VIEW = 'atlas-gate-view';
export function setView(storage, view) { try { storage.setItem(VIEW, String(view)); } catch { /* The game opens on today's riddle. */ } }
export function readView(storage, record, now = new Date()) {
  const today = numberFor(now);
  let view = '';
  try { view = storage.getItem(VIEW) || ''; } catch { /* As above. */ }
  if (view === 'today') return today;
  const n = Number(view);
  return Number.isInteger(n) && n >= 1 && n <= today && (readResult(record, n) || openState(record, n)) ? n : opening(record, now);
}

/** How many are solved, and with how many clues. No streak: a day off costs nothing and is not counted. */
export function statistics(record) {
  const spread = Array(CLUES).fill(0);
  let played = 0;
  for (const key of Object.keys(record?.best || {})) { const result = readResult(record, key); if (!result) continue; played++; if (result.clues) spread[result.clues - 1]++; }
  const solved = spread.reduce((sum, count) => sum + count, 0);
  return {played, solved, spread, average: solved ? spread.reduce((sum, count, at) => sum + count * (at + 1), 0) / solved : 0};
}

const SQUARE = {g: '🟨', s: '⬛', r: '🟩'};
/** What is shared: which riddle, how it went, and one square per clue. Nothing in it says anything about the answer. */
export function shareText(result) {
  return [`Dagens gåte ${result.n} i Atlas (${dateLabel(result.n)})`, result.clues ? `Løst på ledetråd ${result.clues} av ${CLUES}` : 'Ikke løst denne gangen', [...result.marks].map(mark => SQUARE[mark]).join('')].join('\n');
}

/** One line for the start page of Spill about the riddles in progress. */
export function resumeLine(run, now = new Date()) {
  const today = numberFor(now), open = Array.isArray(run?.open) ? run.open : [], state = open.find(item => item.n === today) || open.at(-1);
  return state ? `${state.n === today ? 'Gåten i dag' : `Gåten fra ${dateLabel(state.n, now)}`} · ${shown(state)} av ${CLUES} ledetråder` : 'Du har en åpen gåte';
}
