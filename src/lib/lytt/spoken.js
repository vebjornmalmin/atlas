// Written text made into words to be heard. Every rule says what the text already means and nothing more: numbers, years,
// signs and abbreviations are written out, and brackets and quotation marks become a short pause. Names are left as
// they stand. What the voice does with each form was measured by comparing sound files; see docs/lytt-og-ga.md.
import {cardinal, decimal, ordinal, periodWords, roman, yearWords} from './numbers.js';

const MONTHS = 'januar|februar|mars|april|mai|juni|juli|august|september|oktober|november|desember';
/** Names that a number after them makes a king, a pope or an emperor: «Oscar 2.», «Mehmet II», «Peter I». */
export const REGENT = /(?<!\p{L})(?:Aleksander|Alexander|Carl|Christian|Dareios|Edvard|Elizabeth|Erik|Ferdinand|Filip|Frans|Fredrik|Frederik|Friedrich|Georg|Gregor|Gustav|Haakon|Harald|Henrik|Håkon|Innocens|Johan|Johannes|Julius|Karl|Katarina|Knut|Konstantin|Kristian|Leo|Leopold|Ludvig|Magnus|Margrete|Mehmet|Murad|Napoleon|Nikolai|Nikolaj|Olav|Oscar|Oskar|Otto|Paul|Peter|Philippe|Pius|Ramses|Selim|Süleyman|Svein|Urban|Valdemar|Vilhelm|Wilhelm|Xerxes)/u;

// A number in front of one of these counts something, so «1303 meter» is not a year.
const COUNTED = /^ (?:(?:kilo|centi|milli|kvadrat|kubikk|kvadratkilo|sjø|lys)?meter|meters|mil|km|kvadratkilometer|kilogram|kilo|gram|tonn|liter|kroner|dollar|euro|mark|pund|eksemplarer|innbyggere|mennesker|personer|medlemmer|soldater|menn|kvinner|barn|jøder|ord|språk|kort|sider|tegn|bøker|verk|skip|øyer|kommuner|gårder|dyr|arter|ganger|grader|timer|døgn|dager|uker|måneder|år (?:siden|gammel|gamle|gammelt|lang|lange|før)|prosent|promille|watt|volt|ampere|joule|newton|kalorier|m|kg|W|V|A|moh\.)(?!\p{L})/u;
const NEUTER = /^ (?:år|land|kort|kilo|gram|kilogram|tonn|tegn|ord|språk|fylke|medlem|mandat|sekel|døgn|minutt|sekund|barn|dyr|skip|verk|grunnstoff|atom|proton|elektron|nøytron|sted|menneske|eksemplar|hus|rike|tre|spørsmål|poeng|tusen)(?!\p{L})/u;

const UNITS = {'m/s²': 'meter per sekund i andre', 'km/t': 'kilometer i timen', 'km/h': 'kilometer i timen', 'km/s': 'kilometer i sekundet', 'm/s': 'meter i sekundet', 'km²': 'kvadratkilometer', 'm²': 'kvadratmeter', 'm³': 'kubikkmeter', km: 'kilometer', cm: 'centimeter', mm: 'millimeter', m: 'meter', kg: 'kilo', g: 'gram', kWh: 'kilowattimer', kW: 'kilowatt', MW: 'megawatt', W: 'watt', V: 'volt', A: 'ampere', Hz: 'hertz', kHz: 'kilohertz', MHz: 'megahertz', dB: 'desibel', J: 'joule', N: 'newton', kr: 'kroner', '%': 'prosent', '‰': 'promille', '°C': 'grader celsius', '° C': 'grader celsius', '°': 'grader'};
const UNIT = new RegExp(`(\\d|(?:milli|billi)(?:on|oner|ard|arder)) ?(${Object.keys(UNITS).sort((a, b) => b.length - a.length).map(unit => unit.replace('/', '\\/')).join('|')})(?![\\p{L}\\d²³/])`, 'gu');

