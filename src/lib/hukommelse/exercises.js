// The exercises made for a mix-up and for a card that does not stick. Every text comes from the package: the questions,
// explanations and introductions that are already there with their sources. Nothing is written here about any subject.
import {normalizeAnswer} from '../exercises.js';
import {factKey} from '../journey.js';
import {seeded, shuffled} from '../seeded.js';
import {pathBounds} from '../map-view.js';
import {createLookup, thingOf} from './analysis.js';

export const CLUES_EACH = 3;
const holds = (text, name) => { const words = normalizeAnswer(name); return words.length >= 3 && ` ${normalizeAnswer(text)} `.includes(` ${words} `); };
const sentences = text => String(text).split(/(?<=[.!?»])\s+(?=[A-ZÆØÅ«0-9])/).filter(part => part.length > 20);
/** Sentences that lean on the one before make no sense on their own. */
const LEANS = /^(Han|Hun|Dette|Disse|Denne|Der|Her|Slik|Derfor|Dermed|Likevel|Også|Byen|Sønnen|I stedet|De \p{L}+(?:de|te|dde)|Det (?:var|er|ble))(?!\p{L})/u;
const opening = text => normalizeAnswer(text).split(' ').slice(0, 2).join(' ');

/** Everything an exercise is built from, worked out once per package: cards by answer, topics, maps. */
export function createWorkshop({data, targets, maps = [], knownNames = null}) {
  const byId = new Map(targets.map(target => [target.id, target])), lookup = createLookup(targets, knownNames), units = new Map((data?.curriculum?.units || []).map(unit => [unit.id, unit]));
  const inUnit = new Map(), inDomain = new Map(), add = (map, key, value) => { if (!map.has(key)) map.set(key, []); map.get(key).push(value); };
  for (const target of targets) if (target.unitId) { add(inUnit, target.unitId, target); add(inDomain, target.domainId, target); }
  /** What the topic's introduction says about something, word for word: [{text, unit}]. */
  const mentions = (name, unitIds, max = 2, other = '') => {
    // A sentence about both belongs to the one it names first.
    const first = text => { if (!other || !holds(text, other)) return true; const words = ` ${normalizeAnswer(text)} `; return words.indexOf(` ${normalizeAnswer(name)} `) < words.indexOf(` ${normalizeAnswer(other)} `); };
    const found = [];
    for (const id of new Set(unitIds)) for (const paragraph of units.get(id)?.lesson || []) for (const text of sentences(paragraph)) if (found.length < max && !LEANS.test(text) && holds(text, name) && first(text)) found.push({text, unit: units.get(id).title});
    return found;
  };
  return {data, byId, lookup, units, maps, inUnit: id => inUnit.get(id) || [], inDomain: id => inDomain.get(id) || [], mentions};
}

const place = key => { const [, datasetId, regionId] = String(key).split(':'); return {datasetId, regionId}; };
const clueFrom = (target, side) => ({id: target.id, card: target.id, kind: 'text', text: target.prompt, side, explanation: target.explanation || '', sourceIds: target.sourceIds || [], fact: factKey(target)});

/**
 * The exercise for two things that are mixed up: a few questions that each belong to one of them, in a fixed mixed
 * order, and what the package says about both. `{a, b, asked, key}` is all it needs, so it can be built again after
 * the app was closed. Null when the cards are gone.
 */
