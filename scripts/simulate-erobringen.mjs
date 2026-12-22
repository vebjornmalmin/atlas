// Plays many games of Erobringen with made-up players and prints how often they win. The numbers in docs/erobringen.md come
// from here: node scripts/simulate-erobringen.mjs [games per row]
import {readFileSync} from 'node:fs';
import {knownNameSet} from '../src/lib/progression.js';
import {buildRecognitionIndex} from '../src/lib/exercises.js';
import {seeded} from '../src/lib/seeded.js';
import {createLandDeck} from '../src/lib/erobringen/questions.js';
import {landById, landsIn, neighbours, regionWorth} from '../src/lib/erobringen/lands.js';
import {ME, RULES, SIDES, act, booksIn, landsOf, leader, newRun, ownerOf, pointsOf, reachable, returning, standing} from '../src/lib/erobringen/engine.js';

export function testDeck(options = {}) {
  const data = JSON.parse(readFileSync(new URL('../public/knowledge/foundation.json', import.meta.url)));
  return createLandDeck({targets: data.targets, knownNames: knownNameSet(data), index: buildRecognitionIndex(data.targets), ...options});
}
/** The same games without looking anything up in the package. */
export function quickDeck() {
  let next = 0;
  return {has: () => true, words: () => '', hints: () => ['a', 'b'], card: id => ({id, mode: 'recognition', domainId: ''}), draw: () => ({id: `k${next++}`, tie: 'place'}), grade: (id, answer) => ({correct: answer === 'rett', note: ''})};
}

const share = (run, side, region) => { const lands = landsIn(region); return lands.filter(land => ownerOf(run, land.id) === side).length / lands.length; };
/** How a sensible player looks at a land: whole regions first, then what others are about to lose, and not too many books. */
const worth = (run, to) => {
  const holder = ownerOf(run, to), region = landById(to).region, done = share(run, ME, region);
  return done * regionWorth(region).points * 2 + (holder && holder === leader(run) ? 1.5 : 0) + (holder && share(run, holder, region) === 1 ? 2 : 0) + (run.crates.includes(to) ? 1.5 : 0) - booksIn(run, to) * 1.6 + (returning(run, to)?.land === to ? 2 : 0);
};

/**
 * One game. `skill` is the share of ordinary questions the player knows; a hard one is known `harder` less often. A card
 * that comes back has just been explained: half of what was missed is remembered. `wise` makes ordinary sensible choices,
 * otherwise every choice is a coin toss. `hard` and `strengthens` turn those two choices off, to see what they are
 * worth. `more` is whether one more try is bought: whenever there are books for it, never, or 'last' for the last round only.
 */
export function play({step = 1, seed, skill, deck = quickDeck(), wise = true, learns = 0.5, harder = 0.15, hard = true, strengthens = true, more = true, most = 500}) {
  const random = seeded(`${seed}:spiller`), one = list => list[Math.floor(random() * list.length)];
  let run = newRun({step, seed, now: '2026-12-22T10:00:00.000Z'}), steps = 0;
  const stat = {asked: 0, back: 0, lost: 0};
  while (run.status === 'active') {
    if (++steps > most) throw new Error(`Spillet ${seed} stanset i ${run.scene.type}`);
    const {scene} = run;
    let action;
    if (scene.type === 'start') action = {type: 'start', land: one(scene.offers)};
    else if (scene.type === 'question') {
      if (scene.answered) action = {type: 'next'};
      else {
        const back = run.missed.some(card => card.id === scene.card), base = Math.max(0.25, skill - (scene.hard ? harder : 0));
        stat.asked++; if (back) stat.back++;
        const right = random() < base + (back ? (1 - base) * learns : 0), card = deck.card(scene.card);
        action = {type: 'answer', answer: deck.question ? right ? card.mode === 'recognition' ? card.id : String(card.answer) : 'xyzzy' : right ? 'rett' : 'galt'};
      }
    } else if (scene.type === 'rivals') { stat.lost += scene.events.filter(event => event.took && event.before === ME).length; action = {type: 'next'}; }
    else {
      const reach = reachable(run), threatened = run.plans.map(plan => plan.to).filter(land => ownerOf(run, land) === ME && booksIn(run, land) < 2);
      const purse = run.purses[ME], last = run.round === RULES.rounds;
      if (run.tries > 0 && reach.length) {
        const to = wise ? reach.map(id => ({id, score: worth(run, id) + random()})).sort((a, b) => b.score - a.score)[0].id : one(reach);
        action = {type: 'go', to, hard: hard && (wise ? booksIn(run, to) > 1 && skill > 0.45 : random() < 0.5)};
      } else if (strengthens && purse > 0 && (wise ? threatened.length : random() < 0.5)) {
        const own = wise ? threatened : landsOf(run, ME).filter(land => booksIn(run, land) < RULES.most);
        action = own.length ? {type: 'strengthen', land: wise ? own.sort((a, b) => share(run, ME, landById(b).region) - share(run, ME, landById(a).region))[0] : one(own)} : {type: 'done'};
      } else if ((more === 'last' ? last : more) && !run.bought && purse >= RULES.more + (last ? 0 : 1) && reach.length && (wise || random() < 0.5)) action = {type: 'more'};
      else if (strengthens && wise && (last || purse > 3) && purse > 0) {
        const border = landsOf(run, ME).filter(land => booksIn(run, land) < RULES.most && neighbours(land).some(id => ![ME, ''].includes(ownerOf(run, id))));
        action = border.length ? {type: 'strengthen', land: border[0]} : {type: 'done'};
      } else action = {type: 'done'};
    }
    const after = act(run, action, deck);
    if (after === run) throw new Error(`${JSON.stringify(action)} gjorde ingenting i ${JSON.stringify(scene)}`);
    run = after;
  }
  return {run, ...stat};
}

