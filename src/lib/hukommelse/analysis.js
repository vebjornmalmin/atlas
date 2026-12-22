// Finds what this learner mixes up, what is slipping and what does not stick. Pure: the history, the cards and the time go
// in, and nothing is written. Everything it says can be counted in the answers; with few answers it says so.
import {gradeAnswer} from '../progression.js';
import {normalizeAnswer} from '../exercises.js';
import {factKey} from '../journey.js';
import {SEEN_HOURS} from './rule.js';
import {calibration, estimate, factMemory, memoryCurve, recallAfter, recallNow, traceMemory} from './model.js';

const DAY = 86400000;
/** Below this, a card is about to slip: four out of five. */
export const SLIP = 0.8;
export const SOON_DAYS = 7;
/** Missed again and again: at least so many times, on so many days, and at least half of the last answers. */
export const STUCK = {misses: 4, days: 3, last: 6, share: 0.5};
/** The same two things mixed up this many times is a pattern. Once is only something that happened. */
export const PATTERN = 2;
/** So many cards with a plan before the number of remembered cards means anything. */
export const ENOUGH_CARDS = 20;

const day = value => { const d = new Date(value); return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`; };
/** Answers in the same quiz are one occasion; a second try there is not a new mistake. */
const occasion = review => String(review.id).replace(/:[^:]*$/, '');
const alone = review => review.correct === true && !review.usedHint && !review.learnedFirst && !review.nearAnswer;
const plainCard = target => ['recall', 'recognition'].includes(target.mode) && target.answerFormat !== 'explanation' && target.answer != null && target.prompt && !String(target.id).endsWith(':recognition');
const exact = target => ['year', 'number'].includes(target.answerFormat) || /^-?\d+([.,]\d+)?$/.test(String(target.answer).trim());

// ---------- Mix-ups ----------

/** The thing a card asks for. Years and numbers only mean the same within one topic. */
export const thingOf = target => exact(target) ? `tall:${target.unitId || target.collectionIds?.[0] || ''}:${normalizeAnswer(target.answer)}` : `svar:${normalizeAnswer(target.answer)}`;

/** Looks up what a wrong answer could mean: another card's answer, or a name Atlas knows. */
export function createLookup(targets, knownNames = null) {
  const cards = new Map(), byAnswer = new Map(), near = new Map(), slips = new Map(), places = new Map();
  const add = (map, key, value) => { if (!map.has(key)) map.set(key, []); map.get(key).push(value); };
  for (const target of targets) {
    if (['map', 'outline'].includes(target.mode)) { places.set(`${target.datasetId}:${normalizeAnswer(target.answer)}`, target); places.set(`#${target.datasetId}:${target.regionId}`, target); }
    if (!plainCard(target)) continue;
    add(cards, thingOf(target), target);
    for (const text of new Set([target.answer, ...(target.acceptedAnswers || []), ...(target.aliases || [])].map(normalizeAnswer))) if (text) add(byAnswer, text, target);
    add(near, target.unitId || target.collectionIds?.[0], target);
    if (target.domainId) add(near, target.domainId, target);
  }
  const closest = (found, asked) => found.find(item => item.unitId && item.unitId === asked.unitId) || found.find(item => (item.domainId || item.collectionIds?.[0]) === (asked.domainId || asked.collectionIds?.[0])) || found[0];
  const thing = target => ({key: thingOf(target), label: `${target.answer}${target.numberUnit ? ` ${target.numberUnit}` : ''}`});
  return {
    cardsFor: key => cards.get(key) || [],
    thing,
    place: (datasetId, name) => places.get(`${datasetId}:${normalizeAnswer(name)}`) || null,
    region: (datasetId, id) => places.get(`#${datasetId}:${id}`) || null,
    /** {key, label}, or null when the answer does not name anything Atlas knows. */
    meant(asked, given) {
      const text = normalizeAnswer(given), own = thingOf(asked);
      if (!text) return null;
      const found = (byAnswer.get(text) || []).filter(target => thingOf(target) !== own && (!exact(target) || (target.unitId || target.collectionIds?.[0]) === (asked.unitId || asked.collectionIds?.[0])) && exact(target) === exact(asked));
      if (found.length) return thing(closest(found, asked));
      if (exact(asked)) return null;
      if (asked.mode === 'recall' && !knownNames?.has(text)) {
        // A name spelled a little wrong still names the other thing.
        const place = `${asked.domainId || asked.collectionIds?.[0]}|${own}|${text}`;
        if (!slips.has(place)) slips.set(place, closest([asked.unitId, asked.domainId, asked.collectionIds?.[0]].flatMap(id => near.get(id) || []).filter(target => !exact(target) && target.mode === 'recall' && thingOf(target) !== own && gradeAnswer(target, given, knownNames).correct === true), asked) || null);
        return slips.get(place) ? thing(slips.get(place)) : null;
      }
      return {key: `svar:${text}`, label: String(given)};
    }
  };
}

