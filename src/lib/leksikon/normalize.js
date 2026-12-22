// How words are compared in search. Everything here works the same way on what is written in the package and on what
// the learner types, so the two always meet: «Håkon», «Haakon» and «hakon» are one word.

const MARKS = /[\u0300-\u036f]/g;
const LETTERS = {æ: 'a', ø: 'o', œ: 'o', ß: 'ss', ð: 'd', þ: 'th', ł: 'l', đ: 'd', ŋ: 'n', ŧ: 't', ı: 'i'};

/** One spelling of a word: small letters, no accents, æ/ae → a, ø/oe → o, å/aa → a. */
export function fold(text) {
  return String(text ?? '').toLowerCase().normalize('NFKD').replace(MARKS, '')
    .replace(/[æøœßðþłđŋŧı]/g, letter => LETTERS[letter]).replace(/a[ae]/g, 'a').replace(/oe/g, 'o');
}

const WORD = /[\p{L}\p{N}]+/gu;
/** The words of a text in order, folded. */
export const wordsOf = text => (String(text ?? '').match(WORD) || []).map(fold).filter(Boolean);
/** The same, with where each word stands in the text, for marking what matched. */
export function placedWords(text) {
  return [...String(text ?? '').matchAll(WORD)].map(match => ({word: fold(match[0]), from: match.index, to: match.index + match[0].length}));
}

const ENDINGS = ['enes', 'ene', 'ens', 'ets', 'ers', 'er', 'en', 'et', 'es', 'a', 'e', 's'];
export const isNumber = word => /^\d+$/.test(word);
/** The part of a word that stays when it is inflected: krigen, kriger and krigene are all «krig». */
export function stem(word) {
  if (isNumber(word)) return word;
  for (const ending of ENDINGS) if (word.length - ending.length >= 3 && word.endsWith(ending)) return word.slice(0, -ending.length);
  return word;
}

/** Roughly how a word sounds, for misspelled names: Dostoyevsky and Dostojevskij, Nitzsche and Nietzsche. */
export function sound(word) {
  return word.replace(/tsch|tzsch|sch|sj|sh/g, 's').replace(/ph/g, 'f').replace(/th/g, 't').replace(/c(?=[eiy])/g, 's').replace(/ch|ck|c|q/g, 'k')
    .replace(/x/g, 'ks').replace(/w/g, 'v').replace(/z/g, 's').replace(/[yj]/g, 'i').replace(/ie/g, 'i').replace(/([gkrd])h/g, '$1').replace(/(.)\1+/g, '$1');
}

/** Edits between two words, a swap of two neighbours counting as one; anything over `limit` is limit + 1. */
export function distance(a, b, limit) {
  if (Math.abs(a.length - b.length) > limit) return limit + 1;
  let before = [], last = Array.from({length: b.length + 1}, (_, index) => index);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      let value = Math.min(last[j] + 1, row[j - 1] + 1, last[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) value = Math.min(value, before[j - 2] + 1);
      row[j] = value;
      if (value < best) best = value;
    }
    if (best > limit) return limit + 1;
    before = last; last = row;
  }
  return last[b.length];
}

const BEFORE = String.raw`(?:f\.?\s*kr\.?|f\.?\s*v\.?\s*t\.?|før\s+kristus|foer\s+kristus|for\s+kristus|før\s+vår\s+tidsregning)`;
const YEAR_BEFORE = new RegExp(String.raw`(\d{1,2}[  ]\d{3}|\d{1,5})\s*(?:-\s*årene\s*)?` + BEFORE + String.raw`(?![\p{L}])`, 'giu');
/** The word a year before our era is stored as, so «400 f.Kr.» never meets the year 400 or 400 kroner. */
export const beforeKey = year => `fkr${year}`;

/** Splits off years before our era: {rest, years: [-400]}. The rest is searched as ordinary words. */
export function takeYears(text) {
  const years = [];
  const rest = String(text ?? '').replace(YEAR_BEFORE, (_, digits) => { years.push(-Number(digits.replace(/\D/g, ''))); return ' '; });
  return {rest, years};
}

// Words that carry nothing in a question typed as a sentence.
const EMPTY = new Set(wordsOf('hva hvem hvor når hvorfor hvordan hvilken hvilket hvilke er var ble blir og i på av til for fra med om en et ei den det de som at the of und der die das la le el ca cirka omkring rundt året år'));

/**
 * What the learner asked for: the words to look for, the years, and the whole text folded for comparing with titles.
 * Small words are dropped unless there is nothing else.
 */
export function readQuery(text) {
  const raw = String(text ?? '').trim().replace(/\s+/g, ' ');
  const {rest, years} = takeYears(raw);
  const all = wordsOf(rest), kept = all.filter(word => !EMPTY.has(word));
  const words = [...new Set(kept.length || years.length ? kept : all)];
  for (const word of words) if (/^\d{3,4}$/.test(word) && Number(word) <= 2100) years.push(Number(word));
  return {raw, words, before: years.filter(year => year < 0), years, whole: all.join(' ')};
}
