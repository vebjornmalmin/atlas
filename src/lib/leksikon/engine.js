// The search itself: an index over the documents, and the ranking. Nothing here knows about the screen, the database or
// what the learner has answered; the caller says which answers may be shown.
import {beforeKey, distance, fold, isNumber, placedWords, readQuery, sound, stem, takeYears, wordsOf} from './normalize.js';
import {GROUPS} from './documents.js';

const FIELDS = {title: 0, alt: 1, names: 2, lead: 3, points: 4, text: 5};
const WEIGHT = [10, 8, 5, 3, 2.4, 1];
const MAX_COUNT = 7;
const isYear = word => /^fkr\d/.test(word);

export function createIndex(documents) {
  return {documents, words: new Map(), titles: new Array(documents.length), next: 0, sorted: null, stems: new Map(), heard: new Map()};
}

function addDocument(index, at) {
  const doc = index.documents[at], seen = new Map();
  const add = (value, field) => {
    if (!value) return;
    const {rest, years} = takeYears(value);
    for (const word of [...wordsOf(rest), ...years.map(year => beforeKey(-year))]) {
      const key = `${word}\n${field}`;
      seen.set(key, (seen.get(key) || 0) + 1);
    }
  };
  for (const field of Object.keys(FIELDS)) {
    const value = doc[field];
    if (Array.isArray(value)) for (const part of value) add(part, FIELDS[field]); else add(value, FIELDS[field]);
  }
  for (const [key, count] of seen) {
    const cut = key.indexOf('\n'), word = key.slice(0, cut), posting = at * 64 + Number(key.slice(cut + 1)) * 8 + Math.min(count, MAX_COUNT);
    const list = index.words.get(word);
    if (list) list.push(posting); else { index.words.set(word, [posting]); addWord(index, word); }
  }
  index.titles[at] = {title: wordsOf(doc.title), alt: doc.alt.map(name => wordsOf(name)), names: doc.names.filter(name => /^\p{Lu}.*\s\p{Lu}/u.test(name)).map(name => wordsOf(name))};
}

/** A new word, filed under its root and under how it sounds. */
function addWord(index, word) {
  if (isNumber(word) || isYear(word)) return;
  for (const [map, key] of [[index.stems, stem(word)], [index.heard, sound(word)]]) { const list = map.get(key); if (list) list.push(word); else map.set(key, [word]); }
}

/** Adds documents until `until()` says stop. True when everything is in. */
export function addSome(index, until = () => false) {
  while (index.next < index.documents.length) {
    addDocument(index, index.next++);
    if (index.next % 16 === 0 && until()) break;
  }
  if (index.next < index.documents.length) return false;
  index.sorted ||= [...index.words.keys()].sort();
  return true;
}

export function buildIndex(documents) { const index = createIndex(documents); addSome(index); return index; }

/** Builds the index a few milliseconds at a time, so typing and scrolling never wait for it. */
export async function buildSlowly(documents, {slice = 8, pause = () => new Promise(resolve => setTimeout(resolve, 0)), clock = () => performance.now(), cancelled = () => false} = {}) {
  const index = createIndex(documents);
  for (;;) {
    const end = clock() + slice;
    if (addSome(index, () => clock() >= end)) return index;
    await pause();
    if (cancelled()) return null;
  }
}

export function indexSize(index) {
  let postings = 0;
  for (const list of index.words.values()) postings += list.length;
  return {documents: index.documents.length, words: index.words.size, postings};
}

function firstFrom(sorted, prefix) {
  let low = 0, high = sorted.length;
  while (low < high) { const mid = (low + high) >> 1; if (sorted[mid] < prefix) low = mid + 1; else high = mid; }
  return low;
}

