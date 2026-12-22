// What the memory trainer keeps: the learner's own memory hooks, what has been trained, which answers have been on the
// screen lately, and an exercise in progress. One record in `settings`, so copies, restore and rescue carry it.
import {RECORD_ID, SEEN_HOURS} from './rule.js';
export {RECORD_ID};
export const RECORD_VERSION = 1;
export const LIMITS = {hooks: 500, text: 300, trained: 200, seen: 200, answers: 12};

const object = value => value && typeof value === 'object' && !Array.isArray(value) ? value : null;
const text = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : '';
const date = value => typeof value === 'string' && Number.isFinite(new Date(value).getTime()) ? value : '';
const whole = value => Number.isInteger(value) && value >= 0 ? value : 0;
const list = value => Array.isArray(value) ? value : [];
const rows = (value, read) => list(value).map(item => object(item) ? read(item) : null).filter(Boolean);
/** The latest one for each key, newest first. */
function latest(items) {
  const found = new Map();
  for (const item of items) { const known = found.get(item.key); if (!known || item.at > known.at) found.set(item.key, item); }
  return [...found.values()].sort((a, b) => b.at.localeCompare(a.at) || (a.key < b.key ? -1 : 1));
}

export const emptyRecord = () => ({id: RECORD_ID, version: RECORD_VERSION, hooks: [], trained: [], seen: [], run: null, runEnded: ''});

const readThing = value => object(value) && text(value.key, 300) ? {key: text(value.key, 300), label: text(value.label, 200)} : null;
/** An exercise in progress, or null when it cannot be continued. */
export function readRun(value) {
  const run = object(value);
  if (!run || !text(run.id, 80) || !text(run.key, 700) || !['pair', 'stuck'].includes(run.kind) || !date(run.updatedAt)) return null;
  const a = readThing(run.a), b = readThing(run.b);
  if (run.kind === 'pair' && !(a && b)) return null;
  return {id: text(run.id, 80), kind: run.kind, key: text(run.key, 700), ...(run.kind === 'pair' ? {a, b} : {}), asked: list(run.asked).filter(id => typeof id === 'string').slice(0, 20), step: whole(run.step),
    answers: rows(run.answers, item => text(item.id, 300) ? {id: text(item.id, 300), choice: text(item.choice, 300), correct: item.correct === true} : null).slice(0, LIMITS.answers), thought: text(run.thought, LIMITS.text), updatedAt: run.updatedAt};
}

/** The saved record, field by field: what is damaged is dropped and the rest is kept. A newer version is `locked`. */
export function readRecord(saved) {
  const value = object(saved), record = emptyRecord();
  if (!value) return {record, locked: false};
  if (Number(value.version) > RECORD_VERSION) return {record, locked: true};
  // A deleted hook leaves its key and no words, so an older copy does not bring it back.
  record.hooks = latest(rows(value.hooks, item => text(item.key, 700) && date(item.at) ? {key: text(item.key, 700), at: item.at, text: text(item.text, LIMITS.text), label: text(item.text, 1) ? text(item.label, 200) : '', cards: list(item.cards).filter(id => typeof id === 'string').slice(0, 20)} : null)).slice(0, LIMITS.hooks);
  record.trained = latest(rows(value.trained, item => text(item.key, 700) && date(item.at) ? {key: text(item.key, 700), at: item.at, right: Math.min(whole(item.right), whole(item.total)), total: whole(item.total)} : null)).slice(0, LIMITS.trained);
  record.seen = latest(rows(value.seen, item => text(item.key, 300) && date(item.at) ? {key: text(item.key, 300), at: item.at} : null)).slice(0, LIMITS.seen);
  record.runEnded = date(value.runEnded);
  record.run = readRun(value.run);
  if (record.run && record.run.updatedAt <= record.runEnded) record.run = null;
  return {record, locked: false};
}

// Times never go backwards, so a changed clock cannot make a new choice lose to an old one.
const stamp = (now, after = '') => { const at = now.toISOString(); return at > after ? at : new Date(new Date(after).getTime() + 1).toISOString(); };

export const liveHooks = record => (record?.hooks || []).filter(hook => hook.text);
export const hookFor = (record, key) => liveHooks(record).find(hook => hook.key === key) || null;
/** Saves the learner's own words. Empty words delete the hook. */
export function setHook(record, {key, text: words, label = '', cards = []}, now = new Date()) {
  const known = record.hooks.find(hook => hook.key === key), clean = text(words, LIMITS.text);
  if (clean === (known?.text || '')) return record;
  const hook = {key, at: stamp(now, known?.at), text: clean, label: clean ? text(label, 200) || known?.label || '' : '', cards: clean ? (cards.length ? cards : known?.cards || []).slice(0, 20) : []};
  return {...record, hooks: [hook, ...record.hooks.filter(item => item !== known)].slice(0, LIMITS.hooks)};
}

/** Notes that the answers to these cards are on the screen now. */
export function noteSeen(record, keys, now = new Date()) {
  const oldest = new Date(now.getTime() - 2 * SEEN_HOURS * 3600000).toISOString(), at = now.toISOString();
  return {...record, seen: latest([...keys.map(key => ({key, at})), ...record.seen.filter(item => item.at > oldest && !keys.includes(item.key))]).slice(0, LIMITS.seen)};
}

export const saveRun = (record, run, now = new Date()) => ({...record, run: {...run, updatedAt: stamp(now, [record.run?.updatedAt || '', record.runEnded].sort().at(-1))}});
/** The exercise is over. With a result it counts as trained; without one it was left. */
export function endRun(record, result = null, now = new Date()) {
  if (!record.run) return record;
  const known = record.trained.find(item => item.key === record.run.key);
  const trained = result ? [{key: record.run.key, at: stamp(now, known?.at), ...result}, ...record.trained.filter(item => item !== known)].slice(0, LIMITS.trained) : record.trained;
  return {...record, trained, run: null, runEnded: stamp(now, record.run.updatedAt)};
}

/** One record from two phones, or from now and an older copy: the later change counts for each hook, and what is finished or deleted stays that way. */
export function mergeRecords(mineSaved, theirsSaved) {
  const mine = readRecord(mineSaved), theirs = readRecord(theirsSaved);
  if (mine.locked) return mineSaved;
  if (theirs.locked) return theirsSaved;
  const a = mine.record, b = theirs.record, both = (field, max) => latest([...a[field], ...b[field]]).slice(0, max), later = (x, y) => x > y ? x : y;
  const runEnded = later(a.runEnded, b.runEnded), run = [a.run, b.run].filter(item => item && item.updatedAt > runEnded).sort((x, y) => y.updatedAt.localeCompare(x.updatedAt))[0] || null;
  return {...emptyRecord(), hooks: both('hooks', LIMITS.hooks), trained: both('trained', LIMITS.trained), seen: both('seen', LIMITS.seen), run, runEnded};
}
