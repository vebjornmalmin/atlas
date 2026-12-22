// The cards in Samlingen, built from the installed knowledge package. Nothing here is written by hand
// for a single card: title, text, set and rarity all follow from the package, so a content update
// brings its own cards. A card has the same ID as the entity it shows, so a collection survives updates.
import {formatYear} from '../core-curriculum.js';

/** Commonest first. The index is also the rank. */
export const RARITIES = [
  {id: 'vanlig', label: 'Vanlig', share: 0.60},
  {id: 'sjelden', label: 'Sjelden', share: 0.25},
  {id: 'epos', label: 'Epos', share: 0.11},
  {id: 'legende', label: 'Legende', share: 0.04}
];
export const RARITY_RANK = Object.fromEntries(RARITIES.map((rarity, index) => [rarity.id, index]));
export const rarityLabel = id => RARITIES[RARITY_RANK[id] ?? 0].label;

export const KINDS = {
  emne: {label: 'Emne', one: 'et emne', group: 'emne'},
  person: {label: 'Person', one: 'en person', group: 'person'},
  verk: {label: 'Verk', one: 'et verk', group: 'verk'},
  kunstverk: {label: 'Kunstverk', one: 'et kunstverk', group: 'verk'},
  begrep: {label: 'Begrep', one: 'et begrep', group: 'begrep'},
  blikk: {label: 'Historiesyn', one: 'et historiesyn', group: 'begrep'},
  land: {label: 'Land', one: 'et land eller område', group: 'land'},
  hendelse: {label: 'Hendelse', one: 'en hendelse', group: 'hendelse'},
  terskel: {label: 'Terskel', one: 'en terskel', group: 'hendelse'}
};

/** Sets beside the subjects in the curriculum. `domains` says which subjects lead to them. */
export const EXTRA_SETS = [
  {id: 'historiesyn', title: 'Historiesyn', domains: ['ideer', 'verdenshistorie', 'moderne-historie']},
  {id: 'land-europa', title: 'Land i Europa', domains: ['geografi', 'samfunn']},
  {id: 'land-asia', title: 'Land i Asia', domains: ['geografi', 'verden-utenfor-europa']},
  {id: 'land-afrika', title: 'Land i Afrika', domains: ['geografi', 'verden-utenfor-europa']},
  {id: 'land-amerika', title: 'Land i Amerika', domains: ['geografi', 'verden-utenfor-europa']},
  {id: 'land-oseania', title: 'Land i Oseania', domains: ['geografi']}
];
const CONTINENT_SET = {europe: 'land-europa', asia: 'land-asia', africa: 'land-afrika', americas: 'land-amerika', oceania: 'land-oseania'};
const AWARDS = {
  Physics: {set: 'naturvitenskap', name: 'Nobelprisen i fysikk'}, Chemistry: {set: 'naturvitenskap', name: 'Nobelprisen i kjemi'},
  'Physiology or Medicine': {set: 'medisin', name: 'Nobelprisen i fysiologi eller medisin'}, Literature: {set: 'litteratur', name: 'Nobelprisen i litteratur'},
  Peace: {set: 'samfunn', name: 'Nobels fredspris'}, 'Economic Sciences': {set: 'samfunn', name: 'Økonomiprisen til minne om Alfred Nobel'}
};
const NOBEL_COLLECTION = [['nobel-medicine', 'medisin'], ['nobel-physics', 'naturvitenskap'], ['nobel-chemistry', 'naturvitenskap'], ['nobel-literature', 'litteratur'], ['nobel-peace', 'samfunn'], ['nobel-economics', 'samfunn'], ['nobel', 'naturvitenskap']];

// Shown without fanfare: a dark, plain drawing and no light or music when the card is turned.
export const QUIET = new Set(['mh-holocaust']);

