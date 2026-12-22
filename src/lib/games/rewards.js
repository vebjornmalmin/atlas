// Chests from games. A win gives one wooden chest the first time, and games never give more than one chest a day,
// so a day of learning always gives more. A second win on the same day is not lost: its chest comes the day after.
import {get} from '../storage.js';
import {recordId, readRecord} from './record.js';
import {GAME_IDS} from './ids.js';

export const GAME_CHEST = 'tre';

const dayOf = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const dayAfter = day => { const [y, m, d] = day.split('-').map(Number); return dayOf(new Date(y, m - 1, d + 1)); };

/** The chests that wins have earned up to now, in the same form as the ones from learning. The ledger decides what is new. */
export function gameChests(wins, now = new Date()) {
  const events = [], today = dayOf(now), seen = new Set();
  let last = '';
  for (const win of [...wins].sort((a, b) => a.at.localeCompare(b.at) || a.key.localeCompare(b.key))) {
    if (seen.has(win.key)) continue;
    seen.add(win.key);
    // A win from a clock that was ahead counts as today, so its chest does not wait for that date.
    const day = dayOf(new Date(Math.min(new Date(win.at).getTime(), now.getTime())));
    const slot = day > last ? day : dayAfter(last);
    last = slot;
    if (slot <= today) events.push({key: win.key, at: win.at, type: GAME_CHEST, from: 'game', label: win.label});
  }
  return events;
}

export async function readWins(db) {
  const records = await Promise.all(GAME_IDS.map(id => get(db, 'settings', recordId(id))));
  return records.flatMap((saved, index) => readRecord(saved, GAME_IDS[index]).record.wins);
}