const SHORT = [
  // «500 f.Kr.–1050» goes from one to the other.
  [/([fe])\. ?Kr\. ?[–-] ?(?=\d)/g, '$1.Kr. til '],
  [/(\d|-tallet|-årene) ?f\.? ?Kr\.?(?=(\s+\p{Lu}|["»”)]*$))/gu, '$1 før Kristus.'], [/(\d|-tallet|-årene) ?f\.? ?Kr\.?/g, '$1 før Kristus'],
  [/(\d|-tallet|-årene) ?e\.? ?Kr\.?(?=(\s+\p{Lu}|["»”)]*$))/gu, '$1 etter Kristus.'], [/(\d|-tallet|-årene) ?e\.? ?Kr\.?/g, '$1 etter Kristus'],
  [/\bf\.Kr\.?/g, 'før Kristus'], [/\be\.Kr\.?/g, 'etter Kristus'],
  [/(?<!\p{L})[Cc]a\.? (?=[\d\p{L}])/gu, 'cirka '], [/ ?\bmoh\.?/g, ' meter over havet'], [/\bbl\. ?a\./gi, 'blant annet'], [/\bf\. ?eks\./gi, 'for eksempel'], [/\bdvs\./gi, 'det vil si'],
  [/\bosv\./gi, 'og så videre'], [/\bm\. ?fl\./gi, 'med flere'], [/\bmfl\./gi, 'med flere'], [/\bm\. ?m\./gi, 'med mer'], [/\bpga\./gi, 'på grunn av'], [/\bnr\. (?=\d)/gi, 'nummer '],
  [/\bkl\. (?=\d)/gi, 'klokken '], [/\bjf\. /gi, 'jevnfør '], [/\bmill\. /gi, 'millioner '], [/\bmrd\. /gi, 'milliarder '], [/\bs\.k\. /gi, 'såkalte ']
];
// The voice says most short forms right. These it reads as if they were words, or the other way round.
const LETTERS = /(?<![\p{L}\d])(ILO|ATP|UV|RCA|IMF|TCP\/IP)(?!\p{Lu})/gu;
const AS_WORDS = [[/(?<!\p{L})CRISPR(?!\p{L})/gu, 'Crispr'], [/(?<!\p{L})GULag/gu, 'Gulag'], [/(?<!\p{L})AB0(?!\p{L})/gu, 'A B null']];

function formulas(text) {
  let out = text.replace(/₂/g, '2').replace(/₃/g, '3').replace(/₄/g, '4');
  out = out.replace(/(?<!\p{L})([A-Z][A-Z]?|[A-Z]{1,2}(?:\d[A-Z])+)(\d)?(⁺|⁻)?(?=[\s.,;:?!)»-]|$)/gu, (all, letters, digit, charge) => !/[2-4]/.test(all) || !/^(H2O|CO2|O2|H2|N2|NH[34]|CH4|O3)/.test(all) ? all : `${[...letters].map(sign => /\d/.test(sign) ? cardinal(sign) : sign).join(' ')}${digit ? ` ${cardinal(digit)}` : ''}${charge ? charge === '⁺' ? ' pluss' : ' minus' : ''}`);
  if (/ = /.test(out)) {
    out = out.replace(/ = ma(?!\p{L})/gu, ' = m ganger a').replace(/ = hf(?!\p{L})/gu, ' = h ganger f').replace(/ = mc²/g, ' = m c i andre')
      .replace(/(?<!\p{L})(\p{L})\/(\p{L})(?!\p{L})/gu, '$1 delt på $2').replace(/ = /g, ' er lik ');
  }
  return out.replace(/ [·×] /g, ' ganger ').replace(/ \+ /g, ' pluss ').replace(/(\d)²/g, '$1 i andre').replace(/\(\+\)/g, '(pluss)').replace(/\([–−-]\)/g, '(minus)').replace(/(^|[\s(])[−–-](?=\d)/g, '$1minus ').replace(/(^|[\s(])\+(?=\d)/g, '$1pluss ');
}

/** One number where it stands: `after` is the text that follows it. */
function numberWords(digits, after) {
  const n = Number(digits), neuter = NEUTER.test(after);
  if (digits.length > 1 && digits[0] === '0') return [...digits].map(digit => cardinal(digit)).join(' ');
  if (digits.length === 4 && n > 1000 && n < 2000 && (n % 100 === 0 || !COUNTED.test(after))) return yearWords(n);
  return cardinal(n, {neuter});
}

function numbers(text) {
  const spaced = /(\d) (?=\d{3}(?!\d))/g;
  let out = text.replace(/(?<![\d,.])\d{1,3}(?: \d{3})+(?!\d)/g, run => run.replace(spaced, '$1')).replace(/(?<![\d,.])\d{1,3}(?:\.\d{3})+(?![\d.])/g, run => run.replace(/\./g, ''));
  const joined = out !== text ? new Set([...text.matchAll(/(?<![\d,.])\d{1,3}(?:[ .]\d{3})+(?!\d)/g)].map(match => match[0].replace(/[ .]/g, ''))) : new Set();
  // The clock, whole dates and a famous piece that is named after its length.
  out = out.replace(/4['’′]33(?:''|["”″’'′])?(?!\d)/g, 'fire minutter og trettitre sekunder')
    .replace(/([Kk]lokken) (\d{1,2})[.:](\d\d)(?!\d)/g, (_, word, hour, minute) => `${word} ${cardinal(hour)} ${minute === '00' ? '' : Number(minute) < 10 ? `null ${cardinal(minute)}` : cardinal(minute)}`.trimEnd())
    .replace(new RegExp(`(\\d{1,2})\\.(\\d{1,2})\\.(\\d{4})(?!\\d)`, 'g'), (all, day, month, year) => Number(month) <= 12 && Number(month) > 0 ? `${ordinal(day)} ${MONTHS.split('|')[month - 1]} ${yearWords(year)}` : all)
    .replace(/(\d{1,2})\.?\s?[–-]\s?(\d{1,2})\. (?=\p{Ll})/gu, (_, from, to) => `${ordinal(from)} til ${ordinal(to)} `);
  // Kings and popes, also «Leopold 2.s styre» and at the end of a sentence.
  out = out.replace(new RegExp(`(${REGENT.source}) (\\d{1,2})\\.(s(?!\\p{L}))?`, 'gu'), (all, name, number, owner, at, whole) => {
    const rest = whole.slice(at + all.length), last = /^["»”)]*$/.test(rest) || /^\s+\p{Lu}(?!dolf|asa)/u.test(rest);
    return `${name} den ${ordinal(number)}${owner ? 's' : ''}${last && !owner ? '.' : ''}`;
  });
  out = out.replace(/Peter I Øy/g, 'Peter den førstes øy').replace(new RegExp(`(${REGENT.source}) ([IVX]+)(?=[\\s,.;:?!)»]|$)(?!\\. \\p{Lu}\\p{Ll}+(?=[ .,]))`, 'gu'), (all, name, numeral) => roman(numeral) ? `${name} den ${ordinal(roman(numeral))}` : all)
    .replace(/(\p{Lu}\p{Ll}+) (II|III|IV|VI|VII|VIII|IX|XI|XII|XIII|XIV|XV|XVI)(?=[\s,.;:?!)»]|$)/gu, (_, name, numeral) => `${name} den ${ordinal(roman(numeral))}`)
    .replace(/(?<=\p{L} )(II|III|IV|V|VI|VII|VIII|IX|XI|XII)(?=-\p{L})/gu, numeral => cardinal(roman(numeral)));
  out = out.replace(/(?<![\d,.])(\d{1,3})\.(?=\s+\p{Ll})/gu, (_, digits) => ordinal(digits)).replace(/((?:^|\s)[Dd]en) (\d{1,2})\.(?= Dalai Lama)/g, (_, article, digits) => `${article} ${ordinal(digits)}`);
  // «1100- og 1200-tallet», «1840-årene», «42-linjede».
  out = out.replace(/(\d{2,4})-(?= (?:og|til|eller) (?:\d{2,4}-)+(tallet|årene))/g, (_, digits, ending) => `${digits}-${ending}`)
    .replace(/(?<!\d)(\d{2,4})-((?:tall|år)\p{L}*)/gu, (_, digits, ending) => /^(tall|årene|åra)/.test(ending) ? periodWords(digits, ending) : `${cardinal(digits)}${ending}`)
    .replace(/(\d+)-(?=\p{L})/gu, (_, digits) => `${numberWords(digits, '')}-`);
  // «I 508/507» is one of two years, «1914–1918» is from one to the other.
  out = out.replace(/(\d{2,4})\/(\d{2,4})/g, '$1 eller $2').replace(/(\d)\s?[–-]\s?(?=\d)/g, '$1 til ').replace(/(\d{3,4})\s?[–-](?=[\s)])/g, 'fra $1');
  out = out.replace(/(?<!\d)(\d+),(\d+)/g, (_, whole, fraction) => decimal(whole, fraction));
  out = out.replace(/(\p{L})-?(\d)/gu, '$1 $2').replace(/(\d)(?=\p{L})/gu, '$1 ');
  return out.replace(/\d+/g, (digits, offset, whole) => joined.has(digits) ? cardinal(digits, {neuter: NEUTER.test(whole.slice(offset + digits.length))}) : numberWords(digits, whole.slice(offset + digits.length)));
}

/** The sentence as it should be said. Gives back plain words with ordinary punctuation, and no digits or signs. */
export function spoken(text) {
  let out = String(text ?? '').normalize('NFC').replace(/\u00ad/g, '').replace(/´/g, '’').replace(/[\u00a0\u202f\u2009\s]+/g, ' ').trim();
  if (!out) return '';
  out = formulas(out);
  out = out.replace(LETTERS, letters => letters.replace(/\//g, '').split('').join(' '));
  for (const [form, words] of AS_WORDS) out = out.replace(form, words);
  for (const [form, words] of SHORT) out = out.replace(form, words);
  out = out.replace(UNIT, (_, digit, unit) => `${digit} ${UNITS[unit]}`);
  out = numbers(out);
  out = out.replace(/ ?& ?/g, ' og ').replace(/(\p{L})–(?=\p{L})/gu, '$1-').replace(/ ?→ ?/g, ', så ').replace(/ \/ /g, ', ').replace(/(\p{Ll}{3,})\.(no|com|org)(?!\p{L})/gu, '$1 punkt $2').replace(/(\p{L})\/(?=\p{L})/gu, '$1 ').replace(/ [–—-] /g, ', ').replace(/[–—]/g, ', ');
  // An apostrophe inside a word is part of the name; at its end it only shows whose something is.
  out = out.replace(/(\p{L})['’](?!\p{L})/gu, '$1').replace(/[«»“”"„]/g, '').replace(/(^|\s)['’‘](?=\p{L})/gu, '$1');
  out = out.replace(/^\s*[([]/, '').replace(/\s*[([]\s*/g, ', ').replace(/\s*[)\]]\s*(?=[.,;:?!]|$)/g, '').replace(/\s*[)\]]\s*/g, ', ');
  return out.replace(/…/g, '...').replace(/,\s*(?=[.;:?!,])/g, '').replace(/([;:?!]),/g, '$1').replace(/\s+([.,;:?!])/g, '$1').replace(/^[\s,;:]+/, '').replace(/([?!])\.(?!\.)/g, '$1').replace(/(?<!\.)\.\.(?!\.)/g, '.').replace(/\s+/g, ' ').trim();
}

/** The answer to a card: a year is a year and a number counts its unit, whatever the text around it says. */
export function spokenAnswer(target) {
  const answer = String(target?.answer ?? '').trim();
  if (target?.answerFormat === 'year' && /^-?\d{1,4}$/.test(answer)) return yearWords(Math.abs(Number(answer)));
  const full = target?.numberUnit && !answer.includes(target.numberUnit) ? `${answer} ${target.numberUnit}` : answer;
  // A count of 1500 to 1999 is not a year, also when nothing follows it.
  return target?.answerFormat === 'number' && /^\d+$/.test(full) ? cardinal(full) : spoken(full);
}