const placeOf = target => ({key: `sted:${target.datasetId}:${target.regionId}`, label: String(target.answer)});

/** Every mix-up in one wrong answer: [[asked thing, answered thing]]. */
function mixUps(review, target, lookup) {
  if (['map', 'outline'].includes(target.mode)) {
    // A place is tapped on the map, and written when only the outline is shown.
    const id = typeof review.givenId === 'string' ? review.givenId : lookup.place(target.datasetId, review.given)?.regionId;
    return id && id !== target.regionId && typeof review.given === 'string' ? [[placeOf(target), {key: `sted:${target.datasetId}:${id}`, label: lookup.region(target.datasetId, id)?.answer || review.given}]] : [];
  }
  if (target.mode === 'matching' && target.unitId) {
    const pairs = new Map((target.pairs || []).map(pair => [pair.id, pair])), thing = pair => ({key: `par:${target.id}:${pair.id}`, label: String(pair.label)}), seen = new Set();
    // Two swapped lines are one mix-up, not two.
    return (Array.isArray(review.givenPairs) ? review.givenPairs : []).flatMap(row => {
      const [a, b] = Array.isArray(row) ? [pairs.get(row[0]), pairs.get(row[1])] : [], key = a && b && [a.id, b.id].sort().join('|');
      if (!key || a === b || seen.has(key)) return [];
      seen.add(key); return [[thing(a), thing(b)]];
    });
  }
  if (!plainCard(target) && !String(target.id).endsWith(':recognition') || typeof review.given !== 'string' || !['recall', 'recognition'].includes(target.mode)) return [];
  const other = lookup.meant(target, review.given);
  return other && other.key !== thingOf(target) ? [[lookup.thing(target), other]] : [];
}

/**
 * Things that have been mixed up, whichever way round: {key, a, b, times, aToB, bToA, last, asked, both, pattern}.
 * `a` is what was asked for most. A pair leaves the list once every card it happened on has been answered right
 * without help on two later occasions.
 */
export function findMixUps(answers, byId, lookup) {
  const pairs = new Map(), right = new Map();
  for (const review of answers) {
    const target = byId.get(review.targetId);
    if (!target) continue;
    if (alone(review)) { if (!right.has(target.id)) right.set(target.id, []); right.get(target.id).push(review); continue; }
    if (review.correct !== false) continue;
    for (const [asked, given] of mixUps(review, target, lookup)) {
      const key = [asked.key, given.key].sort().join('|');
      if (!pairs.has(key)) pairs.set(key, {key, things: new Map(), hits: new Map()});
      const pair = pairs.get(key), hit = `${occasion(review)}|${target.id}`;
      if (!pair.things.has(asked.key)) pair.things.set(asked.key, asked);
      if (!pair.things.has(given.key)) pair.things.set(given.key, given);
      if (!pair.hits.has(hit)) pair.hits.set(hit, {asked: asked.key, target, at: review.timestamp});
    }
  }
  const result = [];
  for (const {key, things, hits} of pairs.values()) {
    const all = [...hits.values()], lastOn = new Map();
    for (const hit of all) if (!(lastOn.get(hit.target.id)?.at > hit.at)) lastOn.set(hit.target.id, hit);
    const settled = [...lastOn.values()].every(hit => new Set((right.get(hit.target.id) || []).filter(review => review.timestamp > hit.at).map(occasion)).size >= 2);
    if (settled) continue;
    const count = id => all.filter(hit => hit.asked === id).length;
    const [a, b] = [...things.values()].sort((x, y) => count(y.key) - count(x.key) || (x.key < y.key ? -1 : 1));
    const asked = [...new Map([...all].reverse().map(hit => [hit.target.id, hit.target])).values()];
    result.push({key, a, b, times: all.length, aToB: count(a.key), bToA: count(b.key), last: all.reduce((max, hit) => hit.at > max ? hit.at : max, ''), asked,
      // Both sides can be asked about: then it is two things, and otherwise one question with a tempting wrong answer.
      both: a.key.startsWith('svar:') || a.key.startsWith('tall:') ? lookup.cardsFor(a.key).length > 0 && lookup.cardsFor(b.key).length > 0 : true, pattern: all.length >= PATTERN});
  }
  return result.sort((x, y) => y.times - x.times || y.last.localeCompare(x.last) || (x.key < y.key ? -1 : 1));
}

// ---------- Missed again and again ----------

