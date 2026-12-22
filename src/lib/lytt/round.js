// A round of questions: the question, time to think, the answer and why, then the next. The listener can tap whether it was
// known, or do nothing. Plain data and pure functions, so a round read back from the phone goes on in the same place.
import {sentencesOf} from './sentences.js';
import {spoken, spokenAnswer} from './spoken.js';
import {cardinal} from './numbers.js';

export const PHASES = ['question', 'think', 'answer', 'why', 'last'];
/** Time after the explanation, so the hand has time to answer before the next question begins. */
export const TAIL = 2500;
/** An open question needs more time than a name or a year. */
const OPEN_THINKING = 2;
const ended = text => /[.!?:]$/.test(text) ? text : `${text}.`;

export const newRound = ({ids, title = '', pause = 6, source = {}, at}) => ({ids, title, pause, source, index: 0, phase: 'question', opened: [], results: {}, at, startedAt: at});

/** Everything the player goes through, card after card. A card that is gone from the package is left out by the caller. */
export function roundSteps(round, byId) {
  const steps = [];
  for (const [card, id] of round.ids.entries()) {
    const target = byId.get(id), open = target.answerFormat === 'explanation', base = {card, id};
    steps.push({...base, phase: 'question', say: `Spørsmål ${cardinal(card + 1)}.`});
    for (const sentence of sentencesOf(target.prompt)) steps.push({...base, phase: 'question', again: true, say: ended(spoken(sentence))});
    steps.push({...base, phase: 'think', again: true, wait: round.pause * 1000 * (open ? OPEN_THINKING : 1)});
    steps.push({...base, phase: 'answer', say: open ? 'Et godt svar:' : `Svar: ${ended(spokenAnswer(target))}`});
    if (open) for (const sentence of sentencesOf(target.answer)) steps.push({...base, phase: 'answer', say: ended(spoken(sentence))});
    for (const sentence of sentencesOf(target.explanation || '')) steps.push({...base, phase: 'why', say: ended(spoken(sentence))});
    steps.push({...base, phase: 'last', wait: TAIL});
  }
  return steps;
}
/** The last thing that is said. It belongs to no card, so skipping to it does not count the last one as heard. */
export const closingStep = (round, words) => ({card: round.ids.length - 1, phase: 'last', end: true, say: words});

export const stepOf = (steps, index, phase = 'question') => { const at = steps.findIndex(step => step.card === index && step.phase === phase); return at >= 0 ? at : Math.max(0, steps.findIndex(step => step.card === index)); };
/** The answer is out from the moment the voice begins to say it. */
export const isOpen = phase => phase === 'question' || phase === 'think';

/** Moves the round to a step. `opened` are the cards whose answer has been heard; one that is skipped is not among them. */
export function atStep(round, step) {
  if (!step || step.card === round.index && step.phase === round.phase) return round;
  const id = round.ids[step.card];
  return {...round, index: step.card, phase: step.phase, opened: isOpen(step.phase) || step.end || round.opened.includes(id) ? round.opened : [...round.opened, id]};
}
export const answered = (round, id, knew) => ({...round, results: {...round.results, [id]: knew}});

/** {knew, missed, silent} with the IDs in the order they were asked. Only cards whose answer was heard count. */
export function tally(round) {
  const heard = round.ids.filter(id => round.opened.includes(id));
  return {knew: heard.filter(id => round.results[id] === true), missed: heard.filter(id => round.results[id] === false), silent: heard.filter(id => typeof round.results[id] !== 'boolean')};
}
export function closingWords(round) {
  const {knew, missed} = tally(round), said = knew.length + missed.length;
  return said ? `Runden er ferdig. Du kunne ${cardinal(knew.length)} av ${cardinal(said)}.` : 'Runden er ferdig.';
}

/** Takes away cards that no longer exist or have changed form, and keeps the place. Null when nothing is left. */
export function mendRound(round, usable) {
  if (!round) return null;
  const ids = round.ids.filter(usable);
  if (ids.length === round.ids.length) return round;
  if (!ids.length) return null;
  const current = round.ids[round.index], before = round.ids.slice(0, round.index).filter(usable).length;
  return {...round, ids, index: Math.min(before, ids.length - 1), phase: usable(current) ? round.phase : 'question', opened: round.opened.filter(id => ids.includes(id)), results: Object.fromEntries(Object.entries(round.results).filter(([id]) => ids.includes(id)))};
}
