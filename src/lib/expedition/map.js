// The branching map of one journey. Three stages of five, five and four stops; the last one in a stage is a guardian.
// Built from a seed, and always whole by construction: every stop can be reached, every stop leads on, and paths never
// cross. There are never more than two stops without a question in a row, so every way through is mostly questions.
import {seeded, weighted, shuffled} from '../seeded.js';

export const STAGES = [5, 5, 4];
export const STOPS = STAGES.reduce((sum, count) => sum + count, 0);
export const TYPES = ['question', 'hard', 'rest', 'market', 'find', 'event', 'guardian'];
const ASKS = new Set(['question', 'hard']);
const X = {1: [180], 2: [112, 248], 3: [70, 180, 290]};

/** Which stage a stop belongs to, and its place in it. Stops count from 0. */
export function stageOf(stop) {
  let first = 0;
  for (const [stage, count] of STAGES.entries()) { if (stop < first + count) return {stage, index: stop - first, last: stop === first + count - 1}; first += count; }
  return {stage: STAGES.length - 1, index: STAGES.at(-1) - 1, last: true};
}

/** Paths between two rows: a walk from corner to corner of the grid between them reaches every stop and never crosses. */
function connect(from, to, random) {
  const paths = Array.from({length: from}, () => []);
  let i = 0, j = 0;
  paths[0].push(0);
  while (i < from - 1 || j < to - 1) {
    const roll = random();
    if (i === from - 1) j++;
    else if (j === to - 1) i++;
    else if (roll < 0.06) { i++; j++; }
    else if (roll < 0.53) i++;
    else j++;
    paths[i].push(j);
  }
  return paths;
}

export function makeMap({seed, route}) {
  const random = seeded(`${seed}:kart`), rows = [];
  let width = 1;
  for (let stop = 0; stop < STOPS; stop++) {
    const {index, last} = stageOf(stop);
    // The first row of a stage has three stops, so the market there is a choice and not a must.
    const next = last ? 1 : index === 0 ? 3 : random() < 0.55 ? 3 : 2;
    rows.push({count: next, from: connect(width, next, random)});
    width = next;
  }
  const domains = Object.entries(route.domains), layers = [];
  for (const [stop, row] of rows.entries()) {
    const {stage, index, last} = stageOf(stop), normal = STAGES[stage] - 1;
    const before = i => stop === 0 ? [] : layers[stop - 1].map((node, at) => ({node, at})).filter(({at}) => row.from[at].includes(i)).map(({node}) => node);
    // How many stops without a question lie right before this one, on the way that has the most of them.
    const calm = i => Math.max(0, ...before(i).map(node => node.calm));
    let types;
    if (last) types = ['guardian'];
    else {
      // Room for a resting place is kept in the row before the last one.
      const most = index === normal - 2 ? 0 : 1, open = i => stop > 0 && calm(i) <= most;
      const pick = i => open(i) ? weighted(['question', 'hard', 'event', 'find'], type => ({question: 4, hard: 2, event: 5, find: 2})[type], random)
        : weighted(['question', 'hard'], type => type === 'hard' ? (stop === 0 ? 0 : 3) : 5, random);
      types = Array.from({length: row.count}, (_, i) => pick(i));
      const free = shuffled(types.map((_, i) => i).filter(open), random);
      // Every stage has a market early and a resting place just before the guardian.
      if ((stage === 0 ? index === 1 : index === 0) && free.length) types[free[0]] = 'market';
      if (index === normal - 1 && free.length) types[free[0]] = 'rest';
      // And no row is without a question.
      if (!types.some(type => ASKS.has(type))) types[free.at(-1) ?? 0] = 'question';
    }
    const used = new Set();
    layers.push(types.map((type, i) => {
      const node = {type, x: X[types.length][i] + (types.length === 1 ? 0 : Math.round((random() - 0.5) * 26)), to: [], calm: ASKS.has(type) || last ? 0 : calm(i) + 1};
      if (ASKS.has(type)) {
        const open = domains.filter(([id]) => !used.has(id));
        node.domain = weighted(open.length ? open : domains, ([, share]) => share, random)[0];
        used.add(node.domain);
      }
      return node;
    }));
    if (stop > 0) layers[stop - 1].forEach((node, at) => { node.to = row.from[at]; });
  }
  for (const node of layers.flat()) delete node.calm;
  return layers;
}

/** True when a saved map can be travelled: the right shape, known types, and a way on from every stop. */
export function validMap(map) {
  return Array.isArray(map) && map.length === STOPS && map.every((layer, stop) => Array.isArray(layer) && layer.length > 0 && layer.length <= 3
    && layer.every(node => node && TYPES.includes(node.type) && Number.isFinite(node.x) && Array.isArray(node.to)
      && (node.type === 'guardian') === stageOf(stop).last && (node.type !== 'guardian' || typeof node.unitId === 'string')
      && (stop === STOPS - 1 || node.to.length > 0 && node.to.every(to => Number.isInteger(to) && to >= 0 && to < map[stop + 1].length))));
}
