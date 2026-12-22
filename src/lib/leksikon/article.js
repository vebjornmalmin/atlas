// An article is put together from what the package already says. No sentence is written here except short labels
// («Født», «Hovedstad i»); everything else is quoted from the topics, the questions and the registers, with their sources.
import {STEP_LABELS, formatYear} from '../core-curriculum.js';
import {buildNames, fileNames, linkText, namesIn} from './mentions.js';
import {groupOf} from './documents.js';

const TYPE_LABELS = {topic: 'Emne', domain: 'Fag', person: 'Person', country: 'Land', 'country-area': 'Land eller område', city: 'By', region: 'Region', county: 'Fylke', 'former-county': 'Tidligere fylke', municipality: 'Kommune', place: 'Sted',
  'literary-work': 'Litterært verk', 'scholarly-work': 'Faglig verk', artwork: 'Kunstverk', document: 'Dokument', concept: 'Begrep', lens: 'Historiesyn', threshold: 'Terskel i Big History', event: 'Hendelse', 'military-operation': 'Militær operasjon', 'space-mission': 'Romoppdrag',
  'news-event': 'Nyhet', 'award-event': 'Pristildeling', award: 'Pris', organization: 'Organisasjon', 'political-office': 'Politisk embete', 'fictional-character': 'Litterær figur'};
export const typeLabel = type => TYPE_LABELS[type] || 'Oppslag';
const MONTHS = ['januar', 'februar', 'mars', 'april', 'mai', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'desember'];
export const monthName = month => MONTHS[month - 1] || '';
const PLACE_TYPES = ['country', 'country-area'];
const UPPER = ['located-in', 'in-region', 'part-of', 'located-in-country'];

// What a relation is called on the page it leads out from and on the page it leads to. `fact` stands among the short facts at
// the top, `list` is a group of links further down, and `text` shows the sentence the source supports. Relations that are
// not here are shown with their sentence, so a new kind is never lost.
const RELATIONS = {
  'held-office': {out: ['fact', 'Embete'], in: ['list', 'I embetet']},
  succeeded: {out: ['fact', 'Etterfulgte'], in: ['fact', 'Etterfulgt av']},
  'capital-of': {out: ['fact', 'Hovedstad i'], in: ['fact', 'Hovedstad']},
  'located-in': {out: ['fact', 'Ligger i'], in: ['list', 'Her ligger']}, 'in-region': {out: ['fact', 'Ligger i'], in: ['list', 'Her ligger']},
  'part-of': {out: ['fact', 'Del av'], in: ['list', 'Består av']}, 'located-in-country': {out: ['fact', 'Ligger i'], in: ['list', 'Institusjoner i Nobelprisregisteret']},
  'formerly-part-of': {out: ['fact', 'Tidligere del av'], in: ['list', 'Ble delt i']},
  'birthplace-in-current-country': {out: ['fact', 'Født i dagens'], in: ['list', 'Født her']},
  'born-in': {out: ['fact', 'Fødested'], in: ['list', 'Født her']}, 'died-in': {out: ['fact', 'Døde i'], in: ['list', 'Døde her']},
  received: {out: null, in: null}, 'awarded-prize': {out: ['list', 'Priser'], in: ['list', 'Tildelt']},
  'award-category': {out: ['fact', 'Pris'], in: ['list', 'Tildelinger']}, awarded: {out: ['list', 'Tildelte'], in: ['list', 'Tildelt av']},
  'recognized-for': {out: ['list', 'Anerkjent for'], in: ['list', 'Anerkjent for dette']}, 'recognized-contribution': {out: ['list', 'Anerkjent bidrag'], in: ['list', 'Nobelpriser for dette']},
  'award-time-affiliation': {out: ['fact', 'Knyttet til da prisen ble gitt'], in: ['list', 'Prisvinnere knyttet hit']},
  'written-by': {out: ['fact', 'Forfatter'], in: ['list', 'Verk']}, 'author-of': {out: ['list', 'Verk'], in: ['fact', 'Forfatter']}, 'created-by': {out: ['fact', 'Kunstner'], in: ['list', 'Verk']},
  'work-type': {out: ['fact', 'Form'], in: ['list', 'Verk i denne formen']}, 'features-character': {out: ['text', 'Figurer'], in: ['text', 'I verket']},
  borders: {out: ['list', 'Grenser til'], in: ['list', 'Grenser til']},
  proposed: {out: ['list', 'Begreper'], in: ['list', 'Knyttet til begrepet']}, 'shaped-lens': {out: ['list', 'Historiesyn'], in: ['list', 'Sentrale stemmer']},
  'key-work-for': {out: ['list', 'Nøkkelverk for'], in: ['list', 'Nøkkelverk']}, 'uses-concept': {out: ['list', 'Begreper'], in: ['list', 'Brukes i historiesynet']},
  'views-through': {out: ['text', 'Sett gjennom dette historiesynet'], in: ['text', 'Sett gjennom historiesynene']}, 'emplotted-as': {out: ['text', 'Lest som fortelling'], in: ['text', 'Lest slik']},
  influenced: {out: ['text', 'Påvirkning'], in: ['text', 'Påvirkning']}, precedes: {out: ['text', 'Før og etter'], in: ['text', 'Før og etter']},
  'knowledge-flow': {out: ['text', 'Nobelprisvinnere på tvers av land'], in: ['text', 'Nobelprisvinnere på tvers av land']},
  mentions: {out: ['list', 'Saken nevner'], in: ['list', 'I nyhetene']}
};
const LIST_ORDER = ['Verk', 'Figurer', 'I verket', 'Tildelt', 'Priser', 'Anerkjent for', 'Anerkjent bidrag', 'Nobelpriser for dette', 'Anerkjent for dette', 'Tildelinger', 'Sentrale stemmer', 'Nøkkelverk', 'Begreper', 'Knyttet til begrepet', 'Historiesyn', 'Nøkkelverk for', 'Brukes i historiesynet',
  'Påvirkning', 'Sett gjennom dette historiesynet', 'Sett gjennom historiesynene', 'Lest som fortelling', 'Lest slik', 'Før og etter', 'Henger sammen med', 'Grenser til', 'Består av', 'Her ligger', 'I embetet', 'Født her', 'Døde her', 'Saken nevner', 'I nyhetene', 'Prisvinnere knyttet hit', 'Institusjoner i Nobelprisregisteret', 'Nobelprisvinnere på tvers av land'];