export function buildContrast({key, a, b, asked = []}, workshop, seed = key) {
  const random = seeded(`${seed}|${key}`), {byId, lookup, maps} = workshop, mine = asked.map(id => byId.get(id)).filter(Boolean);
  const kind = a.key.split(':')[0], sides = [a, b].map(thing => ({...thing, told: []}));
  let clues = [], question = '';
  if (kind === 'sted') {
    const spot = [place(a.key), place(b.key)], dataset = maps.find(item => item.id === spot[0].datasetId);
    if (!dataset || spot.some(({regionId}) => !dataset.regions.some(region => region.id === regionId))) return null;
    question = dataset.id === 'norway' ? 'Hvilket fylke er markert?' : 'Hvilket land er markert?';
    clues = sides.flatMap((side, i) => ['map', 'outline'].map(mode => {
      const target = byId.get(`${mode}:${dataset.id}:${spot[i].regionId}`);
      return {id: `${mode}:${spot[i].regionId}`, card: target?.id || '', kind: mode, text: mode === 'map' ? question : question.replace('er markert', 'har denne formen'), side: i ? 'b' : 'a', region: spot[i].regionId, explanation: '', sourceIds: [], fact: target ? factKey(target) : ''};
    }));
    return finish({kind: 'map', dataset: dataset.id, regions: spot.map(row => row.regionId), both: true});
  }
  if (kind === 'par') {
    const card = byId.get(a.key.slice(4, a.key.lastIndexOf(':'))), pairs = sides.map(side => card?.pairs?.find(pair => pair.id === side.key.slice(side.key.lastIndexOf(':') + 1)));
    if (!pairs.every(Boolean)) return null;
    question = card.prompt;
    clues = pairs.map((pair, i) => ({id: pair.id, card: card.id, kind: 'text', text: pair.answer, side: i ? 'b' : 'a', explanation: `${pair.label}: ${pair.answer}`, sourceIds: card.sourceIds || [], fact: factKey(card)}));
    sides.forEach((side, i) => { side.told = [{text: pairs[i].answer, unit: ''}, ...workshop.mentions(side.label, [card.unitId])]; });
    return finish({kind: 'text', both: true, cards: [card]});
  }
  const own = sides.map((side, i) => {
    const cards = lookup.cardsFor(side.key).filter(card => !holds(card.prompt, side.label) && !holds(card.prompt, sides[1 - i].label) && ![card.answer, ...(card.acceptedAnswers || [])].map(normalizeAnswer).includes(normalizeAnswer(sides[1 - i].label)));
    // The card it happened on comes first, then those from the same topics.
    const topics = new Set(mine.map(card => card.unitId));
    return cards.sort((x, y) => Number(mine.includes(y)) - Number(mine.includes(x)) || Number(topics.has(y.unitId)) - Number(topics.has(x.unitId)) || (x.id < y.id ? -1 : 1)).slice(0, CLUES_EACH);
  });
  if (!own[0].length && !own[1].length) return null;
  clues = own.flatMap((cards, i) => cards.map(card => clueFrom(card, i ? 'b' : 'a')));
  const topics = [...new Set([...mine, ...own.flat()].map(card => card.unitId).filter(Boolean))];
  sides.forEach((side, i) => { side.told = [...own[i].slice(0, 2).map(card => ({text: card.explanation, question: card.prompt, unit: ''})).filter(row => row.text), ...workshop.mentions(side.label, topics, 2, sides[1 - i].label)].slice(0, 3); });
  return finish({kind: 'text', both: own[0].length > 0 && own[1].length > 0, cards: own.flat()});

  function finish(rest) {
    clues = shuffled(clues, random);
    // Three of the same in a row turns sorting into tapping.
    for (let i = 2; i < clues.length; i++) if (clues[i].side === clues[i - 1].side && clues[i].side === clues[i - 2].side) { const j = clues.findIndex((clue, at) => at > i && clue.side !== clues[i].side); if (j > 0) [clues[i], clues[j]] = [clues[j], clues[i]]; }
    return {type: 'pair', key, a: sides[0], b: sides[1], question, clues, steps: clues.length + 2, facts: [...new Set([...clues.map(clue => clue.fact), ...mine.map(factKey)].filter(Boolean))],
      sourceIds: [...new Set(clues.flatMap(clue => clue.sourceIds))], ...rest};
  }
}

