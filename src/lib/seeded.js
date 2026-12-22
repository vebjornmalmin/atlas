// Chance from a name: the same text always gives the same numbers. Chests and games use it, so what is drawn
// can be worked out again after a restart, and a test can follow every step.
function hash(text) {
  let value = 2166136261;
  for (let i = 0; i < text.length; i++) { value ^= text.charCodeAt(i); value = Math.imul(value, 16777619); }
  return value >>> 0;
}
/** Numbers in [0, 1) that depend only on the text. */
export function seeded(text) {
  let state = hash(String(text));
  return () => {
    state = (state + 0x6D2B79F5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** One of the items, where `weight` says how much each one counts. */
export function weighted(items, weight, random) {
  const total = items.reduce((sum, item) => sum + weight(item), 0);
  let at = random() * total;
  for (const item of items) { at -= weight(item); if (at < 0) return item; }
  return items.at(-1);
}
export function shuffled(list, random) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}
