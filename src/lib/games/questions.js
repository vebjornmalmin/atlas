// The questions for games played alone. The cards are the self-contained ones quiz-off uses, so every question can be
// asked anywhere, and the answers are graded as everywhere else in Atlas. The history decides which cards are
// chosen, but nothing is ever written to it from here.
import {quizoffPool, quizoffMode, buildQuestion, gradeQuizoff, answerLabel} from '../quizoff/questions.js';
import {gradeAnswer} from '../progression.js';
import {normalizeAnswer} from '../exercises.js';
import {hintSteps, removesOption, removedOption} from '../hints.js';
import {QUIET} from '../chests/catalogue.js';
import {weighted} from '../seeded.js';

/** Of the cards chosen freely, about this share are ones the learner has met before, when there are any. */
export const MET_SHARE = 0.7;
/** How much more a card from one of the topics the game is about counts, against other cards in the same subject. */
export const THEME_WEIGHT = 12;
const DAY = 86400000;

/** Cards a game may use. Topics that do not belong in a game with coins and guardians (Holocaust) are left out. */
export const gamePool = targets => quizoffPool(targets, {modes: ['recognition', 'recall']}).filter(target => !QUIET.has(target.unitId));

/** What the learner has done with each card: when it was last answered, and whether it was right without help. */
export function cardHistory(reviews) {
  const history = new Map();
  for (const review of reviews || []) {
    const known = history.get(review?.targetId), at = new Date(review?.timestamp).getTime();
    if (!review?.targetId || !Number.isFinite(at) || known?.at > at) continue;
    history.set(review.targetId, {at, right: review.correct === true && !review.usedHint && !review.learnedFirst});
  }
  return history;
}

/** A text gives a card away when it holds the answer as whole words. */
export function givesAway(target, text) {
  if (!text) return false;
  return [target.answer, ...(target.acceptedAnswers || [])].some(answer => { const value = normalizeAnswer(answer); return value.length >= 3 && ` ${text} `.includes(` ${value} `); });
}

/**
 * Everything a game needs to ask questions, worked out once per opening.
 * `recent` is the IDs asked in the last games, so a new game is not a repeat of the previous one. `extra` is more cards
 * that only this game uses, already in one of the two forms (four choices or a short answer).
 */
export function createDeck({targets, extra = [], reviews = [], recent = [], knownNames = null, index = null, now = Date.now()}) {
  const pool = [...gamePool(targets), ...extra], byId = new Map(pool.map(target => [target.id, target]));
  const history = cardHistory(reviews), latest = new Set(recent);
  const entry = id => ({id, mode: quizoffMode(byId.get(id))});
  const weight = (target, theme) => {
    const met = history.get(target.id), days = met ? Math.max(0, now - met.at) / DAY : 0;
    // Wrong last time counts most, then what was answered long ago; a card from today waits.
    const own = !met ? 1 : days < 0.75 ? 0.2 : met.right ? 1 + Math.min(days, 60) / 30 : 4;
    return own * (latest.has(target.id) ? 0.08 : 1) * (theme.has(target.unitId) ? THEME_WEIGHT : 1);
  };

  const deck = {
    size: pool.length,
    has: id => byId.has(id),
    card: id => byId.get(id) || null,
    met: id => history.has(id),
    recent: id => latest.has(id),
    /** How many cards a topic has left, so a guardian never runs out. */
    left: (unitId, exclude = new Set()) => pool.filter(target => target.unitId === unitId && !exclude.has(target.id)).length,
    /** The words a card shows once it is answered; kept out of later questions in the same game. */
    words: id => { const target = byId.get(id); return target ? normalizeAnswer(`${target.prompt} ${target.answer} ${target.explanation || ''}`) : ''; },
    /**
     * One card, or null when the pool is empty. The wishes are given up in this order: the way of answering, the
     * level, texts that give the answer away, the subject, and last that a card is asked only once.
     * `among` is a set of cards to choose between; nothing outside it is ever given, so the answer can be null.
     */
    pick({random, among = null, steps = null, mode = '', domainId = '', unitId = '', theme = [], exclude = new Set(), shown = ''}) {
      const inTheme = new Set(theme);
      const place = target => (!unitId || target.unitId === unitId) && (!domainId || target.domainId === domainId);
      const level = target => !steps || steps.includes(target.step);
      const fresh = target => !exclude.has(target.id), kept = target => !givesAway(target, shown), way = target => !mode || target.mode === mode;
      for (const tests of [[place, level, fresh, kept, way], [place, level, fresh, kept], [place, fresh, kept], [place, fresh], [fresh, kept], [fresh], [place], []]) {
        const found = pool.filter(target => (!among || among.has(target.id)) && tests.every(test => test(target)));
        if (!found.length) continue;
        const met = found.filter(target => history.has(target.id)), rest = found.filter(target => !history.has(target.id));
        const group = met.length && rest.length ? (random() < MET_SHARE ? met : rest) : found;
        return weighted(group, target => weight(target, inTheme), random).id;
      }
      return null;
    },
    /** What the screen shows: prompt, and options or a field. Never says which option is right. */
    question: id => buildQuestion(entry(id), byId, targets, index),
    hints: id => hintSteps(byId.get(id)),
    /** The wrong options taken away: by the last step of the hints, and by an extra help such as a map. */
    removed(id, {hints = 0, extra = false} = {}) {
      const target = byId.get(id);
      if (target?.mode !== 'recognition') return [];
      const options = buildQuestion(entry(id), byId, targets, index).options.map(option => ({...option, correct: option.id === id}));
      const first = removedOption(target, options), gone = [];
      if (removesOption(target, hints)) gone.push(first);
      if (extra) gone.push(removedOption({id: `${id}:map`}, options.filter(option => option.id !== first)));
      return gone.filter(Boolean);
    },
    /** {correct, note}. The note says when a slip in spelling or a rounded year was accepted. */
    grade(id, answer) {
      const target = byId.get(id);
      if (!target) return {correct: false, note: ''};
      if (target.mode === 'recognition') return {correct: gradeQuizoff(entry(id), byId, answer), note: ''};
      const result = gradeAnswer(target, answer, knownNames);
      return {correct: result.correct === true, note: result.note || ''};
    },
    label: (id, answer) => byId.has(id) ? answerLabel(entry(id), byId, targets, index, answer) : ''
  };
  return deck;
}