/** The words in the index a typed word can mean: Map word → how good the match is (0–1). */
function candidates(index, word, loose) {
  const found = new Map();
  const offer = (term, quality) => { if ((found.get(term) || 0) < quality) found.set(term, quality); };
  if (index.words.has(word)) offer(word, 1);
  if (isYear(word)) return found;
  if (isNumber(word)) {
    // A year being typed: 18 finds 1814, but only weakly.
    if (!found.size && word.length >= 2) for (let at = firstFrom(index.sorted, word); at < index.sorted.length && index.sorted[at].startsWith(word); at++) offer(index.sorted[at], .3);
    return found;
  }
  const root = stem(word);
  for (const term of index.stems.get(root) || []) offer(term, .93);
  const spoken = sound(word);
  if (spoken.length >= 3) for (const term of index.heard.get(spoken) || []) offer(term, .7);
  // Longer words that begin with or contain what was typed count less when the word itself exists: «Kant» is not Kantorovich.
  const partly = found.size ? .6 : 1;
  for (const prefix of root.length >= 4 && root !== word ? [word, root] : [word]) {
    if (prefix.length < 2) continue;
    for (let at = firstFrom(index.sorted, prefix); at < index.sorted.length && index.sorted[at].startsWith(prefix); at++) offer(index.sorted[at], partly * ((prefix === word ? .55 : .4) + .3 * prefix.length / index.sorted[at].length));
  }
  if (root.length >= 4) for (const term of index.sorted) if (term.length > root.length && term.includes(root) && !found.has(term)) offer(term, partly * (.25 + .2 * root.length / term.length));
  // A misspelling is only looked for when the word as written leads nowhere, or when the whole search did.
  if ((loose || !index.words.has(word) && !index.stems.has(root)) && word.length >= 4) {
    const limit = word.length >= 8 ? 2 : 1;
    for (const term of index.sorted) {
      if (term.length < 3 || isNumber(term) || isYear(term) || Math.abs(term.length - word.length) > limit) continue;
      const edits = distance(word, term, limit);
      if (edits <= limit) offer(term, (term[0] === word[0] ? .72 : .5) - .1 * edits);
    }
    if (spoken.length >= 7) for (const [heard, terms] of index.heard) if (heard[0] === spoken[0] && heard !== spoken && distance(spoken, heard, 1) <= 1) for (const term of terms) offer(term, .5);
  }
  return found;
}

function rankWords(index, words, loose) {
  const total = index.documents.length, rows = new Map();
  for (const word of words) {
    const best = new Map();
    for (const [term, quality] of candidates(index, word, loose)) {
      const postings = index.words.get(term), rarity = Math.log(1 + total / postings.length);
      for (const posting of postings) {
        const at = Math.floor(posting / 64), field = (posting >> 3) & 7, count = posting & 7;
        const score = WEIGHT[field] * quality * rarity * (1 + .12 * (count - 1));
        const known = best.get(at);
        if (!known) best.set(at, {score, sum: score, terms: new Set([term]), title: field <= 1 && quality >= .5});
        else { known.sum += score; if (score > known.score) known.score = score; known.terms.add(term); if (field <= 1 && quality >= .5) known.title = true; }
      }
    }
    for (const [at, hit] of best) {
      if (!rows.has(at)) rows.set(at, {at, found: 0, score: 0, titled: 0, terms: new Set()});
      const row = rows.get(at);
      row.found++; row.score += hit.score + .15 * (hit.sum - hit.score); if (hit.title) row.titled++;
      for (const term of hit.terms) row.terms.add(term);
    }
  }
  return rows;
}

const same = (a, b) => a.length === b.length && a.every((word, at) => word === b[at]);
const starts = (long, short) => short.length > 0 && short.length <= long.length && short.every((word, at) => at === short.length - 1 ? long[at].startsWith(word) : long[at] === word);
const rooted = words => words.map(stem);

/** What a title adds: the page called exactly this comes first, then pages whose name is mostly what was typed. */
function titleBonus(names, words, whole, person) {
  if (!words.length) return 0;
  // A topic is also the page for the people and things it asks about, when they have none of their own. Only full names count:
  // one word with a capital letter may just as well be an ordinary word at the start of an answer.
  let bonus = names.names.some(name => same(name, whole) || same(name, words)) ? 90 : 0;
  for (const [name, share] of [[names.title, 1], ...names.alt.map(alt => [alt, .85])]) {
    if (!name.length) continue;
    if (same(name, whole) || same(name, words)) bonus = Math.max(bonus, 90 * share);
    else if (same(rooted(name), rooted(words))) bonus = Math.max(bonus, 75 * share);
    else {
      const roots = new Set(rooted(name)), hits = words.filter(word => roots.has(stem(word))).length;
      if (starts(name, whole) || starts(name, words)) bonus = Math.max(bonus, 18 * share + 20 * share * whole.join('').length / name.join('').length);
      // A surname alone is how most people look for a person.
      if (hits === words.length) bonus = Math.max(bonus, (person && stem(name.at(-1)) === stem(words.at(-1)) ? 45 : 14) * share + 16 * share * hits / name.length);
    }
  }
  return bonus;
}

