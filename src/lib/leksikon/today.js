// «På denne dagen»: what the package dates to a day of the year. Two kinds: sentences in the topics with a full date,
// quoted as they stand, and the birthdays in the Nobel register. Days with nothing are simply empty.
import {monthName} from './article.js';

const MONTH = 'januar|februar|mars|april|mai|juni|juli|august|september|oktober|november|desember';
const DATE = new RegExp(`(\\d{1,2})\\. (${MONTH}) (\\d{3,4})(?!\\d)`, 'g');
// A sentence that leans on the one before it cannot stand alone in a list.
const LEANS = /^(Han|Hun|Dette|Disse|Loven|Boka|Avtalen|Angrepet|Byggingen|Våpenstillstanden|Undertegnet|Den største|Den startet|Den ble|Det ble|Med samme|Med støtte|Tesene|Krigen|Kronen|Da Olav|Statsminister Erna|Den 25\. september)\b/;
const sentences = text => String(text || '').split(/(?<=[.?!])\s+(?=[\p{Lu}«\d])/u);

/** Map «month-day» → [{year, text, page, kind}], oldest first. */
export function buildDays(data) {
  const days = new Map(), add = (month, day, item) => { const key = `${month}-${day}`; const rows = days.get(key) || days.set(key, []).get(key); if (!rows.some(row => row.page === item.page && row.year === item.year)) rows.push(item); };
  const months = MONTH.split('|');
  for (const unit of data?.curriculum?.units || []) for (const line of [...(unit.keyPoints || []), ...(unit.lesson || []).flatMap(sentences)]) {
    if (LEANS.test(line)) continue;
    const dates = [...line.matchAll(DATE)];
    // Two full dates in one sentence: the first is the one the sentence is about.
    for (const [, day, month, year] of dates.slice(0, 1)) add(months.indexOf(month) + 1, Number(day), {year: Number(year), text: line, page: `unit:${unit.id}`, kind: 'hendelse'});
  }
  for (const entity of data?.entities || []) {
    const [when] = entity.type === 'event' ? String(entity.summary || '').matchAll(DATE) : [];
    if (when) add(months.indexOf(when[2]) + 1, Number(when[1]), {year: Number(when[3]), text: entity.summary, page: entity.id, kind: 'hendelse'});
    const [, year, month, day] = String(entity.metadata?.birthDate || '').match(/^(\d{4})-(\d\d)-(\d\d)$/) || [];
    if (Number(month) && Number(day)) add(Number(month), Number(day), {year: Number(year), text: entity.label, page: entity.id, kind: 'født'});
  }
  for (const rows of days.values()) rows.sort((a, b) => a.year - b.year || (a.page < b.page ? -1 : 1));
  return days;
}

/** What happened on this day, events before birthdays. */
export function onDay(days, date) {
  const rows = days.get(`${date.getMonth() + 1}-${date.getDate()}`) || [];
  return {label: `${date.getDate()}. ${monthName(date.getMonth() + 1)}`, events: rows.filter(row => row.kind === 'hendelse'), born: rows.filter(row => row.kind === 'født')};
}
