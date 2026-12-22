// Goes through a list of steps, each something to say or a pause to think, and keeps track of where it is. The same player
// reads an article and runs a round of questions. It never uses the pause of the speech engine: stopping cuts the line,
// and going on starts it again from its beginning, which is also what a listener needs after an interruption.
//
// ready → playing ⇄ paused → done.  `reason` tells why it is paused: '' (the listener), 'hidden' (the phone put the app to
// sleep while the screen was locked or another app was open), 'stopped' (the speech was cut off), 'silent' (it never started) or 'blocked' (a tap is needed).

import {ASLEEP} from './speaker.js';

export function createPlayer({speaker, setTimer = (run, wait) => setTimeout(run, wait), clearTimer = id => clearTimeout(id), now = () => Date.now(), onchange = () => {}}) {
  let steps = [], at = 0, status = 'ready', reason = '', voice = null, rate = 1, pace = 1, waiting = null, turn = 0, disposed = false;
  const state = () => ({status, reason, at, waiting: waiting ? {until: waiting.until, length: waiting.length} : null});
  const tell = () => { if (!disposed) onchange(state()); };
  const halt = () => { turn++; if (waiting) { clearTimer(waiting.timer); waiting = null; } speaker.stop(); };

  function begin() {
    const step = steps[at], own = ++turn;
    if (waiting) { clearTimer(waiting.timer); waiting = null; }
    if (!step) { at = Math.max(0, steps.length - 1); status = 'done'; reason = ''; tell(); return; }
    const next = () => { if (own === turn && status === 'playing') { at++; begin(); } };
    if (step.wait !== undefined) {
      const until = now() + step.wait;
      waiting = {until, length: step.wait, timer: setTimer(() => { if (own === turn && now() - until > ASLEEP) pause('hidden'); else next(); }, step.wait)};
      tell(); return;
    }
    tell();
    // Telling can have moved or stopped the player.
    if (own !== turn || status !== 'playing') return;
    speaker.say(typeof step.say === 'function' ? step.say() : step.say, {voice, rate, pace, onend: next, onstop: why => { if (own === turn && status === 'playing') pause(why); }});
  }
  /** After a break in the thinking the question is asked again; nobody remembers half a question. */
  const resumeAt = index => { let from = index; while (from > 0 && steps[from]?.again) from--; return from; };

  function pause(why = '') {
    if (status !== 'playing') return;
    halt(); status = 'paused'; reason = why; tell();
  }

  return {
    get state() { return state(); },
    get steps() { return steps; },
    /** New steps, with the player standing still at `index`. */
    load(list, index = 0) { halt(); steps = list; at = Math.min(Math.max(0, index), Math.max(0, list.length - 1)); status = list.length ? index > 0 ? 'paused' : 'ready' : 'done'; reason = ''; tell(); },
    /** Must be called straight from a tap the first time. */
    play() { if (disposed || !steps.length || status === 'playing') return; at = status === 'done' ? 0 : resumeAt(at); status = 'playing'; reason = ''; begin(); },
    pause,
    /** To another step; goes on from there if it was playing, and stands still there if not. */
    jump(index) {
      if (!steps.length) return;
      const going = status === 'playing';
      halt();
      if (index >= steps.length) { at = steps.length - 1; status = 'done'; reason = ''; tell(); return; }
      at = Math.max(0, index);
      if (going) { status = 'playing'; begin(); } else { status = 'paused'; reason = ''; tell(); }
    },
    /** A new voice or speed is heard at once: the line that is being said starts again. */
    tune(next) {
      const changed = 'voice' in next && next.voice !== voice || 'rate' in next && next.rate !== rate;
      if ('voice' in next) voice = next.voice;
      if ('rate' in next) { rate = next.rate; pace = next.pace || 1; }
      if (changed && status === 'playing' && !waiting) { halt(); begin(); }
    },
    dispose() { if (disposed) return; disposed = true; halt(); speaker.dispose(); }
  };
}
