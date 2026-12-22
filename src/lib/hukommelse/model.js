// What Atlas believes is remembered. The numbers come from the same model as the repetition plan (FSRS): the longer
// since a card was last counted, and the less it had settled, the smaller the chance of answering it without help.
import {generatorParameters} from 'ts-fsrs';
import {schedulingIndex, scheduleReview} from '../learning.js';
import {schedulingKey} from '../knowledge-model.js';
import {factKey} from '../journey.js';

const DAY = 86400000;
const DECAY = generatorParameters({request_retention: 0.9, enable_fuzz: false, enable_short_term: false}).w.at(-1);
const FACTOR = Math.pow(0.9, -1 / DECAY) - 1;

/** The chance of answering right without help after `days`, for a card with this stability. 90 % when days = stability. */
export const recallAfter = (days, stability) => stability > 0 ? Math.pow(1 + FACTOR * Math.max(0, days) / stability, -DECAY) : 0;

const time = value => new Date(value).getTime();
const known = (log, name) => Number.isFinite(log?.[name]) && log[name] > 0;

/**
 * Every card's counted answers in order, with how settled it was after each one:
 * chains: Map(schedulingKey → {target, events: [{at, stability, review}], state}).
 * An answer's log holds the stability it started from, so the one before is read from it. What is missing is worked
 * out again from the ratings.
 */
export function traceMemory(targets, states, reviews) {
  const byId = new Map(targets.map(target => [target.id, target])), index = schedulingIndex(targets, states, reviews), chains = new Map();
  const counted = reviews.filter(review => !review.practice && byId.has(review.targetId) && Number.isFinite(time(review.timestamp)));
  for (const review of counted.sort((a, b) => a.timestamp < b.timestamp ? -1 : a.timestamp > b.timestamp ? 1 : 0)) {
    const target = byId.get(review.targetId), key = schedulingKey(target);
    if (!chains.has(key)) chains.set(key, {target, events: [], state: index.get(key) || null});
    const chain = chains.get(key);
    chain.target = target;
    chain.events.push({at: time(review.timestamp), stability: 0, review});
  }
  for (const chain of chains.values()) {
    const {events, state} = chain;
    let replayed = null;
    const replay = i => {
      if (!replayed) {
        let card = null;
        replayed = events.map(event => { try { card = scheduleReview('replay', card, event.review.rating, new Date(event.at)).card; } catch { /* A damaged answer changes nothing. */ } return card?.stability || 0; });
      }
      return replayed[i];
    };
    events.forEach((event, i) => {
      const next = events[i + 1]?.review.log;
      if (next && next.state !== 0 && known(next, 'stability')) event.stability = next.stability;
      else if (!events[i + 1] && state?.stability > 0 && Math.abs(time(state.last_review) - event.at) < 60000) event.stability = state.stability;
      else event.stability = replay(i);
    });
    // The plan can be newer than the answers that are left, for example when some of them were lost.
    const last = state && time(state.last_review);
    if (state?.stability > 0 && last > events.at(-1).at + 60000) events.push({at: last, stability: state.stability, review: null});
  }
  for (const target of targets) {
    const key = schedulingKey(target), state = index.get(key);
    if (chains.has(key) || !(state?.stability > 0) || !Number.isFinite(time(state.last_review))) continue;
    chains.set(key, {target, events: [{at: time(state.last_review), stability: state.stability, review: null}], state});
  }
  return chains;
}

/** One row per fact. A fact asked in two ways follows the way it was asked last: [{key, target, events}]. */
export function factMemory(chains) {
  const facts = new Map();
  for (const {target, events, state} of chains.values()) {
    const key = factKey(target), fact = facts.get(key);
    if (!fact) facts.set(key, {key, target, state, events});
    else {
      if (events.at(-1).at > fact.events.at(-1).at) { fact.target = target; fact.state = state; }
      fact.events = [...fact.events, ...events].sort((a, b) => a.at - b.at);
    }
  }
  return [...facts.values()];
}

