// Which riddle belongs to which day. Only the calendar date on the phone decides, so everyone gets the same riddle,
// at midnight where they are. Small on purpose: I dag needs it at start, long before any riddle is loaded.

/** The day riddle number 1 belongs to. Never changed: every number, saved result and shared text counts from it. */
export const FIRST_DAY = [2026, 12, 1];
export const CLUES = 6;
const DAY = 86400000;
const first = Date.UTC(FIRST_DAY[0], FIRST_DAY[1] - 1, FIRST_DAY[2]);

/** The number of the riddle for a date: 1 on the first day. Zero or less when the clock is set before it. */
export const numberFor = date => Math.round((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - first) / DAY) + 1;

/** The day a riddle belongs to, as {year, month, day} without any time zone. */
export function dayOf(number) {
  const at = new Date(first + (number - 1) * DAY);
  return {year: at.getUTCFullYear(), month: at.getUTCMonth() + 1, day: at.getUTCDate()};
}
const MONTHS = ['januar', 'februar', 'mars', 'april', 'mai', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'desember'];
export const monthLabel = ({year, month}) => `${MONTHS[month - 1]} ${year}`;
/** «22. desember», with the year when it is another one than `now`. */
export function dateLabel(number, now = null) {
  const {year, month, day} = dayOf(number);
  return `${day}. ${MONTHS[month - 1]}${now && now.getFullYear() === year ? '' : ` ${year}`}`;
}
/** Milliseconds until the next local midnight, also on the two days a year that are not 24 hours long. */
export const untilTomorrow = now => new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime() - now.getTime();

/** The ID of the riddle with this number. After the last one the list starts again from the top. */
export const riddleIdFor = (number, order) => number >= 1 && order.length ? order[(number - 1) % order.length] : '';
