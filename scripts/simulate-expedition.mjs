// Plays thousands of expeditions with made-up travellers and prints how often they arrive. The numbers in
// docs/ekspedisjonen.md come from here: node scripts/simulate-expedition.mjs [journeys per row]
import {readFileSync} from 'node:fs';
import {createDeck} from '../src/lib/games/questions.js';
import {knownNameSet} from '../src/lib/progression.js';
import {buildRecognitionIndex} from '../src/lib/exercises.js';
import {seeded} from '../src/lib/seeded.js';
import {EXPEDITIONS} from '../src/lib/expedition/routes.js';
import {ITEMS} from '../src/lib/expedition/items.js';
import {eventById} from '../src/lib/expedition/events.js';
import {RULES, act, buyPrice, closed, currentNode, foodPrice, maxFood, newRun, openStops} from '../src/lib/expedition/engine.js';

export function testDeck(options = {}) {
  const data = JSON.parse(readFileSync(new URL('../public/knowledge/foundation.json', import.meta.url)));
  return createDeck({targets: data.targets, knownNames: knownNameSet(data), index: buildRecognitionIndex(data.targets), ...options});
}
/** The same journeys take seconds instead of minutes when the cards are not looked up in the package. */
export function quickDeck() {
  let next = 0;
  const domains = new Map();
  return {has: () => true, left: () => 99, words: () => '', hints: () => ['a', 'b'], card: id => ({id, mode: id.endsWith('r') ? 'recall' : 'recognition', domainId: domains.get(id)}),
    pick({random, mode, domainId}) { const id = `k${next++}${mode === 'recall' || !mode && random() < 0.4 ? 'r' : 'v'}`; domains.set(id, domainId); return id; },
    grade: (id, answer) => ({correct: answer === 'rett', note: ''})};
}

/**
 * One journey. `skill` is the share of questions the traveller knows. A card that comes back has just been explained:
 * half of what was missed is remembered. `wise` makes ordinary sensible choices; otherwise every choice is a coin toss.
 */
export function play({route, step = 1, seed, skill, deck, wise = true, keep = null, learns = 0.5, most = 400}) {
  const random = seeded(`${seed}:spiller`), one = list => list[Math.floor(random() * list.length)];
  let run = newRun({route, step, seed, now: '2026-12-22T10:00:00.000Z', deck});
  if (keep) { run.scene.offers = [keep]; }
  const drop = () => run.items.length >= 5 ? one(run.items.filter(id => id !== keep)) : undefined;
  let steps = 0;
  const stat = {asked: 0, back: 0};
  while (run.status === 'active') {
    if (++steps > most) throw new Error(`Reisen ${seed} stanset i ${run.scene.type}`);
    const {scene} = run, short = run.food <= 5;
    let action;
    if (run.items.includes('niste') && run.food <= 3) action = {type: 'eat'};
    else if (scene.type === 'choose') action = {type: 'choose', item: one(scene.offers), drop: drop()};
    else if (scene.type === 'map') {
      const row = run.map[run.path.length], stops = openStops(run);
      const worth = to => ({rest: short ? 9 : 2, market: run.coins >= 6 ? 6 : 1, find: 5, event: 3, question: run.missed.length ? 4 : 3, hard: short ? 0 : skill > 0.6 ? 4 : 1, guardian: 5})[row[to].type] + random();
      action = {type: 'go', to: wise ? stops.sort((a, b) => worth(b) - worth(a))[0] : one(stops)};
    } else if (scene.type === 'guardian') action = {type: 'begin'};
    else if (scene.type === 'question') {
      if (!scene.answered) {
        const seen = ['returning', 'camp'].includes(scene.kind);
        stat.asked++; if (seen) stat.back++;
        // One option fewer helps a guess.
        if (run.items.includes('kart') && !scene.map && random() > skill) { const helped = act(run, {type: 'map'}, deck); if (helped !== run) { run = helped; stat.asked--; if (seen) stat.back--; continue; } }
        const known = skill + (seen ? (1 - skill) * learns : 0) + (scene.map ? (1 - skill) * 0.25 : 0);
        const right = random() < known;
        const card = deck.card(scene.card);
        action = {type: 'answer', answer: deck.question ? right ? (card.mode === 'recognition' ? card.id : String(card.answer)) : 'xyzzy' : right ? 'rett' : 'galt'};
      } else action = {type: 'next'};
    } else if (scene.type === 'rest') action = scene.left < 1 ? {type: 'leave'} : wise && run.missed.reduce((sum, card) => sum + card.cost, 0) >= 3 && !scene.practised && run.food > 2 ? {type: 'practise'} : !scene.slept ? {type: 'sleep'} : run.missed.length && !scene.practised ? {type: 'practise'} : {type: 'leave'};
    else if (scene.type === 'market') {
      const affordable = scene.stock.filter(id => !scene.sold.includes(id) && run.coins >= buyPrice(run, id));
      if (run.items.includes('byttevare') && keep !== 'x') action = {type: 'sell'};
      else if (run.coins >= foodPrice(run) && scene.food < RULES.buy.times && run.food <= (wise ? 7 : 3) && run.food < maxFood(run)) action = {type: 'buy', item: 'food'};
      else if (affordable.length && run.items.length < 5) action = {type: 'buy', item: one(affordable)};
      else action = {type: 'next'};
    } else if (scene.type === 'event') {
      if (!scene.done) { const open = eventById(scene.id).choices.map((choice, index) => ({choice, index})).filter(({choice}) => !closed(run, choice)); action = {type: 'decide', choice: one(open).index}; }
      else action = scene.done.item ? {type: 'gift', item: scene.done.item, drop: drop()} : {type: 'next'};
    }
    const after = act(run, action, deck);
    if (after === run) throw new Error(`${JSON.stringify(action)} gjorde ingenting i ${JSON.stringify(scene)}`);
    run = after;
  }
  return {run, ...stat};
}

