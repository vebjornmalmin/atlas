// Which cards work by ear, and which of them a round asks. The cards are the ones the topics have; nothing is written here.
import {schedulingIndex} from '../learning.js';
import {schedulingKey} from '../knowledge-model.js';
import {normalizeAnswer} from '../exercises.js';
import {cardHistory, givesAway} from '../games/questions.js';
import {weighted} from '../seeded.js';

const HOUR = 3600000;
/** A card that comes back within this time is left for the ordinary session: hearing its answer first would make it look learned. */
export const LEAVE_DUE = 48 * HOUR;
/** The same goes for a card that was answered a moment ago. */
export const LEAVE_ANSWERED = 12 * HOUR;
const LONG_ANSWER = 140, LONG_PROMPT = 260;
// The question points at something on the screen.
const NEEDS_EYES = /\bdette (?:\p{L}+)?(?:bildet|portrettet|maleriet|kartet)\b|\bdette bildet\b|\b(?:disse|følgende) (?:alternativene|påstandene|utsagnene|hendelsene|svarene)\b|\bfølgende\b|\bpå kartet\b/iu;

/** True for a card that can be asked, thought about and answered without looking at anything. */
export function worksByEar(target) {
  if (!String(target?.id || '').startsWith('core:') || !target.unitId || target.answer == null || !target.prompt || target.media || target.timeline || target.pairs?.length) return false;
  if (!['recall', 'recognition'].includes(target.mode) || NEEDS_EYES.test(target.prompt) || target.prompt.length > LONG_PROMPT) return false;
  const answer = String(target.answer);
  return target.answerFormat === 'explanation' || answer.length <= LONG_ANSWER && answer.split(/,| og /).length <= 5;
}

export const ROUND_SIZES = [5, 10, 20];
export const PAUSES = [{seconds: 3, label: '3 s'}, {seconds: 6, label: '6 s'}, {seconds: 10, label: '10 s'}, {seconds: 20, label: '20 s'}];

/** The cards a round can choose between. `resting` is how many were left out because the ordinary session needs them unheard. */
export function roundPool({targets, states = [], reviews = [], source = {}, closed = [], now = Date.now()}) {
  const history = cardHistory(reviews), index = schedulingIndex(targets, states, reviews), byId = new Map(targets.map(target => [target.id, target]));
  // A question that is open somewhere else must not be answered here, nor by a neighbour from the same topic.
  const shut = new Set(closed.map(id => byId.get(id)?.unitId || id));
  const units = source.units?.length ? new Set(source.units) : null;
  let resting = 0;
  const cards = targets.filter(target => {
    if (!worksByEar(target) || shut.has(target.unitId) || shut.has(target.id)) return false;
    if (units ? !units.has(target.unitId) : source.domainId ? target.domainId !== source.domainId : source.met && !history.has(target.id)) return false;
    const due = new Date(index.get(schedulingKey(target))?.due).getTime(), last = history.get(target.id)?.at;
    if (due <= now + LEAVE_DUE || last > now - LEAVE_ANSWERED) { resting++; return false; }
    return true;
  });
  return {cards, resting, history};
}

/** The IDs of a round: as many topics as possible, those the listener did not know most often, and no question that another one answers. */
export function pickRound({targets, states, reviews, heard = [], source = {}, closed = [], size = 10, random = Math.random, now = Date.now()}) {
  const {cards, resting, history} = roundPool({targets, states, reviews, source, closed, now});
  const known = new Map(heard.map(item => [item.id, item])), picked = [], used = new Map(), answers = new Set();
  let shown = '';
  const weight = target => {
    const before = known.get(target.id), days = before ? (now - new Date(before.at).getTime()) / (24 * HOUR) : Infinity, met = history.get(target.id);
    return (days < 1 ? .02 : days < 4 && before.knew !== false ? .2 : 1) * (before?.knew === false ? 3 : 1) * (met && !met.right ? 2 : 1) / (1 + 6 * (used.get(target.unitId) || 0));
  };
  while (picked.length < size) {
    const fresh = cards.filter(target => !picked.includes(target.id) && !answers.has(normalizeAnswer(target.answer)));
    const open = fresh.filter(target => !givesAway(target, shown)), from = open.length ? open : fresh;
    if (!from.length) break;
    const target = weighted(from, weight, random);
    picked.push(target.id); answers.add(normalizeAnswer(target.answer)); used.set(target.unitId, (used.get(target.unitId) || 0) + 1);
    shown += ` ${normalizeAnswer(`${target.prompt} ${target.answer} ${target.explanation || ''}`)}`;
  }
  return {ids: picked, resting};
}
