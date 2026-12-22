// What the learner is told about the copies, in plain words. Pure, with the clock passed in.
import {dayOf} from './copies.js';

const DAY = 86400000;
export const REMIND_DAYS = 30, REMIND_ANSWERS = 100;
const two = n => String(n).padStart(2, '0');
export const capital = text => text.charAt(0).toUpperCase() + text.slice(1);
export const number = n => new Intl.NumberFormat('nb-NO').format(n);
export const plural = (n, one, many) => `${number(n)} ${n === 1 ? one : many}`;
export const dateLabel = (at, now = new Date()) => {
  const date = new Date(at), options = {day: 'numeric', month: 'long', ...(date.getFullYear() === now.getFullYear() ? {} : {year: 'numeric'})};
  return dayOf(date) === dayOf(now) ? 'i dag' : dayOf(date) === dayOf(new Date(now.getTime() - DAY)) ? 'i går' : date.toLocaleDateString('nb-NO', options);
};
/** «i dag 14.05», «i går 21.30», «3. desember 09.10» */
export const whenLabel = (at, now = new Date()) => { const date = new Date(at); return `${dateLabel(at, now)} ${two(date.getHours())}.${two(date.getMinutes())}`; };

/** «1 240 svar · sist øvd 21. desember · 63 samlekort» */
export function contentsLabel(summary, now = new Date()) {
  return [plural(summary.reviews, 'svar', 'svar'), summary.lastAnswer ? `sist øvd ${dateLabel(summary.lastAnswer, now)}` : '',
    summary.cards ? plural(summary.cards, 'samlekort', 'samlekort') : '', summary.chests ? `${plural(summary.chests, 'uåpnet kiste', 'uåpnede kister')}` : ''].filter(Boolean).join('\u00a0· ');
}
export const kindLabel = copy => copy.kind === 'before' ? copy.label || 'Før en endring' : 'Daglig kopi';

/** One sentence, and whether it is good news. `answers` is what the phone holds now. */
export function statusOf({copies = [], last, working = true, answers = 0, missing = null} = {}, now = new Date()) {
  const newest = copies[0];
  if (missing) return {good: false, text: `${plural(missing.answers, 'svar', 'svar')} som finnes i en kopi, mangler på telefonen.`};
  if (!answers && !newest) return {good: true, text: 'Den første kopien lages når du har begynt å svare.'};
  if (!working) return {good: false, text: 'Telefonen lar ikke Atlas lage kopier nå. Lagre en kopi i Filer.'};
  if (last && !last.ok) return {good: false, text: newest ? `Den siste kopien ble ikke lagret. Den forrige er fra ${whenLabel(newest.at, now)}.` : 'Det finnes ingen kopi ennå, fordi lagringen mislyktes. Lagre en kopi i Filer.'};
  if (!newest) return {good: true, text: 'Den første kopien lages om litt.'};
  return {good: true, text: `Alt er trygt. Siste kopi ${whenLabel(newest.at, now)}.`};
}

/** About damaged records: what was put back is told for a week, what could not be mended for as long as it is kept. */
export function asideLabel(aside = [], now = new Date()) {
  const lost = aside.filter(row => !row.mended).length, found = aside.filter(row => !row.mended || now - new Date(row.at) < 7 * DAY).length;
  if (!found) return '';
  const what = plural(found, 'skadd oppføring', 'skadde oppføringer');
  if (!lost) return `Atlas fant ${what} og satte ${found === 1 ? 'den' : 'dem'} tilbake slik ${found === 1 ? 'den' : 'de'} var.`;
  return `${what} er lagt til side${found > lost ? `, og ${number(found - lost)} av dem er satt tilbake` : ''}. Resten av historikken er i orden.`;
}

export const outsideLabel = (outside, now = new Date()) => outside?.at ? `Siste kopi utenfor telefonen: ${dateLabel(outside.at, now)}.` : 'Du har ingen kopi utenfor telefonen ennå.';

/** Whether to remind about a copy outside the phone: long since the last, enough new since then, and not asked lately. */
export function outsideDue({outside, reminded, reviews = [], now = new Date()}) {
  const old = at => !at || now - new Date(at) >= REMIND_DAYS * DAY || new Date(at) > now;
  if (!old(outside?.at) || !old(reminded)) return false;
  // Counted, not dated: answers merged in from an older copy are also history that exists only here.
  return reviews.length - (outside?.reviews || 0) >= REMIND_ANSWERS;
}
