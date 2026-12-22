// How the sides look and what is said about them. Every side has a shape as well as a colour, so the map can be read without
// telling colours apart. The shapes are drawn around (0, 0) in points on the screen.
import {COUNTRIES} from './countries.js';
import {landById, regionById, regionWorth} from './lands.js';
import {ME, RULES, nameOf} from './engine.js';

export const MARKS = {
  du: 'M0-14a14 14 0 1 0 0 28 14 14 0 0 0 0-28Z',
  karavanen: 'M0-17 17 0 0 17-17 0Z',
  observatoriet: 'M-8-14H8L16 0 8 14H-8L-16 0Z',
  trykkeriet: 'M-13-13H13V13H-13Z',
  '': 'M0-5a5 5 0 1 0 0 10A5 5 0 0 0 0-5Z'
};
export const CRATE = 'M-7-6H7V7H-7ZM-7-1H7M-2-1V3H2V-1';
export const AGAIN = 'M-5-1a5 5 0 1 1 1 4M-6-5v4h4';
export const BOOK = 'M4 5.5C7 4 9.5 4.4 12 6c2.5-1.6 5-2 8-.5V18c-3-1.4-5.5-1-8 .6C9.5 17 7 16.6 4 18ZM12 6v12.6';

const land = id => landById(id).name;
/** «1 bok», «2 bøker». */
export const books = count => `${count} ${count === 1 ? 'bok' : 'bøker'}`;
export const list = names => names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} og ${names.at(-1)}`;
export const countriesOf = id => list(landById(id).countries.map(code => COUNTRIES[code][1]));
export const worthText = region => { const {books: extra, points} = regionWorth(region); return `Hele ${regionById(region).name} gir ${books(extra)} mer i hver runde og ${points} poeng til slutt.`; };

/** What a rival did, in one sentence. */
export function eventText(event) {
  const name = nameOf(event.side), mine = event.before === ME, holder = event.before ? mine ? 'deg' : nameOf(event.before) : '';
  if (event.type === 'book') return `${name} la en bok i ${land(event.to)}.`;
  if (!event.right) return `${name} svarte galt om ${land(event.to)}.`;
  if (event.took) return holder ? `${name} tok over ${land(event.to)} fra ${holder}.` : `${name} åpnet et bibliotek i ${land(event.to)}.`;
  return `${name} svarte riktig om ${land(event.to)}. ${mine ? 'Biblioteket ditt' : `Biblioteket til ${holder}`} har ${books(event.books)} igjen.`;
}
/** What the learner's answer led to. */
export function outcomeText(scene, purse) {
  const result = scene.answered, name = land(scene.to);
  if (result.approved) return 'Du får forsøket tilbake og mister ingenting, men landet er som før.';
  if (!result.correct) return `${result.price === 'purse' ? `Det kostet 1 bok. Du har ${books(purse)} igjen.` : result.price === 'library' ? `Du hadde ingen bøker i sekken, så biblioteket i ${land(scene.from)} mistet én.` : 'Du hadde ingen bøker å miste.'} Kortet kommer igjen senere i spillet, og da teller det dobbelt.`;
  const won = result.took ? result.holder ? `${name} er ditt. Du tok over etter ${nameOf(result.holder)}.` : `${name} er ditt.` : `Biblioteket i ${name} har ${books(result.books)} igjen.`;
  return [won, result.took && result.books > 1 ? `Det starter med ${books(result.books)}.` : '', result.crate ? `Bokkassen ga deg ${books(result.crate)}.` : '', result.bonus ? 'To riktige på rad gir deg ett forsøk til.' : ''].filter(Boolean).join(' ');
}
/** What is at stake before the learner answers: `hits` is how much a right answer counts, `need` how many books stand there. */
export function stakeText({hits, need, price, from}) {
  const left = need - hits, start = Math.min(RULES.most, 1 - left);
  const right = left > 0 ? `Riktig svar tar ${books(hits)}. Da er det ${books(left)} igjen.` : `Riktig svar gir deg landet${start > 1 ? `, med ${books(start)}` : ''}.`;
  const wrong = price === 'purse' ? 'Galt svar koster forsøket og 1 bok.' : price === 'library' ? `Galt svar koster forsøket og en bok fra ${land(from)}.` : 'Galt svar koster forsøket.';
  return `${right} ${wrong}`;
}
/** What happened while the others played: first what touched the learner, then the rest, with the books each laid out in one line. */
export function report(events) {
  const tries = events.filter(event => event.type === 'try'), mine = tries.filter(event => event.before === ME);
  const laid = [...new Set(events.filter(event => event.type === 'book').map(event => event.side))].map(side => `${nameOf(side)} styrket ${list([...new Set(events.filter(event => event.type === 'book' && event.side === side).map(event => land(event.to)))])}.`);
  return {mine: mine.map(eventText), rest: [...tries.filter(event => event.before !== ME && event.right).map(eventText), ...laid], missed: tries.filter(event => event.before !== ME && !event.right).length};
}
