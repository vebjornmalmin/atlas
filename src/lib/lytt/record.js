// What Lytt keeps: how the voice is set, how far each text has come, the round that is going on, and which cards were known
// by ear. One record in `settings`, so copies, restore and rescue carry it. Pure functions; store.js writes it.
export const RECORD_ID = 'lytt';
export const RECORD_VERSION = 1;
export const LIMITS = {places: 60, heard: 400, round: 40, ended: 20};
const SPEEDS = ['rolig', 'vanlig', 'rask', 'raskest'], PHASES = ['question', 'think', 'answer', 'why', 'last'];

const object = value => value && typeof value === 'object' && !Array.isArray(value) ? value : null;
const text = (value, max = 200) => typeof value === 'string' ? value.slice(0, max) : '';
const date = value => typeof value === 'string' && Number.isFinite(new Date(value).getTime()) ? value : '';
const list = (value, read) => (Array.isArray(value) ? value : []).map(item => object(item) ? read(item) : null).filter(Boolean);
const whole = value => Number.isInteger(value) && value >= 0 ? value : 0;
/** Times never go backwards, so a changed clock cannot make a new choice lose to an old one. */
const stamp = (now, after = '') => { const at = now.toISOString(); return at > after ? at : new Date(new Date(after).getTime() + 1).toISOString(); };

export const defaults = () => ({speed: 'vanlig', voice: '', pause: 6, size: 10, dark: false, at: ''});
export const emptyRecord = () => ({id: RECORD_ID, version: RECORD_VERSION, choices: defaults(), places: [], current: null, round: null, ended: [], heard: []});

function latest(rows) {
  const found = new Map();
  for (const row of rows) { const known = found.get(row.id); if (!known || row.at > known.at) found.set(row.id, row); }
  return [...found.values()].sort((a, b) => b.at.localeCompare(a.at) || a.id.localeCompare(b.id));
}
const readChoices = value => { const found = object(value) || {}, own = defaults(); return {speed: SPEEDS.includes(found.speed) ? found.speed : own.speed, voice: text(found.voice), pause: Number.isFinite(found.pause) && found.pause >= 1 && found.pause <= 60 ? found.pause : own.pause, size: Number.isInteger(found.size) && found.size > 0 && found.size <= LIMITS.round ? found.size : own.size, dark: found.dark === true, at: date(found.at)}; };
const readPlace = item => text(item.id) && date(item.at) ? {id: text(item.id), at: item.at, section: text(item.section, 260), mark: text(item.mark, 20), line: whole(item.line), lines: whole(item.lines), done: item.done === true} : null;
function readCurrent(value) {
  const found = object(value), ids = (Array.isArray(found?.ids) ? found.ids : []).filter(id => text(id)).map(id => text(id)).slice(0, 6);
  return ids.length && date(found.at) ? {ids, title: text(found.title), at: found.at} : null;
}
function readRound(value) {
  const found = object(value);
  const ids = [...new Set((Array.isArray(found?.ids) ? found.ids : []).filter(id => text(id)).map(id => text(id)))].slice(0, LIMITS.round);
  if (!ids.length || !date(found.at)) return null;
  const source = object(found.source) || {};
  return {ids, title: text(found.title), pause: readChoices(found).pause, source: {...(Array.isArray(source.units) ? {units: source.units.filter(id => text(id)).slice(0, 6)} : {}), ...(text(source.domainId) ? {domainId: text(source.domainId)} : {}), ...(source.met === true ? {met: true} : {})},
    index: Math.min(whole(found.index), ids.length - 1), phase: PHASES.includes(found.phase) ? found.phase : 'question', opened: ids.filter(id => Array.isArray(found.opened) && found.opened.includes(id)), results: Object.fromEntries(Object.entries(object(found.results) || {}).filter(([id, knew]) => ids.includes(id) && typeof knew === 'boolean')), at: found.at, startedAt: date(found.startedAt) || found.at};
}

/** The saved record, field by field: what is damaged is dropped and the rest is kept. A newer version is `locked`. */
export function readRecord(saved) {
  const value = object(saved), record = emptyRecord();
  if (!value) return {record, locked: false};
  if (Number(value.version) > RECORD_VERSION) return {record, locked: true};
  record.choices = readChoices(value.choices);
  record.places = latest(list(value.places, readPlace)).slice(0, LIMITS.places);
  record.current = readCurrent(value.current);
  record.heard = latest(list(value.heard, item => text(item.id) && date(item.at) ? {id: text(item.id), at: item.at, knew: typeof item.knew === 'boolean' ? item.knew : null} : null)).slice(0, LIMITS.heard);
  record.ended = [...new Set((Array.isArray(value.ended) ? value.ended : []).filter(date))].slice(0, LIMITS.ended);
  const round = readRound(value.round);
  record.round = round && !record.ended.includes(round.startedAt) ? round : null;
  return {record, locked: false};
}

export const setChoices = (record, change, now = new Date()) => ({...record, choices: {...record.choices, ...change, at: stamp(now, record.choices.at)}});
export const placeOf = (record, id) => record?.places.find(item => item.id === id) || null;
/** Where the listener is in a text. `done` stays until the text is started again. */
export function notePlace(record, id, {section = '', mark = '', line = 0, lines = 0, done = false} = {}, now = new Date()) {
  const known = placeOf(record, id);
  return {...record, places: [{id, at: stamp(now, known?.at), section, mark, line, lines, done}, ...record.places.filter(item => item !== known)].slice(0, LIMITS.places)};
}
/** What is being read, so it can be continued from I dag. Null when the text is finished. */
export const setCurrent = (record, current, now = new Date()) => ({...record, current: current ? {ids: current.ids, title: current.title || '', at: stamp(now, record.current?.at)} : null});
export const keepRound = (record, round, now = new Date()) => ({...record, round: {...round, at: stamp(now, record.round?.at)}});
export function startRound(record, round, now = new Date()) { const at = stamp(now, [...record.ended, record.round?.at || ''].sort().at(-1)); return {...record, round: {...round, at, startedAt: at}}; }
/** A round that is over, finished or not: what was heard is remembered, and the round is gone on every phone. It is known by when it started. */
export function endRound(record, heard, now = new Date()) {
  const at = stamp(now, record.round?.at), started = record.round?.startedAt;
  return {...record, round: null, ended: started ? [started, ...record.ended.filter(item => item !== started)].slice(0, LIMITS.ended) : record.ended, heard: latest([...heard.map(item => ({id: item.id, knew: item.knew ?? null, at})), ...record.heard]).slice(0, LIMITS.heard)};
}

/**
 * One record from two phones, or from now and an older copy: the latest place in every text, the latest answer by ear for every
 * card, the choices made last, and the round that was used last unless it has been ended on the other side.
 */
export function mergeRecords(mineSaved, theirsSaved) {
  const mine = readRecord(mineSaved), theirs = readRecord(theirsSaved);
  if (mine.locked) return mineSaved;
  if (theirs.locked) return theirsSaved;
  const a = mine.record, b = theirs.record, later = (x, y) => !x ? y : !y ? x : y.at > x.at ? y : x, ended = [...new Set([...a.ended, ...b.ended])].sort().reverse().slice(0, LIMITS.ended), open = round => round && !ended.includes(round.startedAt) ? round : null;
  const round = later(open(a.round), open(b.round));
  return {...emptyRecord(), choices: later(a.choices, b.choices), places: latest([...a.places, ...b.places]).slice(0, LIMITS.places), current: later(a.current, b.current), round, ended, heard: latest([...a.heard, ...b.heard]).slice(0, LIMITS.heard)};
}
