// The learner's chests, cards and dust: one record in `settings`, so backup and restore carry it like the
// rest. Every change is made by a pure function here and stored in a single database transaction, so two
// calls at the same moment cannot give the same chest twice.
import {RARITIES, RARITY_RANK} from './catalogue.js';
import {CHESTS, DUST, GUARANTEE, drawCards, earnedEvents, priceOf, welcomeChests} from './rules.js';

export const RECORD_ID = 'chests';
export const RECORD_VERSION = 1;
export const OPENED_KEPT = 30;

const object = value => value && typeof value === 'object' && !Array.isArray(value) ? value : null;
const whole = (value, max = Infinity) => Number.isInteger(value) && value >= 0 ? Math.min(value, max) : 0;
const text = (value, max = 160) => typeof value === 'string' ? value.slice(0, max) : '';

export const emptyRecord = () => ({id: RECORD_ID, version: RECORD_VERSION, ledger: [], chests: [], owned: {}, dust: 0, dry: {epos: 0, legende: 0}, showing: ''});

/**
 * The saved record, checked field by field: a damaged part is dropped and the rest is kept. Null when there is
 * none. A record from a newer version of the app is marked `locked` and must never be written over.
 */
export function readRecord(saved) {
  const value = object(saved);
  if (!value) return null;
  if (Number(value.version) > RECORD_VERSION) return {...emptyRecord(), locked: true};
  const record = emptyRecord();
  const chests = new Map();
  for (const item of Array.isArray(value.chests) ? value.chests : []) {
    if (!object(item) || typeof item.id !== 'string' || !item.id || !CHESTS[item.type] || !Array.isArray(item.cards) || chests.has(item.id)) continue;
    const cards = item.cards.filter(id => typeof id === 'string' && id);
    if (!cards.length) continue;
    const results = Array.isArray(item.results) ? item.results.filter(row => object(row) && typeof row.id === 'string').map(row => ({id: row.id, new: row.new === true, dust: whole(row.dust)})) : null;
    chests.set(item.id, {id: item.id, type: item.type, from: text(item.from, 20), label: text(item.label), at: text(item.at, 40), cards, ...(item.openedAt ? {openedAt: text(item.openedAt, 40), results: results || []} : {})});
  }
  record.chests = [...chests.values()];
  // A chest that exists has been granted, even if the ledger was damaged.
  record.ledger = [...new Set([...(Array.isArray(value.ledger) ? value.ledger.filter(key => typeof key === 'string' && key) : []), ...record.chests.map(chest => chest.id.replace(/^chest:/, ''))])];
  record.lost = !Array.isArray(value.ledger);
  for (const [id, item] of Object.entries(object(value.owned) || {})) {
    if (!object(item)) continue;
    record.owned[id] = {n: Math.max(1, whole(item.n)), at: text(item.at, 40), title: text(item.title), ...(item.seen === false ? {seen: false} : {}), ...(whole(item.paid) ? {paid: whole(item.paid)} : {})};
  }
  record.dust = whole(value.dust);
  const dry = object(value.dry) || {};
  record.dry = {epos: whole(dry.epos, GUARANTEE.epos), legende: whole(dry.legende, GUARANTEE.legende)};
  record.showing = chests.get(value.showing)?.openedAt ? value.showing : '';
  return record;
}

const write = ({locked, lost, ...record}) => record;
export const waitingChests = record => (record?.chests || []).filter(chest => !chest.openedAt);
/** A chest that was opened, but whose cards the learner has not yet looked through to the end. */
export const unfinishedChest = record => record?.showing ? record.chests.find(chest => chest.id === record.showing) || null : null;

/**
 * Gives every chest the history has earned and the ledger does not hold. The first time ever, what was earned
 * before is written off against a few welcome chests instead.
 */
