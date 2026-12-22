// Everything that can be guessed: the people, places, works, events and concepts in the installed package, the answers
// to the riddles and the other names in names.js. What is known about each of them (subject, time and place) comes from
// the package, and is only used to say how near a wrong guess is.
import {buildIndex, rank} from '../leksikon/engine.js';
import {distance, fold, wordsOf} from '../leksikon/normalize.js';
import {ALIASES} from '../leksikon/aliases.js';

/** What the answer to a riddle can be. `one` is used in «Svaret er …». */
export const KINDS = {
  person: {one: 'en person', ask: 'Hvem er jeg?'},
  figur: {one: 'en skikkelse fra myter eller diktning', ask: 'Hvem er jeg?'},
  sted: {one: 'et sted', ask: 'Hvor er jeg?'},
  verk: {one: 'et verk', ask: 'Hva er jeg?'},
  hendelse: {one: 'en hendelse', ask: 'Hva er jeg?'},
  begrep: {one: 'et begrep eller en ting', ask: 'Hva er jeg?'},
  institusjon: {one: 'en organisasjon eller institusjon', ask: 'Hva er jeg?'}
};
const KIND_OF = {
  person: 'person', 'fictional-character': 'figur',
  country: 'sted', 'country-area': 'sted', city: 'sted', region: 'sted', county: 'sted', 'former-county': 'sted', municipality: 'sted', place: 'sted',
  'literary-work': 'verk', 'scholarly-work': 'verk', artwork: 'verk', document: 'verk',
  concept: 'begrep', lens: 'begrep', threshold: 'hendelse', event: 'hendelse', 'military-operation': 'hendelse', 'space-mission': 'hendelse',
  organization: 'institusjon', award: 'institusjon', 'political-office': 'institusjon'
};
// When two have the same name, the one more people mean is offered.
const ORDER = ['country', 'country-area', 'city', 'county', 'region', 'municipality'];
const PRIZE_FIELDS = {'nobel-physics': 'naturvitenskap', 'nobel-chemistry': 'naturvitenskap', 'nobel-medicine': 'medisin', 'nobel-literature': 'litteratur', 'nobel-peace': 'samfunn', 'nobel-economics': 'okonomi'};
const PARTS = new Set(['in-region', 'located-in', 'part-of', 'capital-of', 'formerly-part-of']);

/** The entries as one list: {id, name, alt, kind, fields, years, place}. */
export function buildEntries(data, riddles = [], names = []) {
  const byId = new Map((data?.entities || []).map(entity => [entity.id, entity])), above = new Map(), born = new Map(), dated = new Map(), makers = new Map();
  for (const relation of data?.relationships || []) {
    if (PARTS.has(relation.type)) above.set(relation.from, [...(above.get(relation.from) || []), relation.to]);
    if (relation.type === 'birthplace-in-current-country') { born.set(relation.from, relation.to); if (relation.birthYear) dated.set(relation.from, [relation.birthYear, relation.birthYear + 70]); }
    if (['held-office', 'received'].includes(relation.type) && relation.year && !dated.has(relation.from)) dated.set(relation.from, [relation.year, relation.endYear || relation.year]);
    if (relation.type === 'author-of') makers.set(relation.to, relation.from);
  }
  /** The country, or the region when there is no country, that a place lies in. */
  const placeOf = id => {
    const queue = [id], seen = new Set(queue);
    for (const at of queue) { const entity = byId.get(at); if (entity?.geo || entity?.type === 'region') return at; for (const up of above.get(at) || []) if (!seen.has(up)) { seen.add(up); queue.push(up); } }
    return '';
  };
  const entries = new Map(), known = new Map();
  const add = entry => { entries.set(entry.id, entry); for (const name of [entry.name, ...entry.alt]) { const key = `${entry.kind}:${fold(name)}`; if (!known.has(key)) known.set(key, entry); } };
  for (const riddle of riddles) add({id: riddle.page.startsWith('unit:') ? `gate:${riddle.id}` : riddle.page, name: riddle.name, alt: riddle.accept || [], kind: riddle.kind, fields: riddle.fields, years: riddle.years || null, place: riddle.place || ''});
  for (const item of names) if (!known.has(`${item.kind}:${fold(item.name)}`)) add({id: `navn:${fold(item.name).replace(/\s+/g, '-')}`, name: item.name, alt: item.accept || [], kind: item.kind, fields: item.fields || [], years: item.years || null, place: item.place || ''});
  const rank = entity => { const at = ORDER.indexOf(entity.type); return at < 0 ? ORDER.length : at; };
  for (const entity of [...(data?.entities || [])].sort((a, b) => rank(a) - rank(b))) {
    const kind = KIND_OF[entity.type], meta = entity.metadata || {}, name = meta.norwegianTitle || entity.label;
    if (!kind || !name || entries.has(entity.id)) continue;
    const alt = [entity.officialName, meta.norwegianTitle && entity.label, ...(ALIASES[entity.id] || [])].filter(value => value && value !== name);
    // The same name twice, as Oslo the city and Oslo the county, is one guess.
    const same = known.get(`${kind}:${fold(name)}`);
    if (same) { for (const other of alt) if (!same.alt.includes(other)) same.alt = [...same.alt, other]; continue; }
    const prizes = (entity.collectionIds || []).map(id => PRIZE_FIELDS[id]).filter(Boolean);
    const fields = kind === 'sted' ? ['geografi'] : prizes.length ? [...new Set(prizes)] : entity.collectionIds?.includes('us-presidents') ? ['samfunn', 'moderne-historie', 'verdenshistorie']
      : entity.layer === 'perspective' ? ['ideer', 'verdenshistorie'] : entity.collectionIds?.includes('literature') ? ['litteratur'] : entity.collectionIds?.includes('art') ? ['kunst-musikk'] : entity.collectionIds?.includes('history') ? ['verdenshistorie', 'moderne-historie'] : [];
    const years = Number.isFinite(meta.birthYear) ? [meta.birthYear, meta.deathYear ?? meta.birthYear + 70] : Number.isFinite(meta.year) ? [meta.year, meta.year] : dated.get(entity.id) || null;
    add({id: entity.id, name, alt, kind, fields, years, place: kind === 'sted' ? placeOf(entity.id) : kind === 'person' ? born.get(entity.id) || (entity.collectionIds?.includes('us-presidents') && byId.has('geo-usa') ? 'geo-usa' : '') : placeOf(born.get(makers.get(entity.id)) || '')});
  }
  return [...entries.values()];
}

