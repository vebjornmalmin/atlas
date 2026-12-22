// Which question belongs to a land. Best is one about the place itself, then the capital of a country there, then a topic about
// that part of the world, and otherwise one from the subject the library there helps with. The cards, the history and the
// grading are the shared ones in lib/games.
import {createDeck, gamePool, givesAway} from '../games/questions.js';
import {normalizeAnswer} from '../exercises.js';
import {weighted} from '../seeded.js';
import {COUNTRIES} from './countries.js';
import {LANDS, landById} from './lands.js';

/** How often each kind is chosen when there are cards of all of them. */
export const TIES = {place: 6, capital: 2, near: 3, subject: 2};
/** With only a few cards of a kind, it is chosen less often, so the same one is not asked in every game. */
const PLENTY = 5;
/** Cards about mass killing, the slave trade and wars that are still open wounds. They belong in Atlas, but not as the price of a land. */
export const LEFT_OUT = new Set(['vh-oppdagelsesreisene-antall-slaver', 'vh-oppdagelsesreisene-hvorfor-slaver', 'vh-oppdagelsesreisene-brasil', 'vh-usa-fram-til-1865-dode', 'mh-imperialismen-kongo-dode', 'mh-imperialismen-gummi', 'mh-russiske-revolusjon-terror', 'mh-andre-verdenskrig-atombomber', 'mh-murens-fall-srebrenica', 'mh-murens-fall-bosnia-dode', 'mh-2000-tallet-krim', 'mh-2000-tallet-ukraina', 'mh-2000-tallet-afghanistan', 'mh-2000-tallet-aar-taliban', 'mh-2000-tallet-hvorfor-irak', 'sam-fn-nato-ukraina-veto', 'sam-fn-nato-finland-sverige'].map(id => `core:${id}`));
/** On the later steps the cards are harder. A hard question is always from the two highest levels. */
export const LEVELS = [[1, 2], [1, 2], [1, 2, 3], [2, 3], [2, 3, 4]];
export const HARD = [3, 4];

// «Mexico by» needs no knowledge once Mexico is named.
const easy = target => normalizeAnswer(target.answer).split(' ').some(word => word.length > 3 && normalizeAnswer(target.prompt).includes(word));
const capitalOf = target => /^(?:geo-)?capital-([a-z]{2})$/.exec(target?.id || '')?.[1] || '';
/**
 * The capitals as multiple choice, with other capitals from the same part of the world to choose between. The card keeps
 * its ID, so the history counts, and practising it afterwards opens the ordinary card.
 */
export function capitalCards(targets) {
  const byCode = new Map((targets || []).filter(target => capitalOf(target) && target.answer && target.explanation && !easy(target)).map(target => [capitalOf(target), target]));
  const cards = [];
  for (const land of LANDS) {
    const own = land.countries.map(code => COUNTRIES[code][0]).filter(code => byCode.has(code));
    const near = LANDS.filter(other => other.region === land.region && other !== land).flatMap(other => other.countries.map(code => COUNTRIES[code][0])).filter(code => byCode.has(code));
    for (const code of own) {
      const target = byCode.get(code), others = [...own.filter(other => other !== code), ...near].map(other => byCode.get(other).answer);
      if (others.length < 3) continue;
      cards.push({...target, mode: 'recognition', answerFormat: undefined, step: Math.max(1, Math.min(2, (target.difficulty || 2) - 1)), domainId: 'geografi', land: land.id, options: [target.answer, ...others.slice(0, 3)]});
    }
  }
  return cards;
}

/** Everything the screen says about a land before a question there: its name, its countries and the line about it. */
export const wordsOf = land => normalizeAnswer(`${land.name} ${land.short || ''} ${land.countries.map(code => COUNTRIES[code][1]).join(' ')} ${land.why}`);
/** The land is named above the question, so a card whose answer is the place would give itself away. */
export function answersItself(land, target, words = wordsOf(land)) {
  if (target.land === land.id) return false;
  if (land.words.test(String(target.answer))) return target.mode !== 'recognition' || (target.options || []).filter(option => land.words.test(String(option))).length < 2;
  return givesAway(target, words);
}

/** The shared deck, and `draw`, which finds a card for a land. */
export function createLandDeck({targets, ...options}) {
  const capitals = capitalCards(targets), deck = createDeck({targets, extra: capitals, ...options}), cards = gamePool(targets).filter(target => !LEFT_OUT.has(target.id));
  const sets = new Map(LANDS.map(land => {
    const own = {place: new Set(), capital: new Set(capitals.filter(target => target.land === land.id).map(target => target.id)), near: new Set(), subject: new Set()}, words = wordsOf(land);
    // A topic can reach further than the land: a question about Taj Mahal does not belong in Turkey.
    const elsewhere = target => LANDS.some(other => other.region !== land.region && other.words.test(target.prompt));
    for (const target of cards) {
      const tie = land.words.test(target.prompt) ? 'place' : land.units.includes(target.unitId) && !elsewhere(target) ? 'near' : target.domainId === land.subject ? 'subject' : '';
      if (tie && !answersItself(land, target, words)) own[tie].add(target.id);
    }
    return [land.id, own];
  }));
  return {...deck,
    /** How many cards there are of each kind for a land. */
    counts: id => Object.fromEntries(Object.entries(sets.get(id)).map(([tie, set]) => [tie, set.size])),
    /** {id, tie}, or null when Atlas has no cards at all. */
    draw({land: id, step = 1, hard = false, random, exclude = new Set(), shown = ''}) {
      const own = sets.get(landById(id).id), steps = hard ? HARD : LEVELS[step - 1];
      const usable = (tie, latest) => [...own[tie]].filter(card => !exclude.has(card) && steps.includes(deck.card(card).step) && (latest || !deck.recent(card)) && !givesAway(deck.card(card), shown));
      // Cards from the last games wait as long as there are others about the land.
      for (const latest of [false, true]) {
        const open = Object.keys(TIES).map(tie => ({tie, among: usable(tie, latest)})).filter(item => item.among.length);
        if (!open.length) continue;
        const chosen = weighted(open, item => TIES[item.tie] * Math.min(1, item.among.length / PLENTY), random);
        return {id: deck.pick({random, among: new Set(chosen.among), exclude}), tie: chosen.tie};
      }
      const card = deck.pick({random, steps, domainId: landById(id).subject, exclude: new Set([...exclude, ...LEFT_OUT]), shown: `${shown} ${wordsOf(landById(id))}`});
      return card ? {id: card, tie: 'subject'} : null;
    }
  };
}
