// What a chest costs to earn, what it holds and what a double is worth. Pure: no clock, no Math.random.
// Everything the learner is told about chances is read from the tables here, so the app cannot say one thing and do another.
import {RARITIES, RARITY_RANK} from './catalogue.js';
import {UNIT_STATUS, isLessonEntry} from '../progression.js';
import {isDaily} from '../session-journal.js';

export const CHESTS = {
  tre: {label: 'Trekiste', a: 'en trekiste', cards: 3, odds: {vanlig: 70, sjelden: 24, epos: 5, legende: 1}},
  solv: {label: 'Sølvkiste', a: 'en sølvkiste', cards: 4, odds: {vanlig: 56, sjelden: 31, epos: 10, legende: 3}},
  gull: {label: 'Gullkiste', a: 'en gullkiste', cards: 5, odds: {vanlig: 42, sjelden: 36, epos: 16, legende: 6}},
  stjerne: {label: 'Stjernekiste', a: 'en stjernekiste', cards: 5, odds: {vanlig: 42, sjelden: 36, epos: 16, legende: 6}, sure: 'epos'}
};
/** At the latest this many cards after the previous one, the next card is at least of this rarity. */
export const GUARANTEE = {epos: 12, legende: 60};
/** What a double gives, and what a chosen card costs: always five doubles of the same rarity. */
export const DUST = {vanlig: 10, sjelden: 25, epos: 60, legende: 150};
export const priceOf = rarity => DUST[rarity] * 5;

export const ANSWERS_PER_CHEST = 25;
export const DAY_MILESTONES = [3, 7, 14, 30, 50, 75, 100];
export const DAYS_AFTER = 50;
export const MISSING_WEIGHT = 4;
export const RECENT_WEIGHT = 4;
export const OWN_SET_WEIGHT = 16;
export const RECENT_DAYS = 14;
export const WELCOME_MAX = 5;

// ---------- Chance from a name ----------

