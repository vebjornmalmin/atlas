// How it stands with today's riddle, for I dag, for the encyclopedia and for the start page of Spill. No riddle is loaded.
import {loadRecord} from '../games/record.js';
import {GAME, mend, openState, readResult, readRun, shown} from './engine.js';
import {CLUES, numberFor} from './schedule.js';

const TWO_DAYS = 2 * 86400000;

/**
 * {today, state: 'new' | 'open' | 'done' | 'none', clues, open}. `open` is the numbers of the riddles whose clues have
 * been read lately without an answer; looking something up can give those away.
 */
export function statusOf(record, now = new Date()) {
  const today = numberFor(now), mine = openState(record, today);
  const open = (record.run?.open || []).filter(state => now.getTime() - new Date(state.updatedAt || 0).getTime() < TWO_DAYS).map(state => state.n);
  return {today, state: today < 1 ? 'none' : readResult(record, today) ? 'done' : mine ? 'open' : 'new', clues: mine ? shown(mine) : 0, open};
}
export async function gateStatus(db, now = new Date()) {
  const {record, locked} = await loadRecord(db, GAME, readRun);
  return locked ? {today: 0, state: 'none', clues: 0, open: []} : statusOf(mend(record), now);
}

/** The line on I dag, or null when there is nothing left to do today. */
export function todayLine(status) {
  if (status?.state === 'new') return {title: 'Dagens gåte', text: 'Seks ledetråder, ett svar. To–tre minutter.'};
  if (status?.state === 'open') return {title: 'Dagens gåte', text: `Påbegynt, ${status.clues} av ${CLUES} ledetråder`};
  return null;
}