export function rate({journeys = 1000, ...options}) {
  let won = 0, stops = 0, asked = 0, back = 0, food = 0, items = 0;
  const deck = options.deck || quickDeck();
  for (let i = 0; i < journeys; i++) {
    const result = play({...options, deck, seed: `${options.route}-${options.step || 1}-${i}`});
    if (result.run.status === 'won') { won++; food += result.run.food; }
    stops += result.run.path.length; asked += result.asked; back += result.back; items += result.run.items.length;
  }
  return {won: won / journeys, stops: stops / journeys, asked: asked / journeys, back: back / journeys, food: won ? food / won : 0, items: items / journeys};
}

if (process.argv[1]?.endsWith('simulate-expedition.mjs')) {
  const journeys = Number(process.argv[2]) || 3000, percent = value => `${Math.round(value * 100)}`.padStart(4);
  const skills = [0.5, 0.6, 0.7, 0.8, 0.9];
  console.log(`Andel fullførte av ${journeys} reiser per rute, svarprosent ${skills.map(percent).join('')}`);
  for (let step = 1; step <= 5; step++) console.log(`  Trinn ${step}`, skills.map(skill => { const rows = EXPEDITIONS.map(route => rate({route: route.id, step, skill, journeys: Math.ceil(journeys / 4)})); return percent(rows.reduce((sum, row) => sum + row.won, 0) / 4); }).join(''));
  console.log('Per rute, trinn 1');
  for (const route of EXPEDITIONS) console.log(`  ${route.title.padEnd(22)}`, skills.map(skill => percent(rate({route: route.id, skill, journeys}).won)).join(''));
  console.log('Tilfeldige valg, trinn 1    ', skills.map(skill => percent(rate({route: 'silkeveien', skill, journeys, wise: false}).won)).join(''));
  console.log('Husker ikke forklaringen    ', skills.map(skill => percent(rate({route: 'silkeveien', skill, journeys, learns: 0}).won)).join(''));
  const normal = rate({route: 'silkeveien', skill: 0.7, journeys});
  console.log(`Spørsmål per reise ved 70 %: ${normal.asked.toFixed(1)}, av dem ${normal.back.toFixed(1)} som kommer igjen. Gjenstander ved slutten ${normal.items.toFixed(1)}, proviant ${normal.food.toFixed(1)}`);
  if (process.argv.includes('--gjenstander')) {
    console.log('Fullført ved 70 % når gjenstanden er den første i sekken');
    const rows = ITEMS.map(item => ({name: item.name, won: rate({route: 'silkeveien', skill: 0.7, journeys, keep: item.id}).won})).sort((a, b) => b.won - a.won);
    for (const row of rows) console.log(`  ${row.name.padEnd(20)}${percent(row.won)}`);
  }
}
