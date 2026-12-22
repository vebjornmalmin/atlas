// What a game saves: one record per game in `settings`, so copies, restore and rescue carry it like the rest.
// {id: 'game:<id>', version, run, wins, best, recent, finished, updatedAt}. The game decides what a run looks like;
// everything around it is the same for all games.
import {get, put} from '../storage.js';

export const RECORD_VERSION = 1;
export const PREFIX = 'game:';
export const recordId = game => `${PREFIX}${game}`;
export const isGameRecord = id => typeof id === 'string' && id.startsWith(PREFIX);
export const RECENT_KEPT = 120, FINISHED_KEPT = 30;

const object = value => value && typeof value === 'object' && !Array.isArray(value) ? value : null;
const list = value => Array.isArray(value) ? value : [];
const text = (value, max = 200) => typeof value === 'string' ? value.slice(0, max) : '';
const date = value => typeof value === 'string' && Number.isFinite(new Date(value).getTime());

export const emptyRecord = game => ({id: recordId(game), version: RECORD_VERSION, run: null, wins: [], best: {}, recent: [], finished: [], updatedAt: ''});

/**
 * The saved record, checked field by field: a damaged part is dropped and the rest is kept. `readRun` belongs to the
 * game and gives back a run it can play, or null. `lost` is true when a run was there but could not be used.
 * A record from a newer version of the app is `locked` and must never be written over.
 */
export function readRecord(saved, game, readRun = run => object(run)) {
  const value = object(saved), record = emptyRecord(game);
  if (!value) return {record, lost: false, locked: false};
  if (Number(value.version) > RECORD_VERSION) return {record, lost: false, locked: true};
  const wins = new Map();
  for (const win of list(value.wins)) if (object(win) && text(win.key) && date(win.at) && !wins.has(win.key)) wins.set(win.key, {key: text(win.key), at: win.at, label: text(win.label)});
  record.wins = [...wins.values()];
  for (const [key, best] of Object.entries(object(value.best) || {})) if (object(best) && Number.isFinite(best.rank)) record.best[key] = best;
  record.recent = list(value.recent).filter(id => typeof id === 'string' && id).slice(-RECENT_KEPT);
  record.finished = list(value.finished).filter(item => object(item) && text(item.id)).slice(-FINISHED_KEPT);
  record.updatedAt = date(value.updatedAt) ? value.updatedAt : '';
  let run = null;
  try { run = value.run ? readRun(value.run) : null; } catch { run = null; }
  record.run = run && !record.finished.some(item => item.id === run.id) ? run : null;
  return {record, lost: Boolean(value.run) && !run, locked: false};
}

export const loadRecord = async (db, game, readRun) => readRecord(await get(db, 'settings', recordId(game)), game, readRun);
/** Written before anything moves on the screen, so closing the app in the middle of an animation loses nothing. */
export async function saveRecord(db, record, now = new Date()) {
  const saved = JSON.parse(JSON.stringify({...record, updatedAt: now.toISOString()}));
  await put(db, 'settings', saved);
  return saved;
}

/** Puts a finished run aside: its result, the best so far and, when it was won, the win that can give a chest. */
export function finishRun(record, {summary, bestKey, rank, best = {}, win = null, asked = []}) {
  const before = record.best[bestKey];
  return {...record, run: null,
    finished: [...record.finished.filter(item => item.id !== summary.id), summary].slice(-FINISHED_KEPT),
    recent: [...record.recent.filter(id => !asked.includes(id)), ...asked].slice(-RECENT_KEPT),
    best: {...record.best, [bestKey]: {...(before && before.rank >= rank ? before : {...before, ...best, rank}), cleared: Math.max(before?.cleared || 0, best.won ? best.step || 0 : 0)}},
    wins: win && !record.wins.some(item => item.key === win.key) ? [...record.wins, win] : record.wins};
}

/**
 * One record from two phones, or from now and an older copy. Every win and result is kept, the best result is the best
 * of both, and the run that was played last goes on. A run that is finished on one of them does not come back.
 */
export function mergeGames(mineSaved, theirsSaved) {
  const newer = [mineSaved, theirsSaved].find(value => Number(value?.version) > RECORD_VERSION);
  if (newer) return newer;
  const game = String((mineSaved || theirsSaved).id).slice(PREFIX.length);
  const mine = readRecord(mineSaved, game).record, theirs = readRecord(theirsSaved, game).record;
  const wins = new Map(mine.wins.map(win => [win.key, win]));
  for (const win of theirs.wins) if (!wins.has(win.key) || wins.get(win.key).at > win.at) wins.set(win.key, win);
  const finished = [...new Map([...theirs.finished, ...mine.finished].map(item => [item.id, item])).values()].sort((a, b) => text(a.at).localeCompare(text(b.at))).slice(-FINISHED_KEPT);
  const best = {};
  for (const key of new Set([...Object.keys(mine.best), ...Object.keys(theirs.best)])) {
    const a = mine.best[key], b = theirs.best[key];
    best[key] = {...(b && (!a || b.rank > a.rank) ? b : a), cleared: Math.max(a?.cleared || 0, b?.cleared || 0)};
  }
  const over = new Set(finished.map(item => item.id));
  const runs = [mine.run, theirs.run].filter(run => run && !over.has(run.id)).sort((a, b) => text(b.updatedAt).localeCompare(text(a.updatedAt)));
  // A run that is made of parts of its own (the riddles in progress in Dagens gåte) keeps the parts from both phones, except the finished ones.
  let run = runs[0] || null;
  if (Array.isArray(run?.open)) {
    const open = new Map();
    for (const part of runs.flatMap(item => list(item.open))) { const known = open.get(part.n); if (!(part.n in best) && (!known || text(known.updatedAt) < text(part.updatedAt))) open.set(part.n, part); }
    run = open.size ? {...run, open: [...open.values()]} : null;
  }
  return {...mine, run, wins: [...wins.values()], best, finished,
    recent: [...new Set([...theirs.recent, ...mine.recent])].slice(-RECENT_KEPT), updatedAt: mine.updatedAt > theirs.updatedAt ? mine.updatedAt : theirs.updatedAt};
}
