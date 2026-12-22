// How near a wrong guess is: the subject, the time and the place. Each is left out when Atlas does not know it for both.
const RADIUS = 6371, RAD = Math.PI / 180;
const DIRECTIONS = ['nord', 'nordøst', 'øst', 'sørøst', 'sør', 'sørvest', 'vest', 'nordvest'];

export function kilometres(a, b) {
  const lat = (b.lat - a.lat) * RAD, lon = (b.lon - a.lon) * RAD;
  const h = Math.sin(lat / 2) ** 2 + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin(lon / 2) ** 2;
  return 2 * RADIUS * Math.asin(Math.min(1, Math.sqrt(h)));
}
/** The way to set off from `a` to reach `b` by the shortest path. */
export function direction(a, b) {
  const lon = (b.lon - a.lon) * RAD, y = Math.sin(lon) * Math.cos(b.lat * RAD), x = Math.cos(a.lat * RAD) * Math.sin(b.lat * RAD) - Math.sin(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.cos(lon);
  return DIRECTIONS[Math.round(((Math.atan2(y, x) / RAD + 360) % 360) / 45) % 8];
}
const spaced = value => String(value).replace(/\B(?=(\d{3})+$)/g, ' ');

/** Countries, their neighbours and the parts of the world they lie in, taken from the package. */
export function createAtlas(data) {
  const byId = new Map((data?.entities || []).map(entity => [entity.id, entity])), beside = new Set(), above = new Map();
  for (const relation of data?.relationships || []) {
    if (relation.type === 'borders') { beside.add(`${relation.from}|${relation.to}`); beside.add(`${relation.to}|${relation.from}`); }
    if (['in-region', 'located-in', 'part-of'].includes(relation.type) && byId.get(relation.to)?.type === 'region') above.set(relation.from, [...(above.get(relation.from) || []), relation.to]);
  }
  const regions = id => { const found = new Set(byId.get(id)?.type === 'region' ? [id] : []), queue = [id]; while (queue.length) for (const up of above.get(queue.shift()) || []) if (!found.has(up) && up !== 'world') { found.add(up); queue.push(up); } return found; };
  return {point: id => byId.get(id)?.geo || null, neighbours: (a, b) => beside.has(`${a}|${b}`), regions, has: id => byId.has(id)};
}

function timeOf(guess, answer) {
  if (!guess.years || !answer.years) return null;
  const [from, to] = guess.years, [start, end] = answer.years;
  if (start <= to && from <= end) return {key: 'tid', level: 2, text: 'Omtrent samme tid'};
  const later = start > to, gap = later ? start - to : from - end, way = later ? 'senere' : 'tidligere';
  return {key: 'tid', level: gap <= 100 ? 1 : 0, way, text: gap <= 100 ? `Svaret er litt ${way}` : gap <= 500 ? `Svaret er noen hundre år ${way}` : `Svaret er mye ${way}`};
}
function placeOf(guess, answer, atlas) {
  if (!guess.place || !answer.place || !atlas.has(guess.place) || !atlas.has(answer.place)) return null;
  if (guess.place === answer.place) return {key: 'sted', level: 2, text: atlas.point(answer.place) ? 'Samme land' : 'Samme del av verden'};
  const from = atlas.point(guess.place), to = atlas.point(answer.place);
  if (from && to) {
    if (atlas.neighbours(guess.place, answer.place)) return {key: 'sted', level: 1, text: `Naboland, mot ${direction(from, to)}`};
    const far = kilometres(from, to), rounded = far < 1000 ? Math.max(100, Math.round(far / 100) * 100) : Math.round(far / 500) * 500;
    return {key: 'sted', level: far < 1500 ? 1 : 0, text: `Omtrent ${spaced(rounded)} km mot ${direction(from, to)}`};
  }
  const mine = atlas.regions(guess.place), theirs = atlas.regions(answer.place), shared = [...mine].some(id => theirs.has(id));
  return {key: 'sted', level: shared ? 1 : 0, text: shared ? 'Samme del av verden' : 'En annen del av verden'};
}

/** [{key, level, text}] with level 2 for a match, 1 for close and 0 for far. */
export function nearness(guess, answer, atlas) {
  const shared = guess.fields.some(field => answer.fields.includes(field));
  return [guess.fields.length ? {key: 'fag', level: shared ? 2 : 0, text: shared ? 'Samme fag' : 'Et annet fag'} : null, timeOf(guess, answer), placeOf(guess, answer, atlas)].filter(Boolean);
}
