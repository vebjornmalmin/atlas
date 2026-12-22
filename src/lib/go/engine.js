// What runs in the worker: takes a question about a game, thinks in short bursts and answers. One question at a time;
// a new one, or «stop», ends the one before. The same code runs in the tests without a worker.
//
//   in   {id, type: 'move' | 'hint' | 'count' | 'review', game: {size, handicap, komi, moves}, level, seed}   {type: 'stop'}
//   out  {id, type: 'answer', …}   {id, type: 'progress', done, total}   {id, type: 'failed', reason}
import {decide, levelById} from './player.js';
import {review, settle} from './judge.js';
import {replay} from './rules.js';

/** How strong the hints are: like level 6, and never giving up. */
export const HINT_LEVEL = {...levelById(6), resigns: false};
const BURST = 25, BEAT = 400;

export function createEngine(post, {now = () => performance.now(), pause = () => new Promise(done => setTimeout(done))} = {}) {
  let current = 0;
  async function handle(message) {
    const mine = ++current, {id, type, game, level = 1, seed = 1} = message || {};
    if (type === 'stop') return;
    const say = (kind, more) => { if (mine === current) post({id, type: kind, ...more}); };
    try {
      const states = replay(game), komi = game.komi;
      if (!states || !states.at(-1)) throw new Error('unknown game');
      const state = states.at(-1), progress = {done: 0, total: 0};
      const work = type === 'move' ? decide(state, {level, komi, seed, now})
        : type === 'hint' ? decide(state, {level: HINT_LEVEL, komi, seed, now})
        : type === 'count' ? settle(state, {komi, seed})
        : type === 'review' ? review(states, {komi, seed, onseen: (done, total) => Object.assign(progress, {done, total})}) : null;
      if (!work) throw new Error('unknown question');
      let burst = now(), beat = burst, step = work.next();
      while (!step.done) {
        const at = now();
        if (at - burst > BURST) {
          if (at - beat > BEAT) { say('progress', progress); beat = at; }
          await pause();
          if (mine !== current) return;
          burst = now();
        }
        step = work.next();
      }
      const {own, ...answer} = step.value;
      say('answer', {...answer, ...(own ? {own: Array.from(own, value => Math.round(value * 100) / 100)} : {})});
    } catch (failure) { say('failed', {reason: String(failure?.message || failure)}); }
  }
  return {handle};
}
