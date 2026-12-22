// Lets the levels of the Go opponent play each other and prints how often the stronger one wins.
//   node scripts/measure-go.mjs <size> <games> <lower> <higher> [workers]
// Level 0 is a stand-in for a beginner on 9×9 and 13×13: it takes what is in atari, saves its own when that helps, and
// otherwise plays anywhere sensible near the stones.
// Black and White are shared evenly. Every game is decided by area scoring after both have passed.
import {Worker, isMainThread, parentPort, workerData} from 'node:worker_threads';
import {fileURLToPath} from 'node:url';
import {decide, finish} from '../src/lib/go/player.js';
import {settle} from '../src/lib/go/judge.js';
import {BLACK, KOMI, PASS, groupAt, groupsOf, move, neighbours, score, startState} from '../src/lib/go/rules.js';
import {seeded} from '../src/lib/seeded.js';

function beginner(state, random) {
  const {size, stones, toMove} = state, groups = groupsOf(stones, size).filter(group => group.liberties.length === 1).sort((a, b) => b.stones.length - a.stones.length), next = neighbours(size);
  const after = p => { const result = move(state, p); return result.error ? 0 : groupAt(result.stones, size, p).liberties.length; };
  for (const group of groups) if (group.color !== toMove && after(group.liberties[0])) return group.liberties[0];
  for (const group of groups) if (group.color === toMove && after(group.liberties[0]) > 1) return group.liberties[0];
  const all = [...stones.keys()].filter(p => !stones[p] && !next[p].every(q => stones[q] === toMove) && after(p) > 1), inner = all.filter(p => next[p].length === 4), open = inner.length ? inner : all, near = open.filter(p => next[p].some(q => stones[q]));
  const list = near.length && random() < 0.7 ? near : open;
  return list.length ? list[Math.floor(random() * list.length)] : PASS;
}
const ask = (state, level, options, random) => level ? finish(decide(state, {level, ...options})) : {point: beginner(state, random)};

export function playGame({size, black, white, seed, komi = KOMI}) {
  let state = startState({size}), n = 0, time = {[1]: 0, [2]: 0}, count = {[1]: 0, [2]: 0};
  const random = seeded(`nybegynner ${seed}`);
  while (state.passes < 2 && n < size * size * 3) {
    const from = performance.now(), side = state.toMove;
    const reply = ask(state, side === BLACK ? black : white, {komi, seed: seed * 1000 + n, now: () => performance.now()}, random);
    time[side] += performance.now() - from; count[side]++;
    if (reply.resign) return {winner: 3 - side, moves: n, margin: null, time, count};
    state = move(state, reply.point); n++;
    if (state.error) throw new Error(`${state.error} ${reply.point}`);
  }
  const {dead} = finish(settle(state, {komi, seed})), result = score(state.stones, size, {dead, komi});
  return {winner: result.winner, margin: result.margin, moves: n, time, count, stones: state.stones, dead};
}

if (isMainThread && process.argv[1] === fileURLToPath(import.meta.url)) {
  const [size, games, lower, higher, workers = 6] = process.argv.slice(2).map(Number);
  let won = 0, asBlack = 0, moves = 0, done = 0, over = 0, time = [0, 0], count = [0, 0], resigned = 0;
  await Promise.all(Array.from({length: workers}, (_, w) => new Promise((resolve, reject) => {
    const worker = new Worker(fileURLToPath(import.meta.url), {workerData: {size, games, lower, higher, w, workers}});
    worker.on('message', ({result, strongIsBlack}) => {
      done++; moves += result.moves; if (result.margin === null) resigned++;
      const strong = strongIsBlack ? 1 : 2; time[0] += result.time[3 - strong]; count[0] += result.count[3 - strong]; time[1] += result.time[strong]; count[1] += result.count[strong];
      if (result.winner === strong) { won++; if (strongIsBlack) asBlack++; } if (result.moves >= size * size * 3) over++;
    }).on('error', reject).on('exit', resolve);
  })));
  const p = won / done, elo = p > 0 && p < 1 ? Math.round(-400 * Math.log10(1 / p - 1)) : Infinity;
  console.log(`${size}×${size}: nivå ${higher} slår nivå ${lower} i ${won} av ${done} (${Math.round(p * 100)} %, ±${Math.round(196 * Math.sqrt(p * (1 - p) / done))}), ${asBlack} som svart. ${elo} Elo. ${Math.round(moves / done)} trekk, ${resigned} oppgitt, ${over} uten slutt. ${Math.round(time[0] / count[0])} og ${Math.round(time[1] / count[1])} ms per trekk.`);
} else if (!isMainThread) {
  const {size, games, lower, higher, w, workers} = workerData;
  for (let g = w; g < games; g += workers) {
    const strongIsBlack = g % 2 === 0;
    const {stones, dead, ...result} = playGame({size, black: strongIsBlack ? higher : lower, white: strongIsBlack ? lower : higher, seed: g + 1});
    parentPort.postMessage({result, strongIsBlack});
  }
}
