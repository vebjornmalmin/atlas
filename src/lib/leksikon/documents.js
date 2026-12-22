// What can be found: every topic, person, place, work, concept, event, perspective and question in the installed
// package as one list of small documents. The search index is built from it, and only from it.
import {ALIASES} from './aliases.js';

/** The groups results are shown in, in the order they come when they are equally good. */
export const GROUPS = {
  fag: {title: 'Fag', one: 'fag'},   emne: {title: 'Emner', one: 'emne'}, person: {title: 'Personer', one: 'person'}, sted: {title: 'Steder', one: 'sted'}, verk: {title: 'Verk', one: 'verk'},
  begrep: {title: 'Begreper', one: 'begrep'}, hendelse: {title: 'Hendelser', one: 'hendelse'}, historiesyn: {title: 'Historiesyn', one: 'historiesyn'},
  institusjon: {title: 'Priser og institusjoner', one: 'pris eller institusjon'}, sporsmal: {title: 'Spørsmål', one: 'spørsmål'}, kort: {title: 'Samlekort', one: 'samlekort'}
};
const GROUP_OF = {
  topic: 'emne', person: 'person', 'fictional-character': 'person',
  country: 'sted', 'country-area': 'sted', city: 'sted', region: 'sted', county: 'sted', 'former-county': 'sted', municipality: 'sted', place: 'sted',
  'literary-work': 'verk', 'scholarly-work': 'verk', artwork: 'verk', document: 'verk',
  concept: 'begrep', lens: 'historiesyn', threshold: 'hendelse', event: 'hendelse', 'military-operation': 'hendelse', 'space-mission': 'hendelse', 'news-event': 'hendelse', 'award-event': 'hendelse',
  award: 'institusjon', organization: 'institusjon', 'political-office': 'institusjon'
};
/** A kind of page this version does not know is still found, among the concepts. */
export const groupOf = type => GROUP_OF[type] || 'begrep';
// When two pages match equally well, the one more people mean comes first.
const PRIOR = {topic: 12, country: 9, 'country-area': 8, person: 6, 'literary-work': 6, artwork: 6, lens: 6, region: 6, city: 5, concept: 5, event: 6, document: 5, county: 4, 'space-mission': 5, 'military-operation': 5, threshold: 4,
  'scholarly-work': 3, place: 4, 'fictional-character': 3, award: 3, 'political-office': 3, municipality: 2, 'former-county': 1, organization: 1, 'news-event': 0, 'award-event': -4};

const text = value => typeof value === 'string' ? value : '';
const isName = value => /^\p{Lu}/u.test(value) && value.length >= 3 && value.length <= 60;

/** {id, page, group, type, title, alt, names, lead, text, years, prior}, and for questions {target}. `hidden` marks what must not be shown. */
export function buildDocuments(data) {
  const documents = [], targets = data?.targets || [], impact = data?.perspectives?.impact || {};
  const lenses = new Map((data?.perspectives?.lenses || []).map(lens => [lens.entityId, lens]));
  const units = new Map((data?.curriculum?.units || []).map(unit => [unit.id, unit]));
  // Names a topic asks about, with the other spellings its questions accept.
  const asked = new Map(), spellings = new Map();
  const labels = new Map((data?.entities || []).map(entity => [entity.label, entity.id]));
  for (const target of targets) {
    const answer = text(target.answer), accepted = (target.acceptedAnswers || []).filter(value => typeof value === 'string');
    if (target.unitId && target.cardType === 'text') { if (!asked.has(target.unitId)) asked.set(target.unitId, []); asked.get(target.unitId).push(answer, ...accepted); }
    const named = labels.get(answer);
    if (named && accepted.length) { if (!spellings.has(named)) spellings.set(named, new Set()); accepted.filter(isName).forEach(value => spellings.get(named).add(value)); }
  }
  for (const domain of data?.curriculum?.domains || []) documents.push({id: `fag:${domain.id}`, page: `fag:${domain.id}`, group: 'fag', type: 'domain', title: domain.title, alt: [], names: [], lead: text(domain.description), points: [], text: [], years: null, prior: 32});
  for (const entity of data?.entities || []) {
    const unit = entity.type === 'topic' ? units.get(entity.id.replace(/^unit:/, '')) : null, lens = lenses.get(entity.id);
    if (entity.type === 'topic' && !unit) continue;
    const meta = entity.metadata || {};
    const alt = [text(entity.officialName), text(meta.norwegianTitle), ...(spellings.get(entity.id) || []), ...(ALIASES[entity.id] || [])].filter(value => value && value !== entity.label);
    const years = unit?.years ? {from: unit.years.from, to: unit.years.to ?? unit.years.from} : meta.birthYear != null ? {from: meta.birthYear, to: meta.deathYear ?? meta.birthYear, exact: true}
      : Number.isFinite(meta.year) ? {from: meta.year, to: meta.year, exact: true} : null;
    documents.push({id: entity.id, page: entity.id, group: groupOf(entity.type), type: entity.type, title: text(meta.norwegianTitle) || entity.label, alt: meta.norwegianTitle ? [entity.label, ...alt.filter(value => value !== meta.norwegianTitle)] : alt,
      names: unit ? asked.get(unit.id) || [] : [], lead: text(entity.summary), points: unit?.keyPoints || [],
      text: unit ? unit.lesson || [] : lens ? [lens.question, lens.critique, lens.blindspot].map(text) : [], years, prior: (PRIOR[entity.type] ?? 0) + (Number(impact[entity.id]) || 0) / 25});
  }
  const known = new Set(documents.map(item => item.id));
  for (const target of targets) {
    const page = target.unitId ? `unit:${target.unitId}` : target.entityId;
    if (!known.has(page)) continue;
    documents.push({id: `q:${target.id}`, page, group: 'sporsmal', type: 'question', target: target.id, title: text(target.prompt), alt: [], names: [], lead: '', points: [], text: [], years: null, prior: target.unitId ? 0 : -3});
    documents.push({id: `a:${target.id}`, page, group: 'sporsmal', type: 'answer', target: target.id, title: '', alt: [], names: [], lead: '', points: [], hidden: true,
      text: [text(target.answer), ...(target.acceptedAnswers || []).map(text), text(target.explanation)], years: null, prior: 0});
  }
  return documents;
}
