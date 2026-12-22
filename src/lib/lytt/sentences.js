// Cuts a text into sentences, so one can be marked, repeated and continued from. A full stop is not always the end:
// «Oscar 2. i 1905», «J.C. Dahl», «400 f.Kr. begynte», «Gustav 2. Adolf».
import {REGENT} from './spoken.js';

const END = /[.!?…][»”"')\]]*\s+(?=[«“"'(]?[\p{Lu}\d])/gu;
/** A full stop that belongs to a name or a number and not to the end of the sentence. */
function goesOn(before, after) {
  if (!/\.$/.test(before)) return false;
  // «J.C. Dahl», «George W. Bush», «R. Mutt» – but not «A med T og C med G. Utstrukket …» or «100 °C. Den …».
  if (/(^|[\s«(])\p{Lu}\.(\s?\p{Lu}\.)+$/u.test(before)) return true;
  if (/(^|[«(]|\p{Lu}[\p{L}'’´-]+ )\p{Lu}\.$/u.test(before)) return true;
  if (/(^|[\s(«])(dr|prof|St|Sr|Jr|Mr|Mrs|nr|kl|ca|jf)\.$/u.test(before)) return true;
  // «Den 14. Dalai Lama», «Gustav 2. Adolf». Any other king ends the sentence.
  if (/(^|\s)[Dd]en \d{1,2}\.$/.test(before) && /^Dalai Lama/.test(after)) return true;
  return new RegExp(`${REGENT.source} \\d{1,2}\\.$`, 'u').test(before) && /^(Adolf|Vasa)(?!\p{L})/u.test(after);
}

export function sentencesOf(text) {
  const value = String(text ?? '').normalize('NFC').replace(/\u00ad/g, '').replace(/\s+/g, ' ').trim(), found = [];
  let start = 0;
  for (const match of value.matchAll(END)) {
    const stop = match.index + match[0].trimEnd().length;
    if (goesOn(value.slice(start, stop), value.slice(match.index + match[0].length))) continue;
    found.push(value.slice(start, stop));
    start = match.index + match[0].length;
  }
  if (start < value.length) found.push(value.slice(start));
  return found;
}