export const recallNow = (fact, now) => { const last = fact.events.at(-1); return recallAfter((now - last.at) / DAY, last.stability); };

export const HISTORY_DAYS = 84;
export const AHEAD_DAYS = 28;
/** From this many days since the first counted answer there is a curve to look at. */
export const CURVE_DAYS = 7;

/** What was remembered on each day until now, and what is left if nothing is repeated: [{at, met, held, ahead}]. */
export function memoryCurve(facts, now) {
  const first = facts.reduce((min, fact) => Math.min(min, fact.events[0].at), Infinity);
  if (!(now - first >= CURVE_DAYS * DAY)) return [];
  const back = Math.min(HISTORY_DAYS, Math.floor((now - first) / DAY)), step = Math.max(1, Math.round(back / 42)), times = [];
  for (let day = back; day > 0; day -= step) times.push({at: now - day * DAY, ahead: false});
  times.push({at: now, ahead: false});
  for (let day = 2; day <= AHEAD_DAYS; day += 2) times.push({at: now + day * DAY, ahead: true});
  const points = times.map(row => ({...row, met: 0, held: 0}));
  for (const {events} of facts) {
    let i = -1;
    for (const point of points) {
      while (i + 1 < events.length && events[i + 1].at <= point.at) i++;
      if (i < 0) continue;
      point.met++; point.held += recallAfter((point.at - events[i].at) / DAY, events[i].stability);
    }
  }
  return points;
}

export const CALIBRATION_MIN = 50;
export const BIN_MIN = 10;
const BINS = [[0, 0.7, 'under 70\u00a0%'], [0.7, 0.8, '70–80\u00a0%'], [0.8, 0.9, '80–90\u00a0%'], [0.9, 1.01, 'over 90\u00a0%']];

/**
 * How well the model has hit so far. For every counted answer after the first: what the model believed just before it,
 * and whether it was right without help. Answers the same day and explanations assessed by the learner are left out.
 */
export function calibration(chains) {
  const seen = [];
  for (const {target, events} of chains.values()) {
    if (target.answerFormat === 'explanation') continue;
    for (let i = 1; i < events.length; i++) {
      const review = events[i].review, days = (events[i].at - events[i - 1].at) / DAY;
      if (!review || days < 0.5 || !(events[i - 1].stability > 0)) continue;
      const right = review.correct === undefined ? review.rating > 1 : review.correct === true;
      seen.push({believed: recallAfter(days, events[i - 1].stability), right: right && !review.usedHint && !review.learnedFirst});
    }
  }
  const measure = rows => ({n: rows.length, believed: rows.reduce((sum, row) => sum + row.believed, 0) / rows.length, right: rows.filter(row => row.right).length / rows.length});
  if (seen.length < CALIBRATION_MIN) return {ready: false, n: seen.length, needed: CALIBRATION_MIN};
  const all = measure(seen), gap = all.right - all.believed, chance = 2 * Math.sqrt(seen.reduce((sum, row) => sum + row.believed * (1 - row.believed), 0)) / seen.length;
  return {ready: true, ...all, gap, chance, verdict: Math.abs(gap) <= Math.max(0.03, chance) ? 'hits' : gap < 0 ? 'high' : 'low',
    bins: BINS.map(([from, to, label]) => ({label, rows: seen.filter(row => row.believed >= from && row.believed < to)})).filter(bin => bin.rows.length >= BIN_MIN).map(({label, rows}) => ({label, ...measure(rows)}))};
}

/** Of these cards, about how many are remembered, and how far off that can be: {met, held, low, high}. */
export function estimate(facts, now, gap = 0) {
  let held = 0, spread = 0;
  for (const fact of facts) { const chance = recallNow(fact, now); held += chance; spread += chance * (1 - chance); }
  const met = facts.length, off = 2 * Math.sqrt(spread), measured = held + gap * met;
  return {met, held, share: met ? held / met : 0, low: Math.max(0, Math.floor(Math.min(held, measured) - off)), high: Math.min(met, Math.ceil(Math.max(held, measured) + off))};
}