/**
 * Everything that matches, best first: [{doc, score, terms}]. `terms` are the words in the text that matched, for marking.
 * All words must be found. When that gives nothing, misspellings are tried for every word, and then all words but one.
 */
export function rank(index, input) {
  const query = typeof input === 'string' ? readQuery(input) : input;
  const words = [...query.words, ...query.before.map(year => beforeKey(-year))];
  if (!words.length || !index.sorted) return [];
  let rows = rankWords(index, words, false), need = words.length;
  const enough = () => [...rows.values()].some(row => row.found >= need);
  // A year is also a point in time: topics that cover it count even when they never write the number.
  const year = query.years.length === 1 && query.years[0], onlyYear = year !== false && words.length === 1;
  if (!enough() && !onlyYear) { rows = rankWords(index, words, true); if (!enough() && need > 1) need--; if (!enough() && need > 1 && words.length >= 4) need--; }
  const whole = query.whole ? query.whole.split(' ') : [], plain = query.raw.toLowerCase();
  const results = [];
  for (const row of rows.values()) {
    if (row.found < need) continue;
    const doc = index.documents[row.at];
    let score = row.score / Math.sqrt(words.length) + doc.prior + titleBonus(index.titles[row.at], query.words, whole, doc.type === 'person');
    if (row.titled === words.length) score += 10;
    if (plain && (doc.title.toLowerCase() === plain || doc.alt.some(name => name.toLowerCase() === plain))) score += 12;
    if (doc.type === 'question') score = score * .45 - 4;
    if (doc.type === 'answer') score = score * .4 - 6;
    if (year !== false && doc.years && covers(doc.years, year)) score += doc.years.exact ? 6 : 16 - Math.min(12, 2 * Math.log10(1 + doc.years.to - doc.years.from));
    results.push({doc, score, terms: row.terms});
  }
  if (onlyYear) {
    const present = new Set(results.map(result => result.doc.id));
    for (const doc of index.documents) if (doc.type === 'topic' && doc.years && covers(doc.years, year) && !present.has(doc.id))
      results.push({doc, score: 14 - 2.5 * Math.log10(1 + doc.years.to - doc.years.from), terms: new Set(), covers: year});
  }
  // Far-fetched matches only get in the way when there is a good one.
  const floor = Math.max(0, ...results.map(result => result.score)) * .08;
  return results.filter(result => result.doc.target || result.covers || result.score >= floor).sort((a, b) => b.score - a.score || b.doc.prior - a.doc.prior || a.doc.title.localeCompare(b.doc.title, 'nb') || (a.doc.id < b.doc.id ? -1 : 1));
}
const covers = (years, year) => years.from <= year && year <= years.to;

/** Splits a text into plain and marked pieces: [{text, hit}]. */
export function marked(text, terms) {
  const pieces = [];
  let at = 0;
  const add = (value, hit) => { if (value) pieces.push({text: value, hit}); };
  for (const place of placedWords(text)) {
    if (!terms.has(place.word)) continue;
    add(text.slice(at, place.from), false); add(text.slice(place.from, place.to), true); at = place.to;
  }
  const {years} = takeYears(text);
  if (years.some(year => terms.has(beforeKey(-year)))) return markYears(text, terms);
  add(text.slice(at), false);
  return pieces;
}
function markYears(text, terms) {
  const pieces = [];
  let at = 0;
  for (const match of text.matchAll(/(\d{1,2}[  ]\d{3}|\d{1,5})\s*f\.\s*Kr\.?/giu)) {
    if (!terms.has(beforeKey(Number(match[1].replace(/\D/g, ''))))) continue;
    if (match.index > at) pieces.push({text: text.slice(at, match.index), hit: false});
    pieces.push({text: match[0], hit: true}); at = match.index + match[0].length;
  }
  if (at < text.length) pieces.push({text: text.slice(at), hit: false});
  return pieces;
}