const FACT_ORDER = ['Født', 'Fødested', 'Født i dagens', 'Døde i', 'Levde', 'Stiftet', 'Embete', 'Etterfulgte', 'Etterfulgt av', 'Forfatter', 'Kunstner', 'År', 'Originaltittel', 'Form', 'Pris', 'Utdelt', 'Dato', 'Hovedstad', 'Hovedstad i', 'Ligger i', 'Del av', 'Tidligere del av', 'Knyttet til da prisen ble gitt', 'Omtrent'];
const place = (order, title) => { const at = order.indexOf(title); return at < 0 ? order.length : at; };
// Register sentences that only make sense beside the prize they were written for.
const DEPENDENT = /^(Prisen |Kjemiprisen |Fysikkprisen |Den første fysikkprisen |Anerkjent for |Delt med )/;

const list = names => names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} og ${names.at(-1)}`;
const capital = text => /^\p{Ll}(?!\p{Lu})/u.test(text) ? text[0].toUpperCase() + text.slice(1) : text;
const sentence = text => { const value = String(text || '').trim(); return !value || /[.!?…»]$/.test(value) ? value : `${value}.`; };
const sentences = text => String(text || '').split(/(?<=[.?!])\s+(?=[\p{Lu}«\d])/u);
const wordCount = text => String(text || '').split(/\s+/).filter(Boolean).length;
export const spanLabel = years => years ? years.from === years.to || years.to == null ? formatYear(years.from) : `${formatYear(years.from)}–${formatYear(years.to)}` : '';

/** «4. august 1859» or «1859» when the register only has the year. */
export function dateLabel(date) {
  const [, year, month, day] = String(date || '').match(/^(\d{4})(?:-(\d\d)-(\d\d))?/) || [];
  if (!year) return '';
  return Number(month) && Number(day) ? `${Number(day)}. ${monthName(Number(month))} ${year}` : year;
}
const ageLabel = years => years >= 1e9 ? `${String(Math.round(years / 1e8) / 10).replace('.', ',')} milliarder år siden` : years >= 1e6 ? `${Math.round(years / 1e6)} millioner år siden` : `${years >= 10000 ? `${Math.round(years / 1000)} 000` : years} år siden`;

/** Everything the articles need, worked out once per package. */
export function createLibrary(data, {media = [], describe = () => null} = {}) {
  const byId = new Map((data?.entities || []).map(entity => [entity.id, entity]));
  const units = new Map((data?.curriculum?.units || []).map(unit => [unit.id, unit]));
  const domains = new Map((data?.curriculum?.domains || []).map(domain => [domain.id, domain]));
  const sources = new Map((data?.sources || []).map(source => [source.id, source]));
  const targets = new Map((data?.targets || []).map(target => [target.id, target]));
  const links = new Map(), questions = new Map();
  const add = (map, key, value) => { const known = map.get(key); if (known) known.push(value); else map.set(key, [value]); };
  for (const relation of data?.relationships || []) {
    if (!byId.has(relation.from) || !byId.has(relation.to)) continue;
    add(links, relation.from, {...relation, other: relation.to, way: 'out'}); add(links, relation.to, {...relation, other: relation.from, way: 'in'});
  }
  for (const target of data?.targets || []) if (!target.unitId && target.entityId) add(questions, target.entityId, target);
  const names = buildNames(data), pictures = new Map(media.map(item => [item.entityId, item]));

  // Which topics write about which pages, and where. Surnames count in a topic that has given the whole name.
  const writtenAbout = new Map(), pagesIn = new Map();
  const askedNames = fileNames([...new Set((data?.targets || []).filter(target => target.unitId && target.cardType === 'text' && /^\p{Lu}/u.test(target.answer) && target.answer.length >= 5).map(target => target.answer))].map(name => ({id: name, type: 'name', name, key: name.toLowerCase(), loose: false})));
  for (const unit of units.values()) {
    const seen = new Set(), own = `unit:${unit.id}`, lines = [...unit.lesson, unit.summary].flatMap(sentences);
    const people = [];
    for (const line of lines) for (const mention of namesIn(names, line)) if (mention.type === 'person') people.push(mention.id);
    const surnames = fileNames([...new Set(people)].map(id => { const name = byId.get(id).label.split(' ').at(-1); return {id, type: 'person', name, key: name.toLowerCase(), loose: false}; }).filter(item => item.name.length > 3));
    for (const line of lines) for (const mention of [...namesIn(names, line), ...namesIn(surnames, line)]) {
      if (mention.id === own) continue;
      seen.add(mention.id);
      const rows = writtenAbout.get(mention.id) || writtenAbout.set(mention.id, new Map()).get(mention.id);
      if (!rows.has(unit.id)) rows.set(unit.id, []);
      if (!rows.get(unit.id).includes(line)) rows.get(unit.id).push(line);
    }
    for (const point of unit.keyPoints || []) for (const mention of namesIn(names, point)) if (mention.id !== own) seen.add(mention.id);
    pagesIn.set(unit.id, {pages: seen, asked: new Set(namesIn(askedNames, [...unit.lesson, ...unit.keyPoints].join('\n')).map(mention => mention.id))});
  }
  const builtOn = new Map();
  for (const unit of units.values()) for (const id of unit.prerequisites || []) add(builtOn, id, unit.id);
  const placeNames = new Set([...byId.values()].filter(entity => groupOf(entity.type) === 'sted').map(entity => entity.label));
  return {data, placeNames, byId, units, domains, sources, targets, links, questions, names, pictures, writtenAbout, pagesIn, builtOn, describe};
}

export const hasPage = (library, id) => String(id).startsWith('fag:') ? library.domains.has(id.slice(4)) : library.byId.has(id) && (library.byId.get(id).type !== 'topic' || library.units.has(id.replace(/^unit:/, '')));
export function pageTitle(library, id) {
  if (String(id).startsWith('fag:')) return library.domains.get(id.slice(4))?.title || '';
  const entity = library.byId.get(id);
  return entity ? capital(entity.metadata?.norwegianTitle || entity.label) : '';
}
export const pageKind = (library, id) => String(id).startsWith('fag:') ? 'Fag' : typeLabel(library.byId.get(id)?.type);
/** One line about a page, for lists. */
export function pageLine(library, id) {
  if (String(id).startsWith('fag:')) return library.domains.get(id.slice(4))?.description || '';
  const entity = library.byId.get(id);
  return entity ? leadOf(library, entity) : '';
}
const sourceList = (library, ids) => [...new Set(ids || [])].map(id => library.sources.get(id)).filter(source => source?.url);

/** A question with its answer as reading text. `parts` are the pieces with links. */
function cardOf(library, target, seen) {
  const pairs = target.pairs?.length ? target.pairs.map(pair => ({label: pair.label, answer: pair.answer})) : null;
  const unit = target.numberUnit && !String(target.answer).includes(target.numberUnit) ? ` ${target.numberUnit}` : '';
  return {id: target.id, prompt: target.prompt, pairs, long: target.answerFormat === 'explanation', answer: pairs || target.timeline ? '' : target.answerFormat === 'explanation' ? linkText(library.names, target.answer, seen) : sentence(`${capital(String(target.answer))}${unit}`),
    timeline: target.timeline ? timelineItems([target]) : null, explanation: linkText(library.names, target.explanation || '', seen)};
}
function timelineItems(cards) {
  const items = new Map();
  for (const card of cards) for (const item of card.timeline?.items || []) if (Number.isFinite(item.year)) items.set(`${item.year}:${item.label}`, {year: item.year, when: item.display ?? `${item.approx ? 'ca. ' : ''}${formatYear(item.year)}`, label: item.label});
  return [...items.values()].sort((a, b) => a.year - b.year);
}

function countriesOf(library, id) {
  const entity = library.byId.get(id);
  if (!entity) return [];
  if (PLACE_TYPES.includes(entity.type)) return entity.geo?.mapRegionId || entity.mapRegionId ? [id] : [];
  if (entity.type === 'city') return (library.links.get(id) || []).filter(link => link.way === 'out' && link.type === 'capital-of').map(link => link.other).filter(other => countriesOf(library, other).length).slice(0, 1);
  return [];
}
const regionOf = (library, id) => { const entity = library.byId.get(id); return entity.geo?.mapRegionId || entity.mapRegionId; };

/** The article about a topic. `open(cardId)` is the caller's: whether an answer may stand open. */
export function topicArticle(library, unitId) {
  const unit = library.units.get(unitId);
  if (!unit) return null;
  const id = `unit:${unitId}`, domain = library.domains.get(unit.domainId), seen = new Set([id]), sections = [];
  const cards = (unit.cardIds || []).map(card => library.targets.get(card)).filter(Boolean);
  const lead = linkText(library.names, unit.summary, new Set([id, ...library.byId.keys()]));
  sections.push({id: 'innforing', type: 'text', title: 'Kort fortalt', paragraphs: unit.lesson.map(text => linkText(library.names, text, seen))});
  const pictures = [...new Set(cards.map(card => card.media).filter(Boolean))].map(media => library.pictures.get(media)).filter(Boolean);
  if (unit.keyPoints?.length) sections.push({id: 'hovedpunkter', type: 'points', title: 'Hovedpunkter', points: unit.keyPoints.map(text => linkText(library.names, text, seen))});
  const ordered = cards.filter(card => card.timeline), items = timelineItems(ordered);
  if (items.length) sections.push({id: 'tidslinje', type: 'timeline', title: 'Tidslinje', items, cards: ordered.map(card => card.id)});
  if (pictures.length) sections.push({id: 'bilder', type: 'pictures', title: pictures.length > 1 ? 'Bilder' : 'Bilde', pictures: pictures.map(picture => ({...picture, card: cards.find(card => card.media === picture.entityId)?.id}))});
  const steps = [1, 2, 3, 4].map(step => ({step, title: STEP_LABELS[step], cards: cards.filter(card => card.step === step && !card.timeline).map(card => cardOf(library, card, seen))})).filter(group => group.cards.length);
  if (steps.length) sections.push({id: 'fordypning', type: 'cards', title: 'Fordypning', groups: steps});
  const pages = library.pagesIn.get(unitId)?.pages || new Set();
  const countries = [...new Set([...pages].flatMap(page => countriesOf(library, page)))].sort((a, b) => pageTitle(library, a).localeCompare(pageTitle(library, b), 'nb'));
  if (countries.length) sections.push({id: 'kart', type: 'map', title: 'På kartet', map: 'world', regions: countries.map(page => regionOf(library, page)), places: countries});
  const groups = [['person', 'Personer'], ['verk', 'Verk'], ['begrep', 'Begreper'], ['sted', 'Steder'], ['annet', 'Annet']].map(([group, title]) => ({title, pages: [...pages].filter(page => { const own = groupOf(library.byId.get(page).type); return own !== 'emne' && !(group === 'sted' && countries.includes(page)) && (own === group || group === 'annet' && !['person', 'verk', 'begrep', 'sted'].includes(own)); })
    .sort((a, b) => pageTitle(library, a).localeCompare(pageTitle(library, b), 'nb'))})).filter(group => group.pages.length);
  if (groups.length) sections.push({id: 'oppslag', type: 'pages', title: groups.length > 1 ? capital(list(groups.map(group => group.title.toLowerCase()))) : groups[0].title, groups});
  const related = relatedTopics(library, unit, pages);
  if (related.length) sections.push({id: 'sammenhenger', type: 'topics', title: 'Sammenhenger', groups: related});
  const used = [...(unit.sourceIds || []), ...cards.flatMap(card => card.sourceIds || [])];
  sections.push({id: 'kilder', type: 'sources', title: 'Kilder', sources: sourceList(library, used)});
  const words = wordCount([unit.summary, ...unit.lesson, ...unit.keyPoints].join(' '));
  return {id, kind: 'topic', unitId, title: unit.title, eyebrow: domain?.title || 'Emne', domainId: unit.domainId, years: spanLabel(unit.years), lead, minutes: Math.max(1, Math.round(words / 190)), sections, questionIds: cards.map(card => card.id)};
}

function relatedTopics(library, unit, pages) {
  const taken = new Set([unit.id]), groups = [];
  const rows = (ids, note = () => '') => ids.filter(id => library.units.has(id) && !taken.has(id)).map(id => { taken.add(id); return {id: `unit:${id}`, note: note(id)}; });
  const group = (title, found) => { if (found.length) groups.push({title, rows: found}); };
  const subject = id => library.domains.get(library.units.get(id).domainId)?.title || '';
  group('Bygger på', rows(unit.prerequisites || [], subject));
  group('Fører videre til', rows(library.builtOn.get(unit.id) || [], subject));
  // Topics that write about the same people, works and names. A name nearly every topic uses says nothing.
  const own = library.pagesIn.get(unit.id), shared = [];
  const common = new Map();
  for (const other of library.pagesIn.values()) for (const name of [...other.asked, ...other.pages]) common.set(name, (common.get(name) || 0) + 1);
  for (const [id, other] of library.pagesIn) {
    if (taken.has(id)) continue;
    const both = new Map();
    // Two topics that name the same town or country have little to do with each other.
    const isPlace = page => groupOf(library.byId.get(page).type) === 'sted';
    for (const name of own.asked) if (other.asked.has(name) && common.get(name) <= 6 && !library.placeNames.has(name)) both.set(name, 1 / common.get(name));
    for (const page of pages) if (other.pages.has(page) && common.get(page) <= 6 && !isPlace(page)) { const title = pageTitle(library, page); both.set(library.byId.get(page).type === 'topic' && !/^Romer|.\p{Lu}/u.test(title) ? title.toLowerCase() : title, 1 / common.get(page)); }
    if (both.size) shared.push({id, names: [...both.keys()], weight: [...both.values()].reduce((sum, value) => sum + value, 0)});
  }
  shared.sort((a, b) => b.weight - a.weight || (a.id < b.id ? -1 : 1));
  const reason = new Map(shared.map(row => [row.id, `Begge omtaler ${list(row.names.slice(0, 3))}`]));
  group('Omtaler det samme', rows(shared.slice(0, 5).map(row => row.id), id => reason.get(id)));
  if (unit.years) {
    const {from, to} = unit.years, length = Math.max(20, to - from);
    const near = [...library.units.values()].filter(other => other.years && other.domainId !== unit.domainId && !taken.has(other.id)).map(other => {
      const overlap = Math.min(to, other.years.to) - Math.max(from, other.years.from), span = Math.max(20, other.years.to - other.years.from);
      return {id: other.id, share: overlap > 0 ? overlap / Math.max(length, span) : 0};
    }).filter(row => row.share >= .4).sort((a, b) => b.share - a.share || (a.id < b.id ? -1 : 1)).slice(0, 4);
    group('Samtidig i andre fag', rows(near.map(row => row.id), id => `${spanLabel(library.units.get(id).years)} · ${subject(id)}`));
  }
  return groups;
}

function leadOf(library, entity) {
  const own = library.links.get(entity.id) || [];
  if (PLACE_TYPES.includes(entity.type)) {
    const regions = [...new Set(own.filter(link => link.way === 'out' && ['located-in', 'in-region'].includes(link.type)).map(link => link.other))];
    const nearest = regions.find(id => !regions.some(other => other !== id && (library.links.get(other) || []).some(link => link.way === 'out' && UPPER.includes(link.type) && link.other === id))) || regions[0];
    const capitals = [...new Set(own.filter(link => link.type === 'capital-of' && link.way === 'in').map(link => pageTitle(library, link.other)))];
    const parts = [nearest && `Ligger i ${pageTitle(library, nearest)}`, capitals.length && (capitals.length > 1 ? `Hovedsteder er ${list(capitals)}` : `Hovedstaden er ${capitals[0]}`)].filter(Boolean).map(sentence);
    if (parts.length) return parts.join(' ');
  }
  if (entity.type === 'person') { const text = library.describe(entity.id); if (text) return text; }
  if (DEPENDENT.test(entity.summary)) {
    const context = own.filter(link => ['recognized-for', 'recognized-contribution'].includes(link.type) && link.context && !DEPENDENT.test(link.context)).map(link => link.context).find(text => / ble anerkjent /.test(text));
    if (context) return sentence(context);
  }
  return entity.summary || '';
}

/** The region and the capitals in a country's first lines, as links. */
function linkPlaces(library, text, own) {
  const near = own.filter(link => ['located-in', 'in-region', 'capital-of'].includes(link.type)).map(link => ({id: link.other, type: 'sted', name: pageTitle(library, link.other)}));
  const names = [...new Map(near.map(item => [item.name, item])).values()].map(item => ({...item, key: item.name.toLowerCase(), loose: false}));
  return linkText(fileNames(names), text);
}

/** The page about anything that is not a topic. */
export function entityArticle(library, id) {
  const entity = library.byId.get(id);
  if (!entity) return null;
  const meta = entity.metadata || {}, own = library.links.get(id) || [], seen = new Set([id]), sections = [];
  const title = pageTitle(library, id), facts = new Map(), lists = new Map();
  const fact = (label, value) => { if (!value) return; const rows = facts.get(label) || facts.set(label, []).get(label); if (!rows.some(row => row.page ? row.page === value.page && row.text === value.text : row.text === value.text)) rows.push(value); };
  if (meta.birthDate) fact('Født', {text: [dateLabel(meta.birthDate), meta.birthPlaceHistorical].filter(Boolean).join(' i ')});
  if (meta.birthYear != null) fact('Levde', {text: meta.deathYear == null ? `født ${formatYear(meta.birthYear)}` : `${formatYear(meta.birthYear)}–${formatYear(meta.deathYear)}`});
  if (meta.foundedDate) fact('Stiftet', {text: dateLabel(meta.foundedDate)});
  if (Number.isFinite(meta.year)) fact('År', {text: formatYear(meta.year)});
  if (meta.norwegianTitle && meta.norwegianTitle !== entity.label) fact('Originaltittel', {text: entity.label});
  if (meta.awardDate) fact('Utdelt', {text: dateLabel(meta.awardDate)});
  if (meta.date && entity.type === 'news-event') fact('Dato', {text: `${dateLabel(meta.date)}, ${meta.publisher}`});
  if (meta.approxYearsAgo) fact('Omtrent', {text: ageLabel(meta.approxYearsAgo)});
  // «Ligger i» names the nearest place; what that place lies in stands on its own page.
  const above = new Set(own.filter(link => link.way === 'out' && UPPER.includes(link.type)).map(link => link.other));
  for (const upper of [...above]) for (const link of library.links.get(upper) || []) if (link.way === 'out' && UPPER.includes(link.type) && link.other !== upper && above.size > 1 && above.has(link.other)) above.delete(link.other);
  const capitals = new Set(own.filter(link => link.type === 'capital-of').map(link => link.other));
  const reasons = new Map(own.filter(link => link.type === 'recognized-for' && link.way === 'out' && / for: /.test(link.context)).map(link => [link.year, link.context.split(' for: ')[1]]));
  for (const link of own) {
    const rule = RELATIONS[link.type] ? RELATIONS[link.type][link.way] : ['text', 'Henger sammen med'];
    if (!rule) continue;
    const [form, label] = rule;
    if (form === 'fact') {
      if (UPPER.includes(link.type) && (!above.has(link.other) || capitals.has(link.other))) continue;
      if (link.type === 'birthplace-in-current-country' && meta.birthPlaceHistorical?.endsWith(pageTitle(library, link.other)) && !facts.has('Født i dagens')) { facts.get('Født')[0] = {...facts.get('Født')[0], page: link.other}; continue; }
      const years = link.type === 'held-office' ? ` ${spanLabel({from: link.year, to: link.endYear ?? link.year})}` : link.type === 'award-time-affiliation' && link.year ? ` (${link.year})` : '';
      fact(label, {text: `${pageTitle(library, link.other)}${years}`, page: link.other});
      continue;
    }
    if (link.way === 'in' && UPPER.includes(link.type) && capitals.has(link.other)) continue;
    const rows = lists.get(label) || lists.set(label, new Map()).get(label);
    const uncertain = link.evidenceStatus && link.evidenceStatus !== 'documented' ? (link.evidenceStatus === 'disputed' ? 'Omstridt' : 'Usikkert') : '';
    let note = '';
    if (label === 'Priser' && reasons.has(link.year)) note = reasons.get(link.year);
    else if (label === 'I embetet') note = spanLabel({from: link.year, to: link.endYear ?? link.year});
    else if (label === 'I nyhetene') note = dateLabel(library.byId.get(link.other)?.metadata?.date);
    else if (['Tildelinger', 'Tildelt'].includes(label)) note = library.byId.get(link.other)?.summary?.replace(/^Prisvinner: .*$/, '') || '';
    else if (label === 'Verk' && library.byId.get(link.other)?.metadata?.year) note = formatYear(library.byId.get(link.other).metadata.year);
    else if (link.year && ['Prisvinnere knyttet hit', 'Anerkjent for dette', 'Anerkjent for', 'Nobelpriser for dette'].includes(label)) note = String(link.year);
    const known = rows.get(link.other);
    if (!known) rows.set(link.other, {id: link.other, year: link.year ?? null, note, uncertain, text: form === 'text' ? sentence(link.context) : ''});
    else if (note && form === 'list' && !known.note.includes(note)) known.note = [known.note, note].filter(Boolean).join(', ');
    else if (form === 'text' && !known.text.includes(link.context)) known.text = `${known.text} ${sentence(link.context)}`;
  }
  const lens = (library.data.perspectives?.lenses || []).find(item => item.entityId === id);
  const picture = library.pictures.get(id);
  if (picture) sections.push({id: 'bilde', type: 'pictures', title: 'Bilde', pictures: [picture]});
  if (lens) sections.push({id: 'synet', type: 'lens', title: 'Hva det spør om', question: lens.question, critique: lens.critique, blindspot: lens.blindspot});
  const written = [...(library.writtenAbout.get(id) || [])].map(([unitId, lines]) => ({unitId, id: `unit:${unitId}`, lines: lines.slice(0, 3).map(line => linkText(library.names, line, seen))}));
  if (written.length) sections.push({id: 'i-emnene', type: 'written', title: 'I emnene', topics: written});
  const ordered = [...lists].sort((a, b) => place(LIST_ORDER, a[0]) - place(LIST_ORDER, b[0]));
  const groups = ordered.map(([label, rows]) => ({title: label, text: [...rows.values()].some(row => row.text), rows: [...rows.values()].sort((a, b) => label === 'Tildelinger' ? b.year - a.year : ['I embetet', 'Priser', 'Verk'].includes(label) ? (a.year ?? 9999) - (b.year ?? 9999) : 0 || pageTitle(library, a.id).localeCompare(pageTitle(library, b.id), 'nb'))}));
  if (groups.length) sections.push({id: 'sammenhenger', type: 'relations', title: 'Sammenhenger', groups});
  const map = entityMap(library, entity);
  if (map) sections.push({id: 'kart', type: 'map', title: 'På kartet', ...map});
  const asked = library.questions.get(id) || [];
  if (asked.length) sections.push({id: 'sporsmal', type: 'cards', title: 'Spørsmål', groups: [{step: 0, title: '', cards: [...asked].sort((a, b) => a.difficulty - b.difficulty || (a.id < b.id ? -1 : 1)).slice(0, 12).map(target => cardOf(library, target, seen))}]});
  if (meta.url) sections.push({id: 'saken', type: 'sources', title: 'Les saken', sources: [{id: 'news', title: meta.publisher || meta.url, url: meta.url}]});
  sections.push({id: 'kilder', type: 'sources', title: 'Kilder', sources: sourceList(library, entity.sourceIds)});
  return {id, kind: 'entity', type: entity.type, title, eyebrow: typeLabel(entity.type), iso2: entity.iso2 && PLACE_TYPES.includes(entity.type) ? entity.iso2 : '', lead: PLACE_TYPES.includes(entity.type) ? linkPlaces(library, leadOf(library, entity), own) : [{text: capital(leadOf(library, entity))}],
    // The first lines of a country already say, with links, where it lies and what its capital is.
    facts: [...facts].filter(([label]) => !PLACE_TYPES.includes(entity.type) || !['Hovedstad', 'Ligger i'].includes(label)).sort((a, b) => place(FACT_ORDER, a[0]) - place(FACT_ORDER, b[0])).map(([label, values]) => ({label, values})), sections, questionIds: asked.map(target => target.id), collectionIds: entity.collectionIds || []};
}

function entityMap(library, entity) {
  const norwegian = id => { const found = library.byId.get(id); return found?.type === 'county' ? found.label : null; };
  if (entity.type === 'county') return {map: 'norway', labels: [entity.label], places: []};
  if (entity.type === 'municipality') { const county = (library.links.get(entity.id) || []).filter(link => link.way === 'out' && link.type === 'part-of').map(link => norwegian(link.other)).find(Boolean); return county ? {map: 'norway', labels: [county], places: [], note: `Kommunen ligger i ${county}.`} : null; }
  let countries = countriesOf(library, entity.id);
  if (!countries.length && entity.type === 'person') countries = (library.links.get(entity.id) || []).filter(link => link.type === 'birthplace-in-current-country' && link.way === 'out').map(link => link.other).filter(id => countriesOf(library, id).length);
  if (!countries.length) return null;
  return {map: 'world', regions: countries.map(id => regionOf(library, id)), places: countries[0] === entity.id ? [] : countries, note: entity.type === 'person' ? `Fødestedet ligger i dagens ${pageTitle(library, countries[0])}.` : ''};
}

/** The page about a subject: what it is, and its topics in order. */
export function subjectArticle(library, domainId) {
  const domain = library.domains.get(domainId);
  if (!domain) return null;
  return {id: `fag:${domainId}`, kind: 'subject', domainId, title: domain.title, eyebrow: 'Fag', lead: [{text: domain.description}], unitIds: domain.unitIds.filter(id => library.units.has(id)), sections: []};
}

export function articleFor(library, id) {
  if (!hasPage(library, id)) return null;
  if (id.startsWith('fag:')) return subjectArticle(library, id.slice(4));
  return library.byId.get(id).type === 'topic' ? topicArticle(library, id.replace(/^unit:/, '')) : entityArticle(library, id);
}

/** Every page an article links to, for checking that no link is broken. */
export function linksOf(article) {
  const found = [], pieces = parts => { if (Array.isArray(parts)) for (const part of parts) if (part.page) found.push(part.page); };
  pieces(article.lead);
  for (const {values} of article.facts || []) pieces(values);
  for (const section of article.sections) {
    for (const parts of [...(section.paragraphs || []), ...(section.points || [])]) pieces(parts);
    found.push(...(section.places || []));
    for (const topic of section.topics || []) { found.push(topic.id); topic.lines.forEach(pieces); }
    for (const group of section.groups || []) { found.push(...(group.pages || []), ...(group.rows || []).map(row => row.id)); for (const card of group.cards || []) { pieces(card.answer); pieces(card.explanation); } }
  }
  found.push(...(article.unitIds || []).map(id => `unit:${id}`));
  return found;
}
