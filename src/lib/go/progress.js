// What the learner has done with the lessons and the problems, and the choices for the next game. It lies among the best
// results in the game's record, where the highest rank wins when two phones are put together.
import {LESSONS, lessonKey} from './lessons.js';
import {PROBLEMS, problemKey} from './problems.js';
import {SIZES, BLACK, WHITE, maxHandicap} from './rules.js';
import {LEVELS} from './player.js';

const better = (record, key, rank, more = {}) => (record.best[key]?.rank || 0) >= rank ? record : {...record, best: {...record.best, [key]: {...more, rank}}};
export const lessonDone = (record, id) => Boolean(record.best[lessonKey(id)]);
export const finishLesson = (record, id) => better(record, lessonKey(id), 1);
/** 2 when it was solved at the first try without a hint, 1 when it took help or another try, 0 when it is not solved. */
export const problemRank = (record, id) => record.best[problemKey(id)]?.rank || 0;
export const finishProblem = (record, id, clean) => better(record, problemKey(id), clean ? 2 : 1);
export const nextLesson = record => LESSONS.find(lesson => !lessonDone(record, lesson.id)) || null;
export const nextProblem = (record, after = '') => { const from = PROBLEMS.findIndex(item => item.id === after) + 1, order = [...PROBLEMS.slice(from), ...PROBLEMS.slice(0, from)]; return order.find(item => !problemRank(record, item.id)) || null; };
export const solvedIn = (record, tier) => PROBLEMS.filter(item => item.tier === tier && problemRank(record, item.id)).length;

const CHOICES = 'valg';
export const DEFAULTS = {size: 9, handicap: 0, level: 0, you: 'svart', help: true, direct: false};
/** The last choices. `level` 0 means the one Atlas suggests. */
export function readChoices(record) {
  const saved = record.best[CHOICES] || {}, size = SIZES.includes(saved.size) ? saved.size : DEFAULTS.size;
  return {size, handicap: Number.isInteger(saved.handicap) && saved.handicap >= 2 ? Math.min(saved.handicap, maxHandicap(size)) : 0, level: LEVELS.some(level => level.id === saved.level) ? saved.level : 0,
    you: ['svart', 'hvit', 'bytt'].includes(saved.you) ? saved.you : DEFAULTS.you, help: typeof saved.help === 'boolean' ? saved.help : DEFAULTS.help, direct: saved.direct === true};
}
/** The rank is the time, so the newest choices are the ones that stay. */
export const saveChoices = (record, choices, now = Date.now()) => ({...record, best: {...record.best, [CHOICES]: {...choices, rank: now}}});
/** The colour for the next game. «Bytt» takes the other one than last time. */
export function colorFor(choices, record) {
  if (choices.you === 'svart') return BLACK;
  if (choices.you === 'hvit') return WHITE;
  return record.finished.at(-1)?.you === BLACK ? WHITE : BLACK;
}

// Which lesson or problem is open, and how far it has come. It is only a place, so it stays on this phone.
const PLACE = 'atlas-go-place';
export function readPlace(storage) {
  try { const saved = JSON.parse(storage.getItem(PLACE)); if (saved?.screen === 'lesson' && LESSONS.some(item => item.id === saved.id)) return {screen: 'lesson', id: saved.id, step: Math.max(0, Math.min(Number(saved.step) || 0, LESSONS.find(item => item.id === saved.id).steps.length - 1))}; if (saved?.screen === 'problem' && PROBLEMS.some(item => item.id === saved.id)) return {screen: 'problem', id: saved.id}; } catch { /* Starts on the front page of the game. */ }
  return null;
}
export function savePlace(storage, place) { try { if (place) storage.setItem(PLACE, JSON.stringify(place)); else storage.removeItem(PLACE); } catch { /* Only the place is forgotten. */ } }
