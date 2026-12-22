// What the memory trainer says about its numbers, in one place so the pages and the tests agree.
import {ENOUGH_CARDS} from './analysis.js';

export const SCHEDULE_LINE = 'Av øvingene her er det bare redningsrunden som kan flytte neste repetisjon, og bare når du svarer uten hjelp på et kort som er til repetisjon.';
export const percent = share => `${Math.round(share * 100)}\u00a0%`;
export const cards = n => `${n} kort`;
export const times = n => n === 1 ? 'én gang' : n === 2 ? 'to ganger' : n === 3 ? 'tre ganger' : `${n} ganger`;
export const shortDate = value => new Date(value).toLocaleDateString('nb-NO', {day: 'numeric', month: 'short'});

/** The headline number, or why there is none yet: {ready, title, text}. */
export function headline(result) {
  const {met, held, low, high} = result.total;
  if (!result.answers && !met) return {ready: false, title: 'Ingenting å regne på ennå', text: 'Når du har svart på noen kort, ser du her hva Atlas tror du husker, hva du blander sammen og hva som ikke vil sitte.'};
  if (met < ENOUGH_CARDS) return {ready: false, title: 'For lite til et anslag', text: `Du har en repetisjonsplan for ${cards(met)}. Fra ${ENOUGH_CARDS} kort viser Atlas hvor mange du trolig husker.`};
  return {ready: true, held: Math.round(held), met, range: low < high ? `Trolig mellom ${low} og ${high}.` : ''};
}

/** What the check of the estimate against the learner's own answers says. */
export function fitLine(fit) {
  if (!fit.ready) return `Atlas kan sjekke anslaget mot svarene dine når du har repetert ${fit.needed} ganger, på en senere dag enn første svar. Nå er det ${fit.n}.`;
  const start = `Atlas ventet at ${percent(fit.believed)} av ${fit.n} repetisjoner skulle bli riktige. Du svarte riktig uten hjelp på ${percent(fit.right)}.`, much = Math.abs(fit.gap) < 0.08 ? 'litt ' : '';
  return `${start} ${fit.verdict === 'hits' ? 'Anslaget treffer omtrent.' : `Du husker altså ${much}${fit.verdict === 'high' ? 'mindre' : 'mer'} enn anslaget sier.`}`;
}

/** Two things by name. One question with a tempting wrong answer goes by the question, so the list does not give the answer away. */
export const mixTitle = pair => pair.both ? `${pair.a.label} og ${pair.b.label}` : pair.asked?.[0]?.prompt || pair.clues?.[0]?.text || pair.b.label;
/** What has happened, counted. Never more than the answers show. */
export function mixLine(pair) {
  if (!pair.both) return `Du har svart «${pair.b.label}» ${times(pair.times)}.`;
  if (!pair.aToB || !pair.bToA) { const [asked, given] = pair.aToB ? [pair.a, pair.b] : [pair.b, pair.a]; return `Du har svart «${given.label}» ${times(pair.times)} der svaret er «${asked.label}».`; }
  return `Byttet om ${times(pair.times)}, begge veier.`;
}

/** The one line on I dag, or null when there is nothing worth saying. Only after today's session, unless a lot has piled up. */
export function todayLine(result, {done = false, trained = new Set()} = {}) {
  const slipping = result.slipping.length;
  if (slipping >= 15 || done && slipping >= 5) return {text: `${cards(slipping)} er i ferd med å glippe.`, action: 'Se på dem'};
  const pair = done && result.mixUps.find(item => item.times >= 3 && item.both && !trained.has(item.key) && mixTitle(item).length <= 60);
  return pair ? {text: `Du bytter ofte om ${mixTitle(pair)}.`, action: 'Øv på forskjellen'} : null;
}
