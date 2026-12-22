// What the rest of the app needs from the memory trainer, small enough to be there from the start: when an answer may
// move the repetition plan, what is kept about a wrong answer, and the learner's own memory hook for a card.
import {factKey} from '../journey.js';

export const RECORD_ID = 'hukommelse';
/** For this long after an answer has been on the screen, answering the same card says little about what is remembered. */
export const SEEN_HOURS = 12;
const HOUR = 3600000, GIVEN_MAX = 120;

const rows = value => Array.isArray(value) ? value : [];
const within = (at, now) => { const passed = now - new Date(at); return passed >= 0 && passed < SEEN_HOURS * HOUR; };

/** Whether the answer to this card was shown in training during the last hours. `saved` is the record as it is stored. */
export function seenLately(saved, target, now = new Date()) {
  const key = target && factKey(target);
  return Boolean(key) && rows(saved?.seen).some(item => item?.key === key && within(item.at, now));
}

/**
 * The one rule for what moves the repetition plan. An answer counts once, and only when it was fetched from memory:
 * not when training showed the answer a short while ago, and not when the same card has just been counted. In a rescue
 * round it also has to be due and answered without help.
 */
export function countsAsReview({rescue = false, state = null, seen = false, usedHint = false, learnedFirst = false, now = new Date()}) {
  if (!state) return true; // The first answer always starts the plan.
  if (seen || state.last_review && within(state.last_review, now)) return false;
  return !rescue || new Date(state.due) <= now && !usedHint && !learnedFirst;
}

/**
 * What the learner answered instead, kept with a wrong answer so mix-ups can be found later. Nothing for a right
 * answer, for «Vis svaret» and for explanations the learner assesses. Older answers do not have it.
 */
export function givenAnswer(target, {correct, answer = '', region = null, draft = {}} = {}) {
  if (correct !== false || !target || target.answerFormat === 'explanation') return {};
  if (target.mode === 'map' && region?.id) return {given: String(region.label).slice(0, GIVEN_MAX), givenId: region.id};
  if (target.mode === 'pick') { const choice = target.choices?.find(item => item.id === draft?.choice); return choice?.label ? {given: String(choice.label).slice(0, GIVEN_MAX), givenId: choice.id} : {}; }
  if (target.mode === 'matching') {
    const swaps = rows(target.pairs).filter(pair => draft?.[pair.id] && draft[pair.id] !== pair.id).map(pair => [pair.id, draft[pair.id]]);
    return swaps.length ? {givenPairs: swaps} : {};
  }
  const text = ['recall', 'recognition', 'outline'].includes(target.mode) ? String(answer ?? '').trim().slice(0, GIVEN_MAX) : '';
  return text ? {given: text} : {};
}

/** The learner's own hooks for a card, newest first. Only for use after the card is answered. */
export function hooksFor(saved, target) {
  const key = target && factKey(target);
  return rows(saved?.hooks).filter(hook => typeof hook?.text === 'string' && hook.text.trim() && rows(hook.cards).includes(key))
    .sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, 2).map(hook => hook.text);
}