/** The look-up the screen uses: suggestions while typing, and what a typed guess means. */
export function createGuesses(data, riddles, names) {
  const entries = buildEntries(data, riddles, names), byId = new Map(entries.map(entry => [entry.id, entry]));
  const indexes = new Map();
  const indexFor = kind => {
    if (!indexes.has(kind)) indexes.set(kind, buildIndex(entries.filter(entry => entry.kind === kind).map(entry => ({id: entry.id, page: entry.id, group: kind, type: kind === 'person' ? 'person' : kind, title: entry.name, alt: entry.alt, names: [], lead: '', points: [], text: [], years: null, prior: 0}))));
    return indexes.get(kind);
  };
  const spelled = (entry, text) => [entry.name, ...entry.alt].some(name => wordsOf(name).join(' ') === text);
  return {
    entries, byId,
    /** Up to `limit` names that fit what is typed. Only names, never what the package says about them. */
    suggest(text, kind, limit = 5) { return text.trim().length < 2 ? [] : rank(indexFor(kind), text).slice(0, limit).map(result => byId.get(result.doc.id)); },
    /**
     * What a typed guess means: {entry} when it is clear, with `spelled` false when the learner should confirm it,
     * {options} when more than one fits, {other} when it exists but is another kind of thing, and {} when Atlas does not
     * know it. All names are treated the same, so none of this says anything about whether the guess was right.
     */
    read(text, kind) {
      const words = wordsOf(text).join(' ');
      if (!words) return {};
      const own = entries.filter(entry => entry.kind === kind), named = own.find(entry => wordsOf(entry.name).join(' ') === words);
      if (named) return {entry: named, spelled: true};
      // Another name for it, or only the surname: «Armstrong» can be more than one.
      const exact = own.filter(entry => spelled(entry, words) || kind === 'person' && wordsOf(entry.name).at(-1) === words);
      if (exact.length) return exact.length === 1 ? {entry: exact[0], spelled: true} : {options: exact.slice(0, 6)};
      const other = entries.find(entry => entry.kind !== kind && spelled(entry, words));
      const limit = words.length >= 8 ? 2 : words.length >= 5 ? 1 : 0;
      let best = limit + 1, near = [];
      if (limit) for (const entry of own) for (const name of [entry.name, ...entry.alt]) {
        const edits = distance(words, wordsOf(name).join(' '), limit);
        if (edits > limit || edits > best) continue;
        if (edits < best) { best = edits; near = []; }
        if (!near.includes(entry)) near.push(entry);
      }
      if (near.length && !other) return near.length === 1 ? {entry: near[0], spelled: false} : {options: near.slice(0, 5)};
      if (other) return {other};
      const loose = rank(indexFor(kind), text).slice(0, 5).map(result => byId.get(result.doc.id));
      return loose.length ? {options: loose} : {};
    }
  };
}