/** The same card asked from another side: the answer is given and the question is to be found, or a part of a longer card. Null when there is none. */
export function otherAngle(target, workshop, seed = target.id) {
  const random = seeded(`${seed}|${target.id}`), option = (id, label) => ({id, label: String(label)});
  const ask = (text, options, right, note) => options.length >= 2 ? {text, options: shuffled(options, random), right, note} : null;
  if (['recall', 'recognition'].includes(target.mode) && target.answerFormat !== 'explanation') {
    const own = thingOf(target);
    // The questions worth telling apart ask in the same way, have the same kind of answer and come from the same topic.
    const like = card => 4 * Number(opening(card.prompt) === opening(target.prompt)) + 3 * Number((card.answerFormat || '') === (target.answerFormat || '')) + 2 * Number(card.unitId === target.unitId) - Math.abs(String(card.answer).length - String(target.answer).length) / 40;
    const others = workshop.inDomain(target.domainId).filter(card => card.id !== target.id && ['recall', 'recognition'].includes(card.mode) && card.answerFormat !== 'explanation' && thingOf(card) !== own && !holds(card.prompt, target.answer) && ![card.answer, ...(card.acceptedAnswers || [])].some(text => normalizeAnswer(text) === normalizeAnswer(target.answer)))
      .map(card => ({card, score: like(card)})).sort((x, y) => y.score - x.score || (x.card.id < y.card.id ? -1 : 1)).slice(0, 2).map(row => row.card);
    if (holds(target.prompt, target.answer)) return null;
    return ask(`«${target.answer}${target.numberUnit ? ` ${target.numberUnit}` : ''}» er svaret. Hva er spørsmålet?`, [target, ...others].map(card => option(card.id, card.prompt)), target.id, target.explanation || '');
  }
  if (target.mode === 'matching' && target.pairs?.length >= 2) {
    const pair = target.pairs[Math.floor(random() * target.pairs.length)];
    return ask(`Hva hører «${pair.answer}» sammen med?`, target.pairs.map(item => option(item.id, item.label)), pair.id, `${pair.label}: ${pair.answer}`);
  }
  if (target.mode === 'timeline') {
    const items = [...(target.timeline?.items || [])].sort((x, y) => x.year - y.year), pairs = items.slice(1).map((item, i) => [items[i], item]).filter(([x, y]) => x.year < y.year);
    if (!pairs.length) return null;
    const [first, second] = pairs[Math.floor(random() * pairs.length)], year = item => item.display || `${item.approx ? 'ca. ' : ''}${item.year < 0 ? `${-item.year} f.Kr.` : item.year}`;
    return ask('Hva kom først?', [first, second].map(item => option(item.id, item.label)), first.id, `${first.label}: ${year(first)}. ${second.label}: ${year(second)}.`);
  }
  if (['map', 'outline'].includes(target.mode)) {
    const dataset = workshop.maps.find(item => item.id === target.datasetId), region = dataset?.regions.find(item => item.id === target.regionId);
    if (!region) return null;
    const middle = item => { const box = pathBounds(item.path, true); return box ? [box[0] + box[2] / 2, box[1] + box[3] / 2] : [0, 0]; }, [x, y] = middle(region);
    const near = [...workshop.byId.values()].filter(card => card.mode === 'map' && card.datasetId === dataset.id && card.regionId !== region.id).map(card => { const [cx, cy] = middle(dataset.regions.find(item => item.id === card.regionId)); return {card, far: Math.hypot(cx - x, cy - y)}; }).sort((p, q) => p.far - q.far).slice(0, 2);
    return {...ask(dataset.id === 'norway' ? 'Hvilket fylke er markert?' : 'Hvilket land er markert?', [option(region.id, target.answer), ...near.map(({card}) => option(card.regionId, card.answer))], region.id, `Dette er ${target.answer}.`), map: {dataset: dataset.id, region: region.id}};
  }
  return null;
}

/** The way into a card that does not stick: the explanation first, then the card from another side, then the learner's own hook. */
export function buildStuck({key, asked = []}, workshop, seed = key) {
  const target = workshop.byId.get(asked[0]);
  if (!target) return null;
  const angle = otherAngle(target, workshop, seed), short = String(target.answer).length < 60;
  return {type: 'stuck', key, target, angle, steps: angle ? 3 : 2, facts: [factKey(target)], sourceIds: target.sourceIds || [], sources: target.sources || [],
    told: short ? workshop.mentions(target.answer, [target.unitId]).filter(row => row.text !== target.explanation) : []};
}

export const buildExercise = (run, workshop) => run.kind === 'pair' ? buildContrast(run, workshop, run.id) : buildStuck(run, workshop, run.id);

/** Where a run is: think → clue … → compare for a pair, read → angle → hook for a card. */
export function stageOf(run, exercise) {
  if (exercise.type === 'pair') return run.step === 0 ? 'think' : run.step <= exercise.clues.length ? 'clue' : 'compare';
  return run.step === 0 ? 'read' : exercise.angle && run.step === 1 ? 'angle' : 'hook';
}

/** One step. An answer is kept as it was given; answering twice or going past the end changes nothing. */
export function advance(run, exercise, action) {
  const stage = stageOf(run, exercise);
  if (action.type === 'answer') {
    const clue = stage === 'clue' ? exercise.clues[run.step - 1] : null, id = clue?.id || (stage === 'angle' ? 'angle' : '');
    if (!id || run.answers.some(item => item.id === id)) return run;
    return {...run, answers: [...run.answers, {id, choice: action.choice, correct: action.choice === (clue ? clue.side : exercise.angle.right)}]};
  }
  if (action.type === 'next') {
    const waiting = stage === 'clue' && !run.answers.some(item => item.id === exercise.clues[run.step - 1].id) || stage === 'angle' && !run.answers.some(item => item.id === 'angle');
    return waiting || run.step >= exercise.steps - 1 ? run : {...run, step: run.step + 1, ...(typeof action.thought === 'string' ? {thought: action.thought} : {})};
  }
  return run;
}
/** A saved run whose card or question is gone after a content update cannot go on. */
export const canContinue = (run, exercise) => Boolean(exercise) && run.step < exercise.steps && run.answers.every(item => item.id === 'angle' || exercise.clues?.some(clue => clue.id === item.id));
export const resultOf = run => ({right: run.answers.filter(item => item.correct).length, total: run.answers.length});