// Links worked out from the register or from news items say little about how central something is.
const WEAK_LINKS = new Set(['knowledge-flow', 'mentions', 'award-time-affiliation', 'award-category']);
const MIN_TEXT = 40;
// Register sentences that only make sense beside the award they were written for.
const DEPENDENT = /^(Prisen|Kjemiprisen|Fysikkprisen|Den første fysikkprisen|Anerkjent for|Presidentperioder|Prisvinner|Nobelpriskategori|Oppført som)/;

const sentence = text => { const value = String(text || '').trim(); return !value || /[.!?…»]$/.test(value) ? value : `${value}.`; };
const capital = text => /^\p{Ll}(?!\p{Lu})/u.test(text) ? text[0].toUpperCase() + text.slice(1) : text;
const list = names => names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} og ${names.at(-1)}`;
const span = (from, to) => to == null ? `født ${formatYear(from)}` : from === to ? formatYear(from) : `${formatYear(from)}–${formatYear(to)}`;
const ageLabel = years => years >= 1e9 ? `${String(Math.round(years / 1e8) / 10).replace('.', ',')} milliarder år siden` : years >= 1e6 ? `${Math.round(years / 1e6)} millioner år siden` : years >= 10000 ? `${Math.round(years / 1000)} 000 år siden` : `${years} år siden`;
const lastYear = text => Number(String(text).match(/\b(1\d{3}|20\d{2})\b(?!.*\b(?:1\d{3}|20\d{2})\b)/)?.[1]) || null;

/** Every card in the installed package, with sets and look-ups. Deterministic: same package, same catalogue. */
export function buildCatalogue(pack) {
  const entities = new Map((pack?.entities || []).map(entity => [entity.id, entity]));
  const curriculum = pack?.curriculum || {domains: [], units: []};
  const label = id => entities.get(id)?.label || '';
  const links = new Map(), questions = new Map();
  const link = (from, relation, to) => { if (!links.has(from)) links.set(from, []); links.get(from).push({...relation, other: to}); };
  for (const relation of pack?.relationships || []) { link(relation.from, relation, relation.to); link(relation.to, relation, relation.from); }
  for (const target of pack?.targets || []) if (target.entityId) questions.set(target.entityId, (questions.get(target.entityId) || 0) + 1);
  const linksOf = (id, type) => (links.get(id) || []).filter(relation => relation.type === type);

  const cards = [], titles = new Set();
  const domainIds = new Set(curriculum.domains.map(domain => domain.id));
  const add = card => {
    if (!card?.title || !card.sourceIds?.length || String(card.text).length < MIN_TEXT) return;
    if (!domainIds.has(card.set) && !EXTRA_SETS.some(set => set.id === card.set)) return;
    // The register can hold the same work twice under two IDs; it gets one card.
    const name = `${card.kind}:${card.title}:${card.period}:${card.text}`;
    if (titles.has(name)) return;
    titles.add(name);
    cards.push(card);
  };

  // Topics. A topic is connected to what it builds on and everything that builds on it, directly or further on.
  const builtOn = new Map();
  for (const unit of curriculum.units) for (const id of unit.prerequisites || []) { if (!builtOn.has(id)) builtOn.set(id, []); builtOn.get(id).push(unit.id); }
  const reach = id => { const seen = new Set(), queue = [id]; while (queue.length) for (const next of builtOn.get(queue.shift()) || []) if (!seen.has(next)) { seen.add(next); queue.push(next); } return seen; };
  for (const unit of curriculum.units) {
    const related = [...new Set([...(unit.prerequisites || []), ...(builtOn.get(unit.id) || [])])];
    add({id: `unit:${unit.id}`, kind: 'emne', set: unit.domainId, unitId: unit.id, title: unit.title, ...(QUIET.has(unit.id) ? {quiet: true} : {}), text: unit.summary, points: unit.keyPoints || [], sourceIds: unit.sourceIds,
      period: unit.years ? span(unit.years.from, unit.years.to) : 'Tidløst emne', year: unit.years?.from ?? null,
      related: related.map(id => `unit:${id}`), connections: new Set([...(unit.prerequisites || []), ...reach(unit.id)]).size, questions: unit.cardIds?.length || 0});
  }

  for (const entity of [...(pack?.entities || [])].sort((a, b) => a.id < b.id ? -1 : 1)) {
    if (entity.type === 'topic') continue;
    const own = links.get(entity.id) || [];
    const base = {id: entity.id, title: capital(entity.label), text: entity.summary, sourceIds: entity.sourceIds, year: null, period: '',
      related: [...new Set(own.filter(relation => !WEAK_LINKS.has(relation.type)).map(relation => relation.other))],
      connections: new Set(own.filter(relation => !WEAK_LINKS.has(relation.type)).map(relation => relation.other)).size, questions: questions.get(entity.id) || 0};
    const card = cardFor(entity, base);
    if (card && !DEPENDENT.test(card.text || '')) add(card);
  }

  function cardFor(entity, base) {
    const collections = entity.collectionIds || [];
    if (entity.type === 'person') return person(entity, base);
    if (entity.type === 'country' || entity.type === 'country-area') return country(entity, base);
    if (entity.type === 'literary-work') {
      const authors = [...linksOf(entity.id, 'author-of').map(r => r.from), ...linksOf(entity.id, 'written-by').map(r => r.to)].map(label);
      const form = linksOf(entity.id, 'work-type').map(r => label(r.to))[0];
      // The register phrases every work the same way; the card says who wrote it once and what it is about.
      const about = entity.summary.match(/Handlingen eller emnet omfatter (.+)$/)?.[1];
      return {...base, kind: 'verk', set: 'litteratur', period: list([...new Set(authors)]), text: about ? `${form ? `${form} av` : 'Skrevet av'} ${list([...new Set(authors)]) || 'ukjent'}. Handler om ${about}` : entity.summary};
    }
    if (entity.type === 'scholarly-work') {
      if (!entity.metadata?.norwegianTitle) return null;
      return {...base, kind: 'verk', set: 'historiesyn', title: entity.metadata.norwegianTitle, original: entity.label, year: entity.metadata.year ?? null, period: entity.metadata.year ? formatYear(entity.metadata.year) : ''};
    }
    if (entity.type === 'artwork') return {...base, kind: 'kunstverk', set: 'kunst-musikk', art: `/artworks/${entity.id}.jpg`, period: linksOf(entity.id, 'created-by').map(r => label(r.to))[0] || ''};
    if (entity.type === 'concept') {
      // The parts of one theory of history mean little on their own («Romanse», «Radikal»).
      if (entity.id.startsWith('concept-metahistory-')) return null;
      const nobel = NOBEL_COLLECTION.find(([id]) => collections.includes(id));
      const set = collections.includes('world-lenses') && !nobel ? 'historiesyn' : nobel ? nobel[1] : collections.includes('art') ? 'kunst-musikk' : 'litteratur';
      const award = linksOf(entity.id, 'recognized-contribution').map(r => entities.get(r.from)?.metadata?.awardYear).filter(Boolean)[0];
      return {...base, kind: 'begrep', set, year: award || null, period: award ? `${collections.includes('nobel-economics') ? 'Økonomipris' : 'Nobelpris'} ${award}` : ''};
    }
    if (entity.type === 'lens') return {...base, kind: 'blikk', set: 'historiesyn', period: 'Måte å se historien på', question: pack.perspectives?.lenses?.find(lens => lens.entityId === entity.id)?.question || ''};
    if (entity.type === 'threshold') {
      const order = entity.metadata?.order || 0;
      return {...base, kind: 'terskel', set: order <= 4 ? 'romfart' : order === 5 ? 'biologi' : 'verdenshistorie', order, period: entity.metadata?.approxYearsAgo ? `Omtrent ${ageLabel(entity.metadata.approxYearsAgo)}` : ''};
    }
    if (['event', 'document', 'military-operation', 'space-mission'].includes(entity.type)) {
      const year = lastYear(entity.summary);
      if (entity.id.startsWith('norwegian-county')) return null;
      return {...base, kind: 'hendelse', year, period: year ? String(year) : '', set: collections.includes('science') ? 'romfart' : year && year < 1900 ? 'verdenshistorie' : 'moderne-historie'};
    }
    return null;
  }

  function person(entity, base) {
    const meta = entity.metadata || {};
    if (meta.birthYear != null) return {...base, kind: 'person', set: 'historiesyn', year: meta.birthYear, period: span(meta.birthYear, meta.deathYear)};
    const parts = [];
    let set = '', period = '', year = null;
    const office = linksOf(entity.id, 'held-office').sort((a, b) => a.year - b.year);
    // Only prizes with a described contribution; a name and a year alone do not make a card.
    const recognised = linksOf(entity.id, 'recognized-for');
    const awards = (meta.awardStatus || []).filter(award => AWARDS[award.category] && award.status === 'received');
    const lived = office.length ? linksOf(entity.id, 'drafted').concat(linksOf(entity.id, 'commanded'), linksOf(entity.id, 'views-through')) : [];
    if (office.length) {
      if (!awards.length && !lived.length) return null;
      const first = office[0].year, end = office.at(-1).endYear;
      period = office.map(term => span(term.year, term.endYear ?? term.year)).join(' og '); year = first;
      set = (end || first) < 1900 ? 'verdenshistorie' : 'moderne-historie';
      parts.push(`USAs president ${period}`);
      for (const award of awards) parts.push(`Fikk ${AWARDS[award.category].name} i ${award.year}`);
      for (const relation of lived) parts.push(relation.context);
    } else if (recognised.length && awards.length) {
      set = AWARDS[awards[0].category].set; year = awards[0].year; period = `${awards[0].category === 'Economic Sciences' ? 'Økonomipris' : 'Nobelpris'} ${awards.map(award => award.year).join(' og ')}`;
      for (const award of awards) {
        const reason = recognised.find(relation => relation.year === award.year)?.context?.match(/ for: (.+)$/)?.[1];
        parts.push(reason ? `${AWARDS[award.category].name} ${award.year}: ${reason[0].toLowerCase()}${reason.slice(1)}` : `Fikk ${AWARDS[award.category].name} i ${award.year}`);
      }
      if (!parts.some(part => part.includes(': ')) && !DEPENDENT.test(entity.summary)) parts.push(entity.summary);
    } else {
      const works = [...new Set([...linksOf(entity.id, 'author-of'), ...linksOf(entity.id, 'written-by')].map(relation => label(relation.other)))];
      if (works.length) { set = 'litteratur'; parts.push(works.length > 1 ? `Forfatteren bak ${list(works)}` : `Forfatteren bak ${works[0]}`); }
      else if (entity.collectionIds.includes('art')) { set = 'kunst-musikk'; parts.push(entity.summary); }
      else if (linksOf(entity.id, 'crew-member').length) { set = 'romfart'; period = 'Apollo 11'; parts.push(entity.summary); }
      else return null;
    }
    return {...base, kind: 'person', set, period, year, text: parts.map(sentence).join(' ')};
  }

  function country(entity, base) {
    const capitals = linksOf(entity.id, 'capital-of').filter(relation => relation.to === entity.id).map(relation => label(relation.other)).filter((name, index, all) => all.indexOf(name) === index);
    // A capital and a region alone is a register line. A country gets a card when something ties it to the rest of Atlas.
    if (!capitals.length || !entity.iso3 || base.connections < 3) return null;
    const up = id => (links.get(id) || []).filter(relation => relation.from === id && ['located-in', 'in-region', 'part-of'].includes(relation.type) && entities.get(relation.to)?.type === 'region').map(relation => relation.to);
    const near = up(entity.id), seen = new Set(), queue = [...near];
    while (queue.length) { const id = queue.shift(); if (seen.has(id)) continue; seen.add(id); queue.push(...up(id)); }
    const continent = Object.keys(CONTINENT_SET).find(id => seen.has(id)) || (seen.has('northern-europe') || seen.has('western-europe') || seen.has('southern-europe') ? 'europe' : '');
    if (!continent) return null;
    const borders = [...new Set(linksOf(entity.id, 'borders').map(relation => label(relation.other)))].sort((a, b) => a.localeCompare(b, 'nb'));
    // The most specific region: the one that none of the others lies inside.
    const region = near.find(id => !near.some(other => other !== id && up(other).includes(id))) || near[0];
    const parts = [`Ligger i ${label(region)}`, capitals.length > 1 ? `Hovedsteder er ${list(capitals)}` : `Hovedstaden er ${capitals[0]}`,
      borders.length ? `Grenser til ${list(borders)}` : 'Har ingen registrerte landegrenser i Atlas'];
    return {...base, kind: 'land', set: CONTINENT_SET[continent], iso2: entity.iso2, iso3: entity.iso3.toLowerCase(), period: label(region), text: parts.map(sentence).join(' ')};
  }

  rank(cards);
  const byId = new Map(cards.map(card => [card.id, card]));
  for (const card of cards) card.related = card.related.filter(id => byId.has(id) && id !== card.id);
  const sets = [...[...curriculum.domains].sort((a, b) => a.order - b.order).map(domain => ({id: domain.id, title: domain.title, domains: [domain.id], group: 'fag'})), ...EXTRA_SETS.map(set => ({...set, group: set.id.startsWith('land-') ? 'land' : 'fag'}))]
    .map(set => ({...set, cards: cards.filter(card => card.set === set.id).sort(albumOrder)})).filter(set => set.cards.length);
  return {cards, byId, sets, setById: new Map(sets.map(set => [set.id, set]))};
}

const KIND_ORDER = Object.keys(KINDS);
const albumOrder = (a, b) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind) || (a.kind === 'land' ? 0 : (a.year ?? 9999) - (b.year ?? 9999)) || a.title.localeCompare(b.title, 'nb') || a.id.localeCompare(b.id);

/**
 * Rarity follows from how connected a card is, compared with cards of the same kind: a country has far more
 * links than a concept, so they are never measured against each other. Ties go to the card with more questions
 * and sources. The five paintings Atlas can show are never below Epos.
 */
function rank(cards) {
  const groups = new Map();
  for (const card of cards) { const group = KINDS[card.kind].group; if (!groups.has(group)) groups.set(group, []); groups.get(group).push(card); }
  for (const group of groups.values()) {
    const ordered = [...group].sort((a, b) => b.connections - a.connections || b.questions - a.questions || b.sourceIds.length - a.sourceIds.length || a.id.localeCompare(b.id));
    const cut = [0.04, 0.15, 0.40].map(share => Math.max(1, Math.round(group.length * share)));
    ordered.forEach((card, index) => { card.rarity = index < cut[0] ? 'legende' : index < cut[1] ? 'epos' : index < cut[2] ? 'sjelden' : 'vanlig'; });
  }
  for (const card of cards) if (card.art && RARITY_RANK[card.rarity] < RARITY_RANK.epos) card.rarity = 'epos';
}

/** What the album says about a card the learner has not found: enough to look for it, never its name. */
export function cardHint(card, catalogue) {
  const set = catalogue.setById.get(card.set);
  const century = card.year == null || card.kind === 'land' ? '' : card.year < 0 ? ' fra tiden før vår tidsregning' : card.year < 1000 ? ` fra de første tusen årene etter Kristus` : ` fra ${Math.floor(card.year / 100)}00-tallet`;
  const what = `${capital(KINDS[card.kind].one)}${century}`;
  if (card.kind === 'land') return `${what} i ${card.period.includes(card.title) ? set.title.replace('Land i ', '') : card.period}. Øv på Geografi, så dukker kortet lettere opp i kistene.`;
  if (set?.id === 'historiesyn') return `${what} blant historiesynene. Øv på Filosofi og idéhistorie, så dukker kortet lettere opp i kistene.`;
  return `${what} i ${set?.title || 'Atlas'}. Øv på faget, så dukker kortet lettere opp i kistene.`;
}
