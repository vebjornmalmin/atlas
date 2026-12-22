// Which stored records the app can use. A record that would stop the app is set aside instead of being shown,
// so one damaged answer never hides the rest. Pure functions; nothing here touches the database.
import {PERSONAL_STORES} from '../storage.js';

/** Downloaded pictures and questions. They can be fetched again and would fill the copies on the phone. */
export const FETCHED_RECORD = 'source-content';
/** Written at every content check; says nothing about the learner. */
export const CHECK_RECORD = 'updates';

const object = value => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const date = value => typeof value === 'string' && Number.isFinite(new Date(value).getTime());
const maybe = (value, test) => value === undefined || value === null || test(value);
const string = value => typeof value === 'string';
const amount = value => Number.isFinite(value) && value >= 0;

const usable = {
  reviews: item => string(item.targetId) && item.targetId !== '' && [1, 2, 3, 4].includes(item.rating) && date(item.timestamp),
  states: item => date(item.due) && amount(item.stability) && amount(item.difficulty) && item.difficulty <= 10
    && Number.isInteger(item.reps) && item.reps >= 0 && [0, 1, 2, 3].includes(item.state) && maybe(item.last_review, date),
  sessions: item => maybe(item.updatedAt, string) && maybe(item.startedAt, string) && maybe(item.completedAt, string) && maybe(item.results, Array.isArray)
    && (item.status !== 'active' && item.id !== 'active' || (Array.isArray(item.queue) && item.queue.every(object) && Number.isInteger(item.index) && item.index >= 0)),
  settings: item => item.id !== FETCHED_RECORD || (Array.isArray(item.records) && item.records.every(row => object(row) && string(row.entityId))),
  logs: item => string(item.timestamp)
};

export const isUsable = (store, item) => object(item) && string(item.id) && item.id !== '' && Boolean(usable[store]?.(item));

/** Splits what was read into the records the app can use and the damaged ones: {good, bad: [{store, id, record}]}. */
export function sortRecords(stores) {
  const good = {}, bad = [];
  for (const store of PERSONAL_STORES) {
    good[store] = [];
    const ids = new Set();
    for (const record of Array.isArray(stores?.[store]) ? stores[store] : []) {
      if (isUsable(store, record) && !ids.has(record.id)) { ids.add(record.id); good[store].push(record); }
      else bad.push({store, id: typeof record?.id === 'string' ? record.id : '', record});
    }
  }
  return {good, bad};
}

/** The preferences, field by field: a value of the wrong kind falls back to the default, the rest is kept. */
export function readPreferences(saved, defaults) {
  const result = {...defaults, relevance: {...defaults.relevance}};
  if (!object(saved)) return result;
  const known = {focusUnitId: '', story: true, level: 0, introSeen: false};
  for (const [key, value] of Object.entries(saved)) {
    const model = key in defaults ? defaults[key] : known[key];
    if (key === 'fromYear' || key === 'toYear') { if (value === '' || value === null || Number.isFinite(Number(value))) result[key] = value; }
    else if (key === 'relevance') { if (object(value)) for (const [name, weight] of Object.entries(value)) if (Number.isFinite(weight)) result.relevance[name] = weight; }
    else if (Array.isArray(model)) { if (Array.isArray(value)) result[key] = value.filter(string); }
    // A field from a newer version of the app is carried along untouched.
    else if (model === undefined || typeof value === typeof model) result[key] = value;
  }
  result.id = 'preferences';
  return result;
}

/** The repetition state of one card, worked out again from its answers. Null when the answers do not cover it. */
export function rebuildState(id, reviews, schedule) {
  const own = reviews.filter(review => !review.practice && (review.schedulerId || review.targetId) === id).sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  let state = null;
  for (const review of own) state = schedule(id, state, review.rating, new Date(review.timestamp)).card;
  return state && isUsable('states', state) ? state : null;
}

export const hasHistory = stores => Boolean(stores?.reviews?.length || stores?.states?.length);
