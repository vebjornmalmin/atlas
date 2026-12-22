// The sounds of the chests, made on the spot with Web Audio. Short, soft and off whenever the setting says so.
// The iPhone's silent switch wins: the page asks for the «ambient» category, which also leaves music playing.
const NOTES = {vanlig: [523.25], sjelden: [523.25, 659.25], epos: [440, 554.37, 659.25, 880], legende: [392, 493.88, 587.33, 783.99, 987.77, 1174.66]};

/** Sounds for one part of the app: `make({tone, hiss})` gives the sounds by name. Games use this too. */
export function createPlayer(make, {enabled = () => true, createContext = () => { const Ctor = globalThis.AudioContext || globalThis.webkitAudioContext; return Ctor ? new Ctor() : null; }} = {}) {
  let ctx = null, out = null, noise = null, before = null;
  const session = globalThis.navigator?.audioSession;

  function ready() {
    if (!enabled()) return false;
    try {
      if (!ctx) {
        if (session) { before = session.type; session.type = 'ambient'; }
        ctx = createContext();
        if (!ctx) return false;
        out = ctx.createGain(); out.gain.value = 0.32; out.connect(ctx.destination);
        noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.5), ctx.sampleRate);
        const data = noise.getChannelData(0); for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      }
      if (ctx.state !== 'running') Promise.resolve(ctx.resume()).catch(() => {});
      return true;
    } catch { return false; }
  }
  function tone(frequency, {delay = 0, length = 0.5, gain = 0.2, type = 'sine', to = 0} = {}) {
    const at = ctx.currentTime + delay, osc = ctx.createOscillator(), env = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(frequency, at); if (to) osc.frequency.exponentialRampToValueAtTime(to, at + length);
    env.gain.setValueAtTime(0.0001, at); env.gain.exponentialRampToValueAtTime(gain, at + 0.012); env.gain.exponentialRampToValueAtTime(0.0001, at + length);
    osc.connect(env); env.connect(out); osc.start(at); osc.stop(at + length + 0.02);
  }
  function hiss({delay = 0, length = 0.12, gain = 0.2, from = 900, to = from, q = 1}) {
    const at = ctx.currentTime + delay, source = ctx.createBufferSource(), band = ctx.createBiquadFilter(), env = ctx.createGain();
    source.buffer = noise; band.type = 'bandpass'; band.Q.value = q; band.frequency.setValueAtTime(from, at); band.frequency.exponentialRampToValueAtTime(to, at + length);
    env.gain.setValueAtTime(gain, at); env.gain.exponentialRampToValueAtTime(0.0001, at + length);
    source.connect(band); band.connect(env); env.connect(out); source.start(at); source.stop(at + length + 0.02);
  }
  const play = make({tone, hiss});
  return {
    /** Call from a tap, so iOS lets the sound start. */
    wake: () => ready(),
    play: (name, value) => { if (ready()) try { play[name]?.(value); } catch { /* Sound is decoration; the chest opens without it. */ } },
    dispose() { const closing = ctx; ctx = null; if (session && before !== null) try { session.type = before; } catch { /* Not every Safari lets it be set back. */ } if (closing?.close) setTimeout(() => Promise.resolve(closing.close()).catch(() => {}), 400); }
  };
}

export const createSounds = options => createPlayer(({tone, hiss}) => ({
  rattle() { for (const [delay, gain] of [[0, .3], [.09, .2], [.34, .36], [.42, .24], [.66, .45], [.73, .32], [.8, .25]]) { hiss({delay, gain, from: 420, length: .07, q: 2}); tone(110, {delay, length: .08, gain: gain * .4, type: 'triangle', to: 70}); } },
  open() { tone(180, {length: .16, gain: .4, type: 'triangle', to: 80}); hiss({length: .5, gain: .3, from: 500, to: 4200, q: .8}); [523.25, 659.25, 783.99, 1046.5].forEach((note, i) => tone(note, {delay: .12 + i * .06, length: 1.3, gain: .13})); },
  deal() { hiss({length: .07, gain: .16, from: 2600, to: 1400}); },
  flip() { hiss({length: .11, gain: .22, from: 1500, to: 3400}); },
  reveal(rarity) { (NOTES[rarity] || NOTES.vanlig).forEach((note, i) => { tone(note, {delay: i * .075, length: rarity === 'legende' ? 1.8 : .9, gain: .16}); if (rarity === 'legende' || rarity === 'epos') tone(note * 2, {delay: i * .075 + .02, length: .7, gain: .05, type: 'triangle'}); }); }
}), options);