export const TRAINABLE = ['recall', 'recognition', 'matching', 'timeline', 'map', 'outline'];
/** Cards that do not stick: {target, misses, asked, days, last}. The last two right without help on two days takes a card off. */
export function findStuck(answers, byId) {
  const cards = new Map();
  for (const review of answers) {
    const target = byId.get(review.targetId);
    if (!target || review.sessionRetry || !TRAINABLE.includes(target.mode)) continue;
    const key = factKey(target);
    if (!cards.has(key)) cards.set(key, []);
    cards.get(key).push({target, right: alone(review), missed: review.rating === 1 || review.correct === false, day: day(review.timestamp), at: review.timestamp});
  }
  const result = [];
  for (const [key, rows] of cards) {
    const missed = rows.filter(row => row.missed), latest = rows.slice(-STUCK.last), [before, last] = rows.slice(-2);
    if (missed.length < STUCK.misses || new Set(missed.map(row => row.day)).size < STUCK.days) continue;
    if (latest.filter(row => row.missed).length < latest.length * STUCK.share) continue;
    if (before.right && last.right && before.day !== last.day) continue;
    result.push({key, target: rows.at(-1).target, misses: missed.length, asked: rows.length, days: new Set(missed.map(row => row.day)).size, last: missed.at(-1).at});
  }
  return result.sort((a, b) => b.misses / b.asked - a.misses / a.asked || b.misses - a.misses || (a.key < b.key ? -1 : 1));
}

// ---------- About to slip ----------

/** Lowest first: due cards below the limit now, and the ones that get there within a week if nothing is done. */
export function findSlipping(facts, now) {
  const rows = facts.filter(fact => fact.target.mode !== 'listen').map(fact => ({key: fact.key, target: fact.target, chance: recallNow(fact, now), due: new Date(fact.state?.due).getTime(), last: fact.events.at(-1)}));
  return {
    slipping: rows.filter(row => row.chance < SLIP && row.due <= now).sort((a, b) => a.chance - b.chance || (a.key < b.key ? -1 : 1)),
    soon: rows.filter(row => row.chance >= SLIP && recallAfter((now + SOON_DAYS * DAY - row.last.at) / DAY, row.last.stability) < SLIP).sort((a, b) => a.chance - b.chance || (a.key < b.key ? -1 : 1))
  };
}

export const RESCUE_SIZE = 8;
/** The cards for one rescue round. A card whose answer has just been read is not a memory test, and neither is one another card gives away. */
export function rescueRound(slipping, seen = new Set(), size = RESCUE_SIZE) {
  const round = [];
  let shown = ' ';
  for (const {key, target} of slipping) {
    if (round.length >= size) break;
    const answers = [target.answer, ...(target.acceptedAnswers || [])].map(normalizeAnswer).filter(text => text.length >= 3);
    if (seen.has(key) || target.answerFormat !== 'explanation' && answers.some(text => shown.includes(` ${text} `))) continue;
    round.push(target);
    shown += `${normalizeAnswer(`${target.prompt} ${target.answer} ${target.explanation || ''}`)} `;
  }
  return round;
}

// ---------- All of it ----------

/** Everything the page shows. `curriculum` gives the subjects; cards outside it are shown together. */
export function analyse({targets, states = [], reviews = [], curriculum = null, knownNames = null, now = new Date()}) {
  const at = new Date(now).getTime(), byId = new Map(targets.map(target => [target.id, target]));
  const answers = reviews.filter(review => typeof review?.targetId === 'string' && Number.isFinite(new Date(review.timestamp).getTime())).sort((a, b) => a.timestamp < b.timestamp ? -1 : a.timestamp > b.timestamp ? 1 : 0);
  const chains = traceMemory(targets, states, answers), facts = factMemory(chains), fit = calibration(chains);
  const total = estimate(facts, at, fit.ready ? fit.gap : 0), {slipping, soon} = findSlipping(facts, at);
  const groups = new Map();
  for (const fact of facts) { const id = fact.target.unitId ? fact.target.domainId : ''; if (!groups.has(id)) groups.set(id, []); groups.get(id).push(fact); }
  const subjects = [...(curriculum?.domains || []).map(domain => ({id: domain.id, title: domain.title})), {id: '', title: 'Kart, registre og annet'}]
    .filter(subject => groups.has(subject.id)).map(subject => ({...subject, ...estimate(groups.get(subject.id), at)})).sort((a, b) => a.share - b.share);
  const wrong = answers.filter(review => review.correct === false && byId.has(review.targetId));
  // Cards answered in the last hours: the answer has just been on the screen.
  const recent = new Set();
  for (let i = answers.length - 1; i >= 0 && at - new Date(answers[i].timestamp) < SEEN_HOURS * 3600000; i--) { const target = byId.get(answers[i].targetId); if (target) recent.add(factKey(target)); }
  return {at, recent, answers: answers.length, total, curve: memoryCurve(facts, at), subjects, fit, slipping, soon,
    mixUps: findMixUps(answers, byId, createLookup(targets, knownNames)), stuck: findStuck(answers, byId),
    wrong: wrong.length, wrongKept: wrong.filter(review => review.given || review.givenPairs).length, since: answers.find(review => review.given || review.givenPairs)?.timestamp || ''};
}