export function grantEarned(saved, {history, catalogue, recentDomains = new Set(), now}) {
  let record = readRecord(saved);
  if (record?.locked || !catalogue?.cards.length) return {record, granted: [], changed: false};
  const events = earnedEvents(history), first = !record;
  let due;
  if (first || record.lost) {
    record = first ? emptyRecord() : record;
    record.ledger = [...new Set([...record.ledger, ...events.map(event => event.key)])];
    due = first ? welcomeChests(events, history.reviews || []) : [];
  } else {
    const known = new Set(record.ledger);
    due = events.filter(event => !known.has(event.key));
  }
  const changed = first || Boolean(record.lost) || due.length > 0;
  if (!changed) return {record: write(record), granted: [], changed: false};
  const reserved = new Set(waitingChests(record).flatMap(chest => chest.cards));
  let dry = record.dry;
  const granted = due.map(event => {
    const chest = {id: `chest:${event.key}`, type: event.type, from: event.from, label: event.label, at: now};
    const drawn = drawCards({chest: {...chest, set: event.set, unitId: event.unitId}, catalogue, recentDomains, dry, has: id => Boolean(record.owned[id]) || reserved.has(id)});
    dry = drawn.dry;
    for (const id of drawn.cards) reserved.add(id);
    return {...chest, cards: drawn.cards};
  });
  record = {...record, dry, ledger: [...record.ledger, ...due.map(event => event.key)], chests: [...record.chests, ...granted]};
  return {record: write(record), granted, changed};
}

/** A card that has left Atlas since the chest was granted is replaced by one of the same chest's odds. */
function presentCards(chest, record, catalogue) {
  const known = chest.cards.filter(id => catalogue.byId.has(id));
  if (known.length === chest.cards.length) return known;
  const spare = drawCards({chest: {id: `${chest.id}:ny`, type: chest.type}, catalogue, has: id => Boolean(record.owned[id]) || known.includes(id), count: chest.cards.length + known.length}).cards.filter(id => !known.includes(id));
  return [...known, ...spare].slice(0, chest.cards.length);
}

/** Opens a chest: the cards are the learner's from this moment. Opening the same chest again changes nothing. */
export function openRecord(saved, chestId, {catalogue, now}) {
  const record = readRecord(saved), chest = record?.chests.find(item => item.id === chestId);
  if (!record || record.locked || !chest) return {record, chest: null, changed: false};
  if (chest.openedAt) return {record: write(record), chest, changed: false};
  const owned = {...record.owned};
  let dust = record.dust;
  const results = presentCards(chest, record, catalogue).map(id => {
    const card = catalogue.byId.get(id), before = owned[id];
    const worth = before ? DUST[card.rarity] : 0;
    owned[id] = before ? {...before, n: before.n + 1, title: card.title} : {n: 1, at: now, title: card.title, seen: false};
    dust += worth;
    return {id, new: !before, dust: worth};
  });
  const opened = {...chest, cards: results.map(row => row.id), openedAt: now, results};
  const chests = record.chests.map(item => item.id === chestId ? opened : item);
  // Old opened chests are only history; the ledger remembers that they were given.
  const old = chests.filter(item => item.openedAt).sort((a, b) => b.openedAt.localeCompare(a.openedAt)).slice(OPENED_KEPT).map(item => item.id);
  return {record: write({...record, owned, dust, showing: chestId, chests: chests.filter(item => !old.includes(item.id))}), chest: opened, changed: true};
}

export function finishRecord(saved, chestId) {
  const record = readRecord(saved);
  if (!record || record.locked || record.showing !== chestId) return {record, changed: false};
  return {record: write({...record, showing: ''}), changed: true};
}

/** Marks cards as looked at, so the album stops pointing them out as new. */
export function seeRecord(saved, ids) {
  const record = readRecord(saved);
  const fresh = record && !record.locked ? ids.filter(id => record.owned[id]?.seen === false) : [];
  if (!fresh.length) return {record, changed: false};
  const owned = {...record.owned};
  for (const id of fresh) { const {seen, ...rest} = owned[id]; owned[id] = rest; }
  return {record: write({...record, owned}), changed: true};
}

/** Pays dust for a chosen card. Refused, and nothing taken, when the card is already there or the dust is short. */
export function exchangeRecord(saved, cardId, {catalogue, now}) {
  const record = readRecord(saved), card = catalogue.byId.get(cardId);
  if (!record || record.locked || !card || record.owned[cardId] || record.dust < priceOf(card.rarity)) return {record, changed: false};
  return {record: write({...record, dust: record.dust - priceOf(card.rarity), owned: {...record.owned, [cardId]: {n: 1, at: now, title: card.title, paid: priceOf(card.rarity)}}}), changed: true};
}

