// Which answers may stand open in an article or a search. Reading never hides what the topics say; only the questions
// are folded, because an answer read by accident cannot be recalled afterwards.

import {schedulingKey} from '../knowledge-model.js';

/** Open: answered correctly without help the last time, and not waiting for repetition now. */
export function openAnswers({evidence, states = [], reviews = [], targets = new Map(), closed = [], now = new Date()}) {
  const latest = new Map();
  for (const review of reviews) if (!latest.has(review.targetId) || latest.get(review.targetId).timestamp < review.timestamp) latest.set(review.targetId, review);
  const due = new Map(states.map(state => [state.id, state.due]));
  return id => {
    if (closed.includes(id)) return false;
    const core = evidence?.get(id);
    if (core) return core.correct && !(core.due && new Date(core.due) <= now);
    const review = latest.get(id) || latest.get(`${id}:recognition`), target = targets.get(id);
    if (!review || review.correct !== true || review.usedHint || review.learnedFirst) return false;
    const next = target && due.get(schedulingKey(target)) || due.get(id);
    return !(next && new Date(next) <= now);
  };
}
