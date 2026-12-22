// Which voice reads. Safari on iPhone lists the voices the system lends to web pages, and says `default` about all of them,
// so the choice has to be made from the language and the name. Atlas never reads with a voice from another language.
const NORWEGIAN = /^(nb|no|nn)([-_]|$)/i;
const QUALITY = [[/premium/i, 4], [/enhanced|forbedret/i, 3], [/super-?compact/i, 1], [/compact/i, 2]];
const quality = voice => QUALITY.find(([form]) => form.test(`${voice.voiceURI} ${voice.name}`))?.[1] ?? 2;
const language = voice => /^(nb|no)/i.test(voice.lang) ? 0 : 1;

/** The Norwegian voices, best first, each only once. Some are listed twice under one name. */
export function norwegianVoices(voices) {
  const found = [...(voices || [])].filter(voice => NORWEGIAN.test(voice?.lang || '')).sort((a, b) => language(a) - language(b) || quality(b) - quality(a) || Number(b.localService) - Number(a.localService) || String(a.name).localeCompare(String(b.name)));
  const seen = new Set();
  return found.filter(voice => { const key = `${voice.name}|${quality(voice)}`; if (seen.has(key)) return false; seen.add(key); return true; });
}
/** The chosen one if it still is on the phone, and otherwise the best. Null when there is none. */
export function chooseVoice(voices, wanted = '') {
  const own = norwegianVoices(voices);
  return own.find(voice => voice.voiceURI === wanted) || own[0] || null;
}
export const voiceLabel = voice => { const grade = quality(voice), name = String(voice.name).replace(/\s*\((?:Enhanced|Premium|Forbedret)\)/i, ''); return `${name}${grade >= 3 ? grade === 4 ? ' (fineste)' : ' (forbedret)' : ''}`; };

/** The list can be empty at first and come a little later. Resolves to it, or to an empty one after `wait`. */
export function loadVoices(synth, {wait = 2500, setTimer = (run, time) => setTimeout(run, time), clearTimer = id => clearTimeout(id)} = {}) {
  return new Promise(resolve => {
    const ready = () => { const voices = synth?.getVoices?.() || []; return norwegianVoices(voices).length ? voices : null; };
    const now = ready();
    if (now || !synth) { resolve(now || []); return; }
    const timers = [];
    const settle = () => { timers.forEach(clearTimer); synth.removeEventListener?.('voiceschanged', look); resolve(synth.getVoices() || []); };
    const look = () => { if (ready()) settle(); };
    synth.addEventListener?.('voiceschanged', look);
    // The event does not always come, so it is looked for as well.
    for (const time of [250, 700, 1500]) timers.push(setTimer(look, time));
    timers.push(setTimer(settle, wait));
  });
}
