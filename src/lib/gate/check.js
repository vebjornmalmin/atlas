// The rules a riddle has to follow, as far as a program can judge them. The tests run them on every riddle. They find
// facts that do not stand in the package, clues that give the answer away and clues that start too narrow; that the
// clue is true of the answer, and worth reading, is for a person to judge.
import {fold, stem, wordsOf} from '../leksikon/normalize.js';
import {KINDS} from './guesses.js';
import {CLUES} from './schedule.js';

export const CLUE_MIN = 28, CLUE_MAX = 190, AFTER_MAX = 330;
const FIELDS = ['id', 'name', 'kind', 'page', 'fields', 'from', 'years', 'place', 'accept', 'clues', 'after'];
// Names so wide that they may stand in the first two clues.
const WIDE = new Set(wordsOf('Europa Asia Afrika Amerika Nord-Amerika Sør-Amerika Latin-Amerika Mellom-Amerika Oseania Norden Skandinavia Midtøsten Vest-Europa Øst-Europa Sør-Europa Nord-Europa Øst-Asia Sør-Asia Sørøst-Asia Vest-Afrika Nord-Afrika Øst-Afrika Middelhavet Atlanterhavet Stillehavet Gud Jorda Jorden Sola Solen Månen Vesten Norge Norges Atlas'));
const SMALL = new Set(wordsOf('den det de en et ei der som og i på av til for fra med om the of and la le el von van da di første andre store gamle nye'));
const GAP = '[ \\u00a0\\u202f\\u2009]';
const numbers = text => [...String(text).matchAll(new RegExp(`\\d{1,3}(?:${GAP}\\d{3})+|\\d+(?:,\\d+)?`, 'g'))].map(match => match[0].replace(new RegExp(GAP, 'g'), ''));

/** Everything the package says on the pages a riddle builds on, as one text. */
export function createEvidence(data) {
  const units = new Map(data.curriculum.units.map(unit => [unit.id, unit])), entities = new Map(data.entities.map(entity => [entity.id, entity]));
  const cards = new Map(), links = new Map(), cache = new Map();
  for (const target of data.targets) { const key = target.unitId || target.entityId; if (key) cards.set(key, [...(cards.get(key) || []), target]); }
  for (const relation of data.relationships) for (const [id, other] of [[relation.from, relation.to], [relation.to, relation.from]]) links.set(id, [...(links.get(id) || []), {relation, other}]);
  const flat = value => value == null ? '' : typeof value === 'object' ? Object.values(value).map(flat).join(' ') : String(value);
  const card = target => [target.prompt, target.answer, ...(target.acceptedAnswers || []), target.explanation, target.hint, flat(target.timelineItems), flat(target.items), flat(target.pairs)].join(' ');
  function textOf(id) {
    if (cache.has(id)) return cache.get(id);
    const unit = units.get(id), entity = entities.get(id);
    const text = unit ? [unit.title, unit.summary, ...unit.lesson, ...unit.keyPoints, flat(unit.years), flat(unit.timeline), ...(cards.get(id) || []).map(card)].join(' ')
      : entity ? [entity.label, entity.officialName, entity.summary, flat(entity.metadata), ...(links.get(id) || []).map(({relation, other}) => [relation.context, relation.year, relation.endYear, relation.birthYear, relation.historicalCountry, entities.get(other)?.label].filter(Boolean).join(' ')), ...(cards.get(id) || []).map(card)].join(' ') : null;
    cache.set(id, text);
    return text;
  }
  // Words the package writes with a small letter somewhere are ordinary words, also at the start of a sentence.
  const ordinary = new Set();
  for (const unit of data.curriculum.units) for (const match of [...unit.lesson, ...unit.keyPoints, ...(cards.get(unit.id) || []).map(card)].join(' ').matchAll(/[\p{L}\p{N}]+/gu)) if (/^\p{Ll}/u.test(match[0])) ordinary.add(fold(match[0]));
  return {textOf, units, entities, ordinary};
}

/** Names in a text: words with a capital letter that are not just the start of a sentence. */
function namesOf(text, ordinary) {
  const found = [];
  for (const match of text.matchAll(/[\p{L}\p{N}]+/gu)) {
    if (!/^\p{Lu}/u.test(match[0])) continue;
    const start = /(^|[.!?:]\s*[«"]?|^[«"])$/u.test(text.slice(0, match.index)), word = fold(match[0]);
    if (start && (ordinary.has(word) || word.length >= 6 && [...ordinary].some(other => other.length >= 5 && (word.startsWith(other) || other.startsWith(word))) || SMALL.has(word) || /^(jeg|min|mine|mitt|meg)$/.test(word) || wordsOf(match[0]).join('').length < 3)) continue;
    found.push({word, start, raw: match[0]});
  }
  return found;
}

