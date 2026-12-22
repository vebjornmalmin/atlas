// The three others on the map. They play by the learner's rules: the same income, the same prices, the same number of tries.
// Instead of answering they have a chance of being right, which the app shows. What sets them apart is where they want to go
// and what they spend their books on.
import {landById, landsIn, neighbours, regionWorth} from './lands.js';

export const RIVALS = [
  {id: 'karavanen', name: 'Karavanen', style: 'Vil langt og bredt', about: 'Går helst til ledige land og bruker bøkene på å komme videre. Bibliotekene blir sjelden sterke.'},
  {id: 'observatoriet', name: 'Observatoriet', style: 'Samler hele regioner', about: 'Holder seg til én region om gangen og styrker det den har. Vanskelig å rokke når regionen er hel.'},
  {id: 'trykkeriet', name: 'Trykkeriet', style: 'Utfordrer den som leder', about: 'Går etter den som har flest poeng, også når det er deg, bryter opp hele regioner og tør de harde spørsmålene.'}
];
export const rivalById = id => RIVALS.find(rival => rival.id === id) || null;

/** The share of ordinary questions a rival gets right on each step, how much lower it is on a hard one, and what the subject of a land it holds is worth. */
export const CHANCE = [0.6, 0.63, 0.66, 0.69, 0.72];
export const HARD_LESS = 0.15, HELPED_MORE = 0.05;
export const chanceOf = ({step, hard = false, helped = false}) => Math.round((CHANCE[step - 1] - (hard ? HARD_LESS : 0) + (helped ? HELPED_MORE : 0)) * 100) / 100;

const owner = (run, land) => run.board[land][0], books = (run, land) => run.board[land][1];
const share = (run, side, region) => { const lands = landsIn(region); return lands.filter(land => owner(run, land.id) === side).length / lands.length; };

/** How much a rival wants a land. `leader` is the one with most points; `random` settles what is even. */
function want(run, side, to, {leader, random}) {
  const land = landById(to), holder = owner(run, to), need = books(run, to), done = share(run, side, land.region), worth = regionWorth(land.region).points;
  const whole = holder && share(run, holder, land.region) === 1;
  const open = neighbours(to).filter(id => !owner(run, id)).length;
  let score = random() * 1.5 - need * 1.2 + done * worth + (run.crates.includes(to) ? 1.5 : 0);
  if (side === 'karavanen') score += (holder ? 0 : 3) + open * 0.4 + (need < 2 ? 1.5 : 0) + done * worth * 0.6;
  if (side === 'observatoriet') score += done * worth * 1.2 + (holder ? 0 : 1);
  if (side === 'trykkeriet') score += (holder && holder === leader ? 3 : holder ? 0.8 : 1.6) + (whole ? 2.5 : 0) + (need > 1 ? 0.8 : 0);
  return score;
}
/** The best lands to go to, best first. */
export function wishes(run, side, {reach, leader, random}) {
  return reach.map(to => ({to, score: want(run, side, to, {leader, random})})).sort((a, b) => b.score - a.score || a.to.localeCompare(b.to)).map(item => item.to);
}
/** Only Trykkeriet dares the hard questions, against libraries with more than one book. */
export const goesHard = (run, side, to) => side === 'trykkeriet' && books(run, to) > 1;
/** How many books a rival keeps for libraries before it buys one more try. */
export const wantsMore = (run, side, purse) => side === 'karavanen' ? purse >= 2 : side === 'trykkeriet' ? purse >= 3 : purse >= 6;
/** Where a rival puts a book: on the borders, first where it has most to lose. */
export function strengthens(run, side, {most, random}) {
  if (run.purses[side] < 1) return '';
  // Observatoriet fills the libraries in a region that is whole; the others never go past two books.
  const full = land => side === 'observatoriet' && share(run, side, landById(land).region) === 1 ? most : 2;
  const own = Object.keys(run.board).filter(land => owner(run, land) === side && books(run, land) < full(land));
  const risk = land => neighbours(land).filter(id => owner(run, id) && owner(run, id) !== side).length;
  const scored = own.map(land => ({land, score: risk(land) * (1 + share(run, side, landById(land).region) * (side === 'observatoriet' ? 2 : 1)) - books(run, land) + random() * 0.5, risk: risk(land)})).filter(item => item.risk);
  return scored.sort((a, b) => b.score - a.score || a.land.localeCompare(b.land))[0]?.land || '';
}
