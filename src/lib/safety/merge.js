// Brings two histories together: this phone and another one, or now and an older copy. Nothing the learner has
// answered on either side is lost, and nothing is counted twice.
import {PERSONAL_STORES} from '../storage.js';
import {mergeRecords as mergeChests} from '../chests/record.js';
import {mergeRecords as mergeLexicon} from '../leksikon/record.js';
import {mergeRecords as mergeMemory} from '../hukommelse/record.js';
import {mergeRecords as mergeListening} from '../lytt/record.js';
import {isGameRecord, mergeGames} from '../games/record.js';
import {CHECK_RECORD, FETCHED_RECORD, hasHistory} from './records.js';

const latest = session => session?.updatedAt || session?.completedAt || session?.startedAt || '';
const FETCHED_LIMIT = 8000000;

/** Whichever side the card was last answered on has the repetition plan that counts. */
const laterState = (mine, theirs) => {
  const a = mine.last_review || '', b = theirs.last_review || '';
  return b > a || (a === b && theirs.reps > mine.reps) ? theirs : mine;
};

/** The same session on both sides: finished beats unfinished, then the one that came further, then the later one. */
function furtherSession(mine, theirs) {
  const done = session => Number(session.status === 'completed');
  const order = done(theirs) - done(mine) || (theirs.index || 0) - (mine.index || 0) || latest(theirs).localeCompare(latest(mine));
  return order > 0 ? theirs : mine;
}

function mergeSessions(mine, theirs) {
  const saved = new Map(), active = rows => rows.find(row => row.id === 'active');
  const add = session => { if (!session) return; const known = saved.get(session.id); saved.set(session.id, known ? furtherSession(known, session) : session); };
  for (const session of [...mine, ...theirs]) if (session.id !== 'active') add(session);
  const here = active(mine), there = active(theirs);
  let current = here || there;
  if (here && there) {
    if (here.sessionId === there.sessionId) current = furtherSession(here, there);
    else {
      const unfinished = session => session.status === 'active';
      current = unfinished(there) && (!unfinished(here) || latest(there) > latest(here)) ? there : here;
      // The other one is put aside, as when a new quiz is started, and can be continued from I dag.
      const aside = current === here ? there : here;
      if (aside.sessionId) add({...aside, id: aside.sessionId});
    }
  }
  return current ? [current, ...saved.values()] : [...saved.values()];
}

function mergeFetched(mine, theirs) {
  const records = [...mine.records], known = new Set(records.map(row => row.entityId));
  let size = records.reduce((sum, row) => sum + (row.media?.bytes || 0), 0);
  for (const row of theirs.records) {
    const bytes = row.media?.bytes || 0;
    if (known.has(row.entityId) || size + bytes > FETCHED_LIMIT) continue;
    records.push(row); size += bytes;
  }
  return {...mine, records};
}

/**
 * How two versions of one record in `settings` become one. A new feature that keeps a record of its own adds its
 * rule here. Without a rule the record with the higher version wins, and otherwise the one on this phone.
 */
export const RECORD_RULES = {
  // The choices made on this phone stay, unless it is new and has none.
  preferences: (mine, theirs, {fresh}) => fresh ? theirs : mine,
  [CHECK_RECORD]: mine => mine,
  [FETCHED_RECORD]: mergeFetched,
  chests: (mine, theirs) => mergeChests(mine, theirs),
  leksikon: mergeLexicon,
  hukommelse: mergeMemory,
  lytt: mergeListening
};
// Every game keeps its record in the same form, so one rule covers them all, also games this version does not have.
const ruleFor = id => RECORD_RULES[id] || (isGameRecord(id) ? mergeGames : byVersion);
const byVersion = (mine, theirs) => (Number(theirs.version) || 0) > (Number(mine.version) || 0) ? theirs : mine;

function mergeSettings(mine, theirs, context) {
  const result = new Map(mine.map(item => [item.id, item]));
  for (const item of theirs) {
    const known = result.get(item.id);
    // Never taken from the other side: when this phone last looked for new content.
    if (!known && item.id === CHECK_RECORD) continue;
    result.set(item.id, known ? ruleFor(item.id)(known, item, context) : item);
  }
  // A side with answers but no chests (a copy from before 1.12.0, or chests switched off) has not had them counted.
  const chests = result.get('chests');
  const missing = side => !side.settings.some(item => item.id === 'chests') && side.reviews.length > 0;
  if (chests && (missing(context.theirs) || missing(context.mine))) result.set('chests', mergeChests(chests, null, {uncounted: true}));
  return [...result.values()];
}

const complete = stores => Object.fromEntries(PERSONAL_STORES.map(name => [name, stores?.[name] || []]));

export function mergeStores(mineSaved, theirsSaved) {
  const mine = complete(mineSaved), theirs = complete(theirsSaved);
  const union = (store, choose) => {
    const rows = new Map(mine[store].map(row => [row.id, row]));
    for (const row of theirs[store]) rows.set(row.id, rows.has(row.id) ? choose(rows.get(row.id), row) : row);
    return [...rows.values()];
  };
  return {
    settings: mergeSettings(mine.settings, theirs.settings, {mine, theirs, fresh: !hasHistory(mine)}),
    states: union('states', laterState),
    reviews: union('reviews', kept => kept).sort((a, b) => a.timestamp.localeCompare(b.timestamp)),
    sessions: mergeSessions(mine.sessions, theirs.sessions),
    logs: union('logs', kept => kept).sort((a, b) => a.timestamp.localeCompare(b.timestamp)).slice(-100)
  };
}

/** What is on one side only, so the learner can see what each choice means. */
export function compareStores(mine, theirs) {
  const here = new Set((mine?.reviews || []).map(row => row.id)), there = new Set((theirs?.reviews || []).map(row => row.id));
  return {onlyHere: [...here].filter(id => !there.has(id)).length, onlyThere: [...there].filter(id => !here.has(id)).length};
}