/** {errors, notes}: what is wrong with one riddle, and what a person should look at once more. */
export function checkRiddle(riddle, evidence) {
  const errors = [], notes = [], bad = text => errors.push(text);
  const domains = new Set([...evidence.units.values()].map(unit => unit.domainId));
  for (const key of Object.keys(riddle)) if (!FIELDS.includes(key)) bad(`ukjent felt ${key}`);
  if (!/^[a-z0-9-]+$/.test(riddle.id || '')) bad('id');
  if (!riddle.name || !KINDS[riddle.kind]) bad('navn eller slag');
  if (!Array.isArray(riddle.fields) || !riddle.fields.length || riddle.fields.some(field => !domains.has(field))) bad(`fag: ${riddle.fields}`);
  const page = riddle.page?.startsWith('unit:') ? evidence.units.has(riddle.page.slice(5)) : evidence.entities.has(riddle.page);
  if (!page) bad(`siden finnes ikke: ${riddle.page}`);
  const texts = (riddle.from || []).map(id => evidence.textOf(id));
  (riddle.from || []).forEach((id, at) => { if (texts[at] == null) bad(`grunnlaget finnes ikke: ${id}`); });
  if (!riddle.from?.length) bad('mangler grunnlag');
  if (riddle.place && !['country', 'country-area', 'region'].includes(evidence.entities.get(riddle.place)?.type)) bad(`stedet er ikke et land eller en region: ${riddle.place}`);
  const all = texts.filter(Boolean).join(' '), known = wordsOf(all), have = new Set(known), stems = new Set(known.map(stem)), counts = new Set(numbers(all));
  const stands = word => have.has(word) || stems.has(stem(word)) || word.length >= 5 && known.some(other => other.startsWith(word) || other.length >= 5 && word.startsWith(other));
  if (riddle.years) {
    const [from, to] = riddle.years;
    if (!(Number.isInteger(from) && Number.isInteger(to) && from <= to)) bad('årene');
    for (const year of [from, to]) {
      const century = Math.floor(Math.abs(year) / 100) * 100, unitYear = (riddle.from || []).some(id => { const years = evidence.units.get(id)?.years; return years && (years.from === year || years.to === year); });
      if (!counts.has(String(Math.abs(year))) && !unitYear && !(counts.has(String(century)) && [0, 99].includes(Math.abs(year) % 100))) bad(`året ${year} står ikke i grunnlaget`);
    }
  }
  if (riddle.clues?.length !== CLUES) { bad(`${riddle.clues?.length} ledetråder`); return {errors, notes}; }
  const parts = names => names.flatMap(wordsOf).filter(word => word.length >= 3 && !SMALL.has(word) && !/^\d+$/.test(word));
  // The name itself never stands in a clue. Another name for it may, but only in the last two.
  const secret = parts([riddle.name]), others = parts([riddle.name, ...(riddle.accept || [])]);
  riddle.clues.forEach((clue, at) => {
    const label = `ledetråd ${at + 1}`;
    if (clue.length < CLUE_MIN || clue.length > CLUE_MAX) bad(`${label}: ${clue.length} tegn`);
    if (!/[.?…»]$/.test(clue)) bad(`${label}: mangler punktum`);
    if (clue.includes('!')) bad(`${label}: utropstegn`);
    for (const word of wordsOf(clue)) for (const name of at < 4 ? others : secret) if (stem(word) === stem(name) || name.length >= 5 && word.includes(stem(name)) || word.length >= 6 && name.includes(stem(word)) && stem(word).length >= 6) bad(`${label}: «${word}» røper navnet`);
    const names = namesOf(clue, evidence.ordinary), counted = numbers(clue);
    if (at < 2) {
      const narrow = names.filter(item => !WIDE.has(item.word) && !(item.start && !stands(item.word)));
      if (narrow.length && !(at === 1 && narrow.every(item => [...evidence.entities.values()].some(entity => ['country', 'country-area'].includes(entity.type) && wordsOf(entity.label).includes(item.word.replace(/s$/, '')))))) bad(`${label}: navnet «${narrow.map(item => item.raw).join(', ')}» er for tidlig`);
      if (counted.some(value => /^\d{3,4}$/.test(value) && !new RegExp(`${value}-tallet`).test(clue))) bad(`${label}: årstall er for tidlig`);
    }
    for (const value of counted) if (!counts.has(value)) bad(`${label}: tallet ${value} står ikke i grunnlaget`);
    for (const item of names) if (!stands(item.word) && !(at < 2 && WIDE.has(item.word))) (item.start ? notes : errors).push(`${label}: navnet «${item.raw}» står ikke i grunnlaget`);
  });
  if (new Set(riddle.clues.map(clue => clue.toLowerCase())).size !== CLUES) bad('to like ledetråder');
  if (narrowness(riddle.clues.slice(0, 2), evidence) >= narrowness(riddle.clues.slice(4), evidence)) bad('de siste ledetrådene er ikke smalere enn de første');
  if (!riddle.after || riddle.after.length < 40 || riddle.after.length > AFTER_MAX) bad(`forklaringen: ${riddle.after?.length} tegn`);
  else {
    for (const value of numbers(riddle.after)) if (!counts.has(value)) bad(`forklaringen: tallet ${value} står ikke i grunnlaget`);
    for (const item of namesOf(riddle.after, evidence.ordinary)) if (!stands(item.word) && !others.some(name => stem(name) === stem(item.word))) (item.start ? notes : errors).push(`forklaringen: navnet «${item.raw}» står ikke i grunnlaget`);
  }
  return {errors, notes};
}

/** How much a set of clues pins down: names, numbers and titles, and words the package seldom uses. */
export function narrowness(clues, evidence) {
  return clues.reduce((sum, clue) => {
    const words = wordsOf(clue).filter(word => word.length > 3);
    const hooks = namesOf(clue, evidence.ordinary).filter(item => !WIDE.has(item.word)).length + numbers(clue).length + (clue.match(/«/g) || []).length;
    return sum + 2 * hooks + words.filter(word => rarity(word, evidence) > 6).length / Math.max(6, words.length);
  }, 0) / clues.length;
}
function rarity(word, evidence) {
  if (!evidence.common) {
    evidence.common = new Map();
    for (const id of evidence.units.keys()) for (const key of new Set(wordsOf(evidence.textOf(id)).map(stem))) evidence.common.set(key, (evidence.common.get(key) || 0) + 1);
  }
  return Math.log2(evidence.units.size * 2 / (evidence.common.get(stem(word)) || .5));
}
