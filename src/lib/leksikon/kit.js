// The encyclopedia for one installed package: the articles' look-ups at once, the search index a little at a time.
import {buildCatalogue} from '../chests/catalogue.js';
import {createLibrary, pageTitle} from './article.js';
import {buildDocuments, groupOf} from './documents.js';
import {buildSlowly} from './engine.js';
import {buildDays} from './today.js';

const kits = new WeakMap();

export function kitFor(data, media = []) {
  const known = kits.get(data);
  if (known && known.media === media) return known;
  let texts = null, days = null, index = null, entries = null;
  const describe = id => { texts ||= buildCatalogue(data).byId; const card = texts.get(id); return card?.kind === 'person' ? card.text : ''; };
  const library = createLibrary(data, {media, describe});
  const kit = {data, media, library,
    get days() { return days ||= buildDays(data); },
    /** Resolves to the finished index. Built once, in small pieces, the first time someone is about to search. */
    index() { return index ||= buildSlowly(buildDocuments(data)); },
    /** Every page for A–Å: {id, title, group, letter, sort}. */
    get entries() { return entries ||= listEntries(library); }};
  kits.set(data, kit);
  return kit;
}

export const ALPHABET = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZÆØÅ', '#'];
const letterOf = text => {
  const first = text.match(/[\p{L}\p{N}]/u)?.[0]?.toUpperCase() || '#';
  if (ALPHABET.includes(first)) return first;
  const plain = first.normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
  return ALPHABET.includes(plain) ? plain : {Ö: 'Ø', Ä: 'Æ'}[first] || '#';
};
/** People stand under the last word of their name, as in other encyclopedias; everything else under the first. */
export function listEntries(library) {
  const compare = new Intl.Collator('nb').compare;
  return [...library.byId.values()].filter(entity => entity.type !== 'topic' || library.units.has(entity.id.replace(/^unit:/, ''))).map(entity => {
    const title = pageTitle(library, entity.id), words = title.split(' '), person = entity.type === 'person' && words.length > 1;
    const sort = person ? `${words.at(-1)} ${words.slice(0, -1).join(' ')}` : title.replace(/^[^\p{L}\p{N}]+/u, '');
    return {id: entity.id, title, group: groupOf(entity.type), type: entity.type, sort, letter: letterOf(sort)};
  }).sort((a, b) => compare(a.sort, b.sort) || (a.id < b.id ? -1 : 1));
}

/** A page to stumble upon: most often a topic, otherwise something with a page worth reading, and never one just read. */
export function randomPage(library, {rng = Math.random, avoid = []} = {}) {
  const skip = new Set(avoid), topics = [...library.units.keys()].map(id => `unit:${id}`);
  const others = [...library.byId.values()].filter(entity => entity.type !== 'topic' && (library.writtenAbout.has(entity.id) || ['lens', 'threshold', 'event', 'artwork'].includes(entity.type) || (entity.type === 'concept' || entity.type === 'person') && entity.layer === 'perspective')).map(entity => entity.id);
  const pool = rng() < .6 || !others.length ? topics : others, fresh = pool.filter(id => !skip.has(id)), from = fresh.length ? fresh : pool;
  return from[Math.min(from.length - 1, Math.floor(rng() * from.length))] || '';
}