export function rate({games = 1000, ...options}) {
  const sum = {won: 0, rounds: 0, asked: 0, back: 0, lost: 0, half: 0, points: Object.fromEntries(SIDES.map(side => [side, 0])), first: Object.fromEntries(SIDES.map(side => [side, 0]))};
  for (let i = 0; i < games; i++) {
    const result = play({...options, seed: `spill-${options.step || 1}-${i}`}), {run} = result;
    if (run.status === 'won') sum.won++;
    if (SIDES.some(side => landsOf(run, side).length >= RULES.half)) sum.half++;
    sum.rounds += run.round; sum.asked += result.asked; sum.back += result.back; sum.lost += result.lost;
    sum.first[standing(run)[0].side]++;
    for (const side of SIDES) sum.points[side] += pointsOf(run, side);
  }
  const mean = value => typeof value === 'object' ? Object.fromEntries(Object.entries(value).map(([key, item]) => [key, item / games])) : value / games;
  return Object.fromEntries(Object.entries(sum).map(([key, value]) => [key, mean(value)]));
}

if (process.argv[1]?.endsWith('simulate-erobringen.mjs')) {
  const games = Number(process.argv[2]) || 250, percent = value => `${Math.round(value * 100)}`.padStart(4), skills = [0.5, 0.6, 0.7, 0.8, 0.9];
  const row = (label, options) => console.log(`  ${label.padEnd(30)}`, skills.map(skill => percent(rate({games, skill, ...options}).won)).join(''));
  console.log(`Andel seire av ${games} spill, svarprosent       ${skills.map(percent).join('')}`);
  for (let step = 1; step <= 5; step++) row(`Trinn ${step}`, {step});
  row('Tilfeldige valg, trinn 1', {wise: false});
  row('Uten harde spørsmål', {hard: false});
  row('Uten å styrke', {strengthens: false});
  row('Uten ekstra forsøk', {more: false});
  row('Ekstra forsøk bare sist', {more: 'last'});
  row('Husker ikke forklaringen', {learns: 0});
  for (const step of [1, 3, 5]) {
    const at = rate({games, step, skill: 0.7}), list = value => SIDES.map(side => `${side} ${side in value ? value[side].toFixed(value === at.first ? 2 : 1) : ''}`).join(', ');
    console.log(`Trinn ${step} ved 70 %: ${at.asked.toFixed(1)} spørsmål, ${at.back.toFixed(1)} av dem kommer igjen, ${at.rounds.toFixed(1)} runder, ${at.lost.toFixed(1)} land mistet, ${percent(at.half)} % ender før tiden\n  poeng: ${list(at.points)}\n  først: ${list(at.first)}`);
  }
}