const sentences = text => String(text).split(/(?<=[.?!])\s+(?=[\p{Lu}«\d])/u);
export const SNIPPET = 150;

/** The sentence that says most about why a page was found, cut to fit two lines. Empty when only the title matched. */
export function snippet(doc, terms) {
  let best = null;
  for (const [weight, part] of [[1.1, doc.lead], ...doc.points.map(point => [1.05, point]), ...doc.text.map(paragraph => [1, paragraph])]) for (const line of sentences(part || '')) {
    const hits = new Set(placedWords(line).map(place => place.word).filter(word => terms.has(word)));
    for (const year of takeYears(line).years) if (terms.has(beforeKey(-year))) hits.add(beforeKey(-year));
    const score = hits.size * weight - line.length / 4000;
    if (hits.size && (!best || score > best.score)) best = {line, score};
  }
  if (!best) return '';
  if (best.line.length <= SNIPPET) return best.line;
  // Cut around the first match, at whole words.
  const first = placedWords(best.line).find(place => terms.has(place.word))?.from ?? 0;
  let from = Math.max(0, Math.min(first - 40, best.line.length - SNIPPET)), to = from + SNIPPET;
  if (from) from = best.line.indexOf(' ', from) + 1;
  if (to < best.line.length) to = best.line.lastIndexOf(' ', to);
  return `${from ? '… ' : ''}${best.line.slice(from, to)}${to < best.line.length ? ' …' : ''}`;
}

/**
 * The results the screen shows. `open(targetId)` says whether the learner may see the answer to a question, `owned` the
 * cards in Samlingen, `closed` the questions that are open right now and must not be found at all.
 * A question found only by its answer is never listed; the learner is told how many there are.
 */
export function search(index, text, {open = () => false, owned = null, closed = [], group = ''} = {}) {
  const query = readQuery(text), ranked = rank(index, query);
  const groups = new Map(), questions = new Map(), secret = new Set();
  const into = (name, result) => { if (!groups.has(name)) groups.set(name, []); groups.get(name).push(result); };
  for (const result of ranked) {
    const {doc} = result;
    if (!doc.target) { into(doc.group, result); continue; }
    if (closed.includes(doc.target)) continue;
    if (doc.type === 'answer' && !open(doc.target)) { secret.add(doc.target); continue; }
    if (questions.has(doc.target)) continue;
    questions.set(doc.target, result); into('sporsmal', result);
  }
  for (const id of questions.keys()) secret.delete(id);
  if (owned) for (const result of ranked) if (!result.doc.target && owned.has(result.doc.id) && result.score >= 40) into('kort', result);
  const order = Object.keys(GROUPS), last = new Set(['sporsmal', 'kort']);
  const list = [...groups].map(([id, results]) => ({id, title: GROUPS[id].title, results, best: results[0].score}))
    .sort((a, b) => Number(last.has(a.id)) - Number(last.has(b.id)) || b.best - a.best || order.indexOf(a.id) - order.indexOf(b.id));
  const pages = ranked.filter(result => !result.doc.target);
  return {query, first: pages[0] || null, groups: group ? list.filter(item => item.id === group) : list, all: list.map(({id, title, results}) => ({id, title, count: results.length})),
    total: list.reduce((sum, item) => sum + item.results.length, 0), hidden: secret.size, uncertain: pages.length > 0 && !pages[0].terms.size ? false : isUncertain(query, pages[0])};
}

/** True when the best page was found by another spelling than the one typed, so the screen can say so. */
function isUncertain(query, first) {
  if (!first || !query.words.length) return false;
  return !query.words.some(word => isNumber(word) || [...first.terms].some(term => term.includes(stem(word)) || stem(term) === stem(word)));
}
export {fold};
