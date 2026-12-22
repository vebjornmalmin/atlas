// Which pages a text names. Links in the articles come from this and nothing else: a page is linked when its own name
// stands in the text. Names that usually mean something else in the topics are left out by hand, below.

// Municipalities, islands and ideas with the same name as something the topics really write about.
const OTHER_MEANING = new Set(['Sola', 'Hole', 'Gran', 'Stad', 'Rana', 'Frøya', 'Man', 'Verden', 'Niger', 'Jordan', 'Georgia', 'Sofia', 'Victoria', 'Hamilton', 'Kingston', 'Santiago', 'Alice', 'Roman', 'Essay', 'Epos', 'Satire', 'Skuespill',
  'Moss', 'Nes', 'Os', 'Tana', 'Vang', 'Vik', 'Lund', 'Time', 'Sel', 'Voss', 'Vår', 'Høyanger', 'Eidsvoll', 'dramatikk og prosa', 'fremskrittstro', 'Troms', 'Amerika']);
const LINKED = new Set(['topic', 'person', 'country', 'country-area', 'city', 'region', 'county', 'former-county', 'municipality', 'place', 'literary-work', 'scholarly-work', 'artwork', 'document', 'concept', 'space-mission', 'military-operation', 'organization', 'fictional-character']);
// When two pages have the same name, the first of these is linked.
const ORDER = ['person', 'country', 'country-area', 'city', 'literary-work', 'artwork', 'document', 'county', 'region', 'topic', 'concept', 'scholarly-work', 'municipality'];
const rank = type => { const at = ORDER.indexOf(type); return at < 0 ? ORDER.length : at; };
const loose = type => type === 'topic' || type === 'concept';
const first = name => name.match(/[\p{L}\p{N}]+/u)?.[0].toLowerCase() || '';

/** The names that can be linked, filed under their first word with the longest first. */
export function buildNames(data) {
  const names = new Map();
  for (const entity of data?.entities || []) {
    const name = entity.metadata?.norwegianTitle || entity.label;
    if (!LINKED.has(entity.type) || !name || name.length < 4 && !/^(USA|FN|EU)$/.test(name) || OTHER_MEANING.has(name) || entity.id.startsWith('concept-metahistory-')) continue;
    // Institutions with one ordinary word as their name are only in the prize register.
    if (entity.type === 'organization' && !/\s/.test(name) && name !== name.toUpperCase()) continue;
    const key = name.toLowerCase(), known = names.get(key);
    if (!known || rank(entity.type) < rank(known.type)) names.set(key, {id: entity.id, type: entity.type, name, key, loose: loose(entity.type)});
  }
  return fileNames([...names.values()]);
}

/** Any list of {id, type, name, key, loose} filed for namesIn. */
export function fileNames(items) {
  const byWord = new Map();
  for (const item of items) { const word = first(item.name); if (!byWord.has(word)) byWord.set(word, []); byWord.get(word).push(item); }
  for (const list of byWord.values()) list.sort((a, b) => b.name.length - a.name.length || (a.id < b.id ? -1 : 1));
  return byWord;
}

// A name stands alone and may take the genitive s. Inside a hyphenated name (Sør-Sudan) it is part of something else.
const AFTER = /^s?(?![\p{L}\p{N}]|-\p{L})/u;

/** The pages named in a text: [{id, type, from, to}] in order, never overlapping. */
export function namesIn(names, text) {
  const value = String(text || ''), lower = value.toLowerCase(), found = [];
  let end = 0;
  for (const match of value.matchAll(/[\p{L}\p{N}]+/gu)) {
    const from = match.index, word = match[0].toLowerCase();
    if (from < end || value[from - 1] === '-') continue;
    const list = [...(names.get(word) || []), ...(word.endsWith('s') ? names.get(word.slice(0, -1)) || [] : [])];
    // Only topics and concepts may be written with another first letter than their page.
    const item = list.find(name => (name.loose ? lower.startsWith(name.key, from) : value.startsWith(name.name, from)) && AFTER.test(value.slice(from + name.name.length, from + name.name.length + 3)));
    if (!item) continue;
    end = from + item.name.length;
    found.push({id: item.id, type: item.type, from, to: end});
  }
  return found;
}

/** Text in pieces, the first mention of each page as a link: [{text, page?}]. `seen` runs through the whole article. */
export function linkText(names, text, seen = new Set()) {
  const pieces = [];
  let at = 0;
  for (const mention of namesIn(names, text)) {
    if (seen.has(mention.id) || mention.from < at) continue;
    seen.add(mention.id);
    if (mention.from > at) pieces.push({text: text.slice(at, mention.from)});
    pieces.push({text: text.slice(mention.from, mention.to), page: mention.id});
    at = mention.to;
  }
  if (at < text.length) pieces.push({text: text.slice(at)});
  return pieces;
}