function hash(text) {
  let value = 2166136261;
  for (let i = 0; i < text.length; i++) { value ^= text.charCodeAt(i); value = Math.imul(value, 16777619); }
  return value >>> 0;
}
/** Numbers in [0, 1) that depend only on the text, so a chest holds the same cards however often it is worked out. */
export function seeded(text) {
  let state = hash(text);
  return () => {
    state = (state + 0x6D2B79F5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function weighted(items, weight, random) {
  const total = items.reduce((sum, item) => sum + weight(item), 0);
  let at = random() * total;
  for (const item of items) { at -= weight(item); if (at < 0) return item; }
  return items.at(-1);
}

// ---------- Earning ----------

const dayOf = value => { const d = new Date(value); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const valid = value => Number.isFinite(new Date(value).getTime());
const byTime = (a, b) => String(a.at).localeCompare(String(b.at));

/** Correct on one's own: no hint, not learned first, graded by Atlas and not the second try in the same quiz. */
export const isIndependent = review => review?.correct === true && !review.usedHint && !review.learnedFirst && !review.selfApproved && !review.sessionRetry;

const milestones = days => { const list = DAY_MILESTONES.filter(day => day <= days); for (let day = DAY_MILESTONES.at(-1) + DAYS_AFTER; day <= days; day += DAYS_AFTER) list.push(day); return list; };

/**
 * Everything the history has earned so far, each with a key that stays the same for ever. The ledger decides
 * what is new, so it does not matter when this runs, how often, or whether the phone had a network.
 */
export function earnedEvents({sessions = [], reviews = [], progress = null, units = []}) {
  const events = [];
  // The active copy of a finished session has no completedAt; the archived one does, and wins.
  const finished = new Map();
  for (const session of sessions) {
    if (!session?.sessionId || session.status !== 'completed' || !isDaily(session)) continue;
    const at = session.completedAt || session.updatedAt || session.startedAt;
    if (valid(at) && (!finished.has(session.sessionId) || session.completedAt)) finished.set(session.sessionId, {session, at});
  }
  const days = new Set();
  for (const {session, at} of [...finished.values()].sort(byTime)) {
    const answered = new Set((session.results || []).filter(result => result?.id && !result.lesson && !isLessonEntry(result)).map(result => result.id)).size;
    if (!answered) continue;
    const extra = days.has(dayOf(at));
    days.add(dayOf(at));
    events.push({key: `session:${session.sessionId}`, at, type: extra || answered < 8 ? 'tre' : answered < 15 ? 'solv' : 'gull', from: 'session', label: extra ? 'Et ekstra kapittel' : 'Dagens økt'});
  }
  const history = reviews.filter(review => review && valid(review.timestamp)).sort((a, b) => String(a.timestamp).localeCompare(String(b.timestamp)));
  const correct = history.filter(isIndependent);
  for (let count = ANSWERS_PER_CHEST; count <= correct.length; count += ANSWERS_PER_CHEST)
    events.push({key: `answers:${count}`, at: correct[count - 1].timestamp, type: 'tre', from: 'answers', label: `${count} riktige uten hjelp`});
  // Days with practice, not days in a row: a day off costs nothing.
  const practised = [];
  for (const review of history) if (dayOf(review.timestamp) !== practised.at(-1)?.day) practised.push({day: dayOf(review.timestamp), at: review.timestamp});
  for (const count of milestones(practised.length))
    events.push({key: `days:${count}`, at: practised[count - 1].at, type: 'stjerne', from: 'days', label: `${count} dager med øving`});
  for (const unit of units) {
    const row = progress?.units?.get(unit.id), rank = UNIT_STATUS[row?.status]?.rank || 0;
    const at = valid(row?.lastActivity) && row.lastActivity ? row.lastActivity : history.at(-1)?.timestamp || '';
    if (rank >= UNIT_STATUS.grounded.rank) events.push({key: `unit:${unit.id}`, at, type: 'solv', from: 'unit', unitId: unit.id, set: unit.domainId, label: `${unit.title}: grunnlaget sitter`});
    if (rank >= UNIT_STATUS.secure.rank) events.push({key: `secure:${unit.id}`, at, type: 'gull', from: 'unit', unitId: unit.id, set: unit.domainId, label: `${unit.title}: sitter godt`});
  }
  return events.sort(byTime);
}

/** The one-time thanks for what was learned before the chests came: at most five, however long the history is. */
export function welcomeChests(events, reviews) {
  if (!reviews.length) return [];
  const topics = events.filter(event => event.key.startsWith('unit:')).length;
  const count = Math.min(WELCOME_MAX, 1 + Math.floor(reviews.filter(isIndependent).length / 100) + Math.floor(topics / 4));
  return Array.from({length: count}, (_, index) => ({key: `welcome:${index + 1}`, type: index ? 'solv' : 'gull', from: 'welcome', label: 'For det du alt har lært'}));
}

// ---------- Contents ----------

/** How much a set counts in a draw. Sets count the same however many cards they hold. */
export function setWeights(catalogue, recentDomains = new Set()) {
  return new Map(catalogue.sets.map(set => [set.id, set.domains.some(id => recentDomains.has(id)) ? RECENT_WEIGHT : 1]));
}

/**
 * The cards in one chest, decided when it is granted. `has` answers whether the learner already has a card,
 * counting the ones waiting in other unopened chests. `dry` counts cards since the last Epos and the last Legende.
 */
export function drawCards({chest, catalogue, has = () => false, recentDomains = new Set(), dry = {epos: 0, legende: 0}, count = CHESTS[chest.type].cards}) {
  const random = seeded(chest.id), kind = CHESTS[chest.type], weights = setWeights(catalogue, recentDomains);
  const since = {epos: dry.epos || 0, legende: dry.legende || 0}, cards = [], taken = new Set();
  const pick = rarity => {
    // An empty rarity (a small package) falls back to the nearest commoner one, then to anything.
    let pool = [];
    for (let rank = RARITY_RANK[rarity]; rank >= 0 && !pool.length; rank--) pool = catalogue.cards.filter(card => card.rarity === RARITIES[rank].id && !taken.has(card.id));
    if (!pool.length) pool = catalogue.cards.filter(card => !taken.has(card.id));
    if (!pool.length) return null;
    // First a set, then a card in it: a set with 130 cards is not drawn more often than one with six.
    // A set where only doubles are left counts a quarter.
    const sets = [...new Set(pool.map(card => card.set))].sort();
    const missing = new Set(pool.filter(card => !has(card.id)).map(card => card.set));
    const set = weighted(sets, id => (catalogue.setById.get(id)?.domains.includes(chest.set) ? OWN_SET_WEIGHT : weights.get(id) || 1) * (missing.has(id) ? MISSING_WEIGHT : 1), random);
    return weighted(pool.filter(card => card.set === set), card => has(card.id) ? 1 : MISSING_WEIGHT, random);
  };
  const keep = card => {
    if (!card) return;
    taken.add(card.id); cards.push(card);
    const rank = RARITY_RANK[card.rarity];
    since.epos = rank >= RARITY_RANK.epos ? 0 : since.epos + 1;
    since.legende = rank >= RARITY_RANK.legende ? 0 : since.legende + 1;
  };
  // A chest earned with a topic holds that topic's own card first, if it is still missing.
  const topic = chest.unitId && catalogue.byId.get(`unit:${chest.unitId}`);
  if (topic && !has(topic.id)) keep(topic);
  while (cards.length < count) {
    const last = cards.length === count - 1, best = Math.max(-1, ...cards.map(card => RARITY_RANK[card.rarity]));
    let floor = 0;
    if (kind.sure && last && best < RARITY_RANK[kind.sure]) floor = RARITY_RANK[kind.sure];
    if (since.epos >= GUARANTEE.epos - 1) floor = Math.max(floor, RARITY_RANK.epos);
    if (since.legende >= GUARANTEE.legende - 1) floor = RARITY_RANK.legende;
    const rarity = weighted(RARITIES.slice(floor), item => kind.odds[item.id], random).id;
    const card = pick(rarity);
    if (!card) break;
    keep(card);
  }
  // The best card is turned last, unless it is the topic's own.
  const first = topic && cards[0] === topic ? [topic] : [];
  const rest = cards.filter(card => !first.includes(card)).map((card, index) => ({card, index})).sort((a, b) => RARITY_RANK[a.card.rarity] - RARITY_RANK[b.card.rarity] || a.index - b.index).map(row => row.card);
  return {cards: [...first, ...rest].map(card => card.id), dry: since};
}
