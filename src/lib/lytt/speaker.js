// Speaks one line at a time with the phone's own voice, and copes with what the Web Speech API in iOS does not do as
// written: `onend` that never comes, speech that never starts, events lost right after `cancel()`, and `pause()`
// that cannot be resumed. The caller gets exactly one answer for each line: it ended, or it stopped and why.
// `synth`, `Utterance` and the timers are handed in, so the tests can play every fault.

/** Reading speed. `rate` is what the voice is given and `pace` how much faster it then is, measured; see docs/lytt-og-ga.md. */
export const SPEEDS = [
  {id: 'rolig', label: 'Rolig', rate: 0.7, pace: 0.83},
  {id: 'vanlig', label: 'Vanlig', rate: 1, pace: 1},
  {id: 'rask', label: 'Rask', rate: 1.1, pace: 1.3},
  {id: 'raskest', label: 'Raskest', rate: 1.2, pace: 1.6}
];
export const speedOf = id => SPEEDS.find(speed => speed.id === id) || SPEEDS[1];

const LETTER = 58; // milliseconds per letter at the ordinary speed
const START_WAIT = 3000, CHECK = 400, SETTLE = 120;
/** Timers run a few seconds apart in the background. A longer hole than this means the phone had put the app to sleep. */
export const ASLEEP = 8000;
export const expectedTime = (text, pace = 1) => (400 + String(text).length * LETTER) / pace;

export function createSpeaker({synth, Utterance, setTimer = (run, wait) => setTimeout(run, wait), clearTimer = id => clearTimeout(id), now = () => Date.now()}) {
  // The object is kept while it is being spoken; Safari has lost the events of one nobody held on to.
  let line = null, unlocked = false, disposed = false, cut = -Infinity;

  function finish(result) {
    const done = line;
    if (!done) return;
    clearTimer(done.timer); line = null;
    if (result === 'end') done.onend(); else done.onstop(result);
  }
  const quiet = () => { cut = now(); try { synth.cancel(); } catch { /* Nothing was being said. */ } };

  function start(own) {
    if (line !== own) return;
    const utterance = new Utterance(own.text);
    utterance.lang = own.voice?.lang || 'nb-NO';
    if (own.voice) utterance.voice = own.voice;
    utterance.rate = own.rate;
    own.utterance = utterance; own.asked = now(); own.begun = 0; own.sign = 0; own.heard = 0; own.idle = 0; own.looked = own.spoke = own.asked;
    // Answers that belong to an earlier attempt are not listened to.
    const mine = run => event => { if (line !== own || own.utterance !== utterance) return; if (slept(own)) finish('hidden'); else run(event); };
    utterance.onstart = mine(() => { own.begun ||= now(); own.sign = now(); });
    utterance.onboundary = mine(event => { own.begun ||= now(); own.sign = now(); own.heard = Math.max(own.heard, (event?.charIndex || 0) + (event?.charLength || 0)); });
    utterance.onend = mine(() => finish(whole(own) ? 'end' : 'stopped'));
    utterance.onerror = mine(event => finish(event?.error === 'not-allowed' ? 'blocked' : 'stopped'));
    try { if (synth.paused) synth.resume(); synth.speak(utterance); unlocked = true; } catch { finish('silent'); return; }
    own.timer = setTimer(() => check(own), CHECK);
  }

  /** Woken after a sleep, nobody knows how much was heard. The line is not counted, and nothing starts by itself. */
  const slept = own => now() - own.looked > ASLEEP;

  /** A call or another app can end the speech in the middle and still report an ordinary end. */
  function whole(own, until = now()) {
    if (own.text.length < 30) return true;
    // The words are counted as they are said. Right after `cancel()` Safari can forget to; then the time has to do.
    if (own.heard) return own.heard >= own.text.length * .7;
    return until - (own.begun || own.asked) >= expectedTime(own.text, own.pace) * .5;
  }

  function check(own) {
    if (line !== own) return;
    if (slept(own)) { quiet(); finish('hidden'); return; }
    const time = now(), length = expectedTime(own.text, own.pace);
    own.looked = time;
    if (!own.begun && synth.speaking && !synth.pending && time - own.asked > 800) own.begun = own.sign = time;
    if (!own.begun) {
      if (time - own.asked >= START_WAIT) {
        // Stuck behind something that never ended: clearing the queue helps. Once.
        if (own.retried) { quiet(); finish('silent'); return; }
        own.retried = true; quiet();
        own.timer = setTimer(() => start(own), SETTLE);
        return;
      }
    } else if (!synth.speaking && !synth.pending) {
      // It is over, but nobody said so. Two looks in a row, so a slow event still gets to answer.
      if (++own.idle >= 2) { finish(whole(own, own.spoke + CHECK) ? 'end' : 'stopped'); return; }
    } else {
      own.idle = 0; own.spoke = time;
      if (time - own.begun > length * 2.5 + 4000 && time - own.sign > 4000) { quiet(); finish('stopped'); return; }
    }
    own.timer = setTimer(() => check(own), CHECK);
  }

  return {
    get busy() { return Boolean(line); },
    /** Says one line. The first one in a visit must come straight from a tap, so nothing is waited for then. */
    say(text, {voice = null, rate = 1, pace = 1, onend = () => {}, onstop = () => {}} = {}) {
      if (disposed) return;
      const busy = Boolean(line) || synth.speaking || synth.pending;
      if (line) { clearTimer(line.timer); line = null; }
      const own = {text, voice, rate, pace, onend, onstop, timer: 0, retried: false};
      line = own;
      if (busy) quiet();
      if (unlocked && now() - cut < SETTLE) own.timer = setTimer(() => start(own), SETTLE); else start(own);
    },
    /** Stops without an answer: whoever stops it knows. */
    stop() { if (line) { clearTimer(line.timer); line = null; } quiet(); },
    dispose() { disposed = true; if (line) { clearTimer(line.timer); line = null; } quiet(); }
  };
}