/**
 * One record from two phones, or from now and an older copy. A chest given on both is one chest, opened if either
 * opened it. No card disappears. Dust from chests only the other one opened is added, less what was paid there.
 * `uncounted` says that one side has answers no record has counted: the ledger is then left out, and the next
 * {@link grantEarned} writes off everything earned so far instead of giving it all at once.
 */
export function mergeRecords(mineSaved, theirsSaved, {uncounted = false} = {}) {
  const newer = [mineSaved, theirsSaved].find(value => Number(value?.version) > RECORD_VERSION);
  if (newer) return newer;
  const mine = readRecord(mineSaved), theirs = readRecord(theirsSaved);
  if (!mine || !theirs) { const one = mine || theirs; return one && write({...one, ledger: uncounted || one.lost ? null : one.ledger}); }
  const chests = new Map(mine.chests.map(chest => [chest.id, chest]));
  const here = new Set(mine.ledger), waitingHere = new Set(waitingChests(mine).map(chest => chest.id));
  const owned = {...theirs.owned, ...mine.owned};
  let dust = mine.dust;
  for (const chest of theirs.chests) {
    const known = chests.get(chest.id);
    // Given here before and no longer listed: it was opened here long ago.
    if (!known && here.has(chest.id.replace(/^chest:/, ''))) continue;
    if (chest.openedAt && (!known || waitingHere.has(chest.id))) dust += (chest.results || []).reduce((sum, row) => sum + row.dust, 0);
    if (!known || (!known.openedAt && chest.openedAt)) chests.set(chest.id, chest);
  }
  const theirLedger = new Set(theirs.ledger), listed = new Set(theirs.chests.map(chest => chest.id));
  // The other way round: waiting here, but opened there so long ago that the chest is no longer listed.
  for (const id of waitingHere) if (theirLedger.has(id.replace(/^chest:/, '')) && !listed.has(id)) chests.delete(id);
  for (const [id, item] of Object.entries(theirs.owned)) {
    const before = mine.owned[id];
    if (before) owned[id] = {...before, n: Math.max(before.n, item.n)};
    else dust -= item.paid || 0;
  }
  // One of them is the other at an earlier time: the later one has already counted everything.
  const within = (old, later) => { const keys = new Set(later.ledger), opened = new Set(later.chests.filter(chest => chest.openedAt).map(chest => chest.id));
    return old.ledger.every(key => keys.has(key)) && Object.keys(old.owned).every(id => later.owned[id]) && !old.chests.some(chest => chest.openedAt && !opened.has(chest.id) && later.chests.some(item => item.id === chest.id)); };
  const total = within(theirs, mine) ? mine.dust : within(mine, theirs) ? theirs.dust : Math.max(0, dust);
  return write({...mine, owned, dust: total, dry: {epos: Math.max(mine.dry.epos, theirs.dry.epos), legende: Math.max(mine.dry.legende, theirs.dry.legende)},
    chests: [...chests.values()], ledger: uncounted || mine.lost || theirs.lost ? null : [...new Set([...mine.ledger, ...theirs.ledger])], showing: mine.showing});
}

/** How far the collection has come. Cards that have left Atlas are kept, but do not count. */
export function collectionProgress(record, catalogue) {
  const owned = record?.owned || {};
  const sets = catalogue.sets.map(set => ({id: set.id, title: set.title, group: set.group, total: set.cards.length, have: set.cards.filter(card => owned[card.id]).length, fresh: set.cards.filter(card => owned[card.id]?.seen === false).length}));
  const rarities = RARITIES.map(rarity => ({...rarity, total: catalogue.cards.filter(card => card.rarity === rarity.id).length, have: catalogue.cards.filter(card => card.rarity === rarity.id && owned[card.id]).length}));
  return {have: sets.reduce((sum, set) => sum + set.have, 0), total: catalogue.cards.length, sets, rarities,
    retired: Object.entries(owned).filter(([id]) => !catalogue.byId.has(id)).map(([id, item]) => ({id, title: item.title}))};
}

export const bestRarity = (cards, catalogue) => cards.map(id => catalogue.byId.get(id)?.rarity || 'vanlig').sort((a, b) => RARITY_RANK[b] - RARITY_RANK[a])[0] || 'vanlig';
