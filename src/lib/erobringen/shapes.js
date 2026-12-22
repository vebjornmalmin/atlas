// The board as shapes, made from the open world map Atlas already has. The map file is a flat grid of degrees; here it is
// drawn in Miller's projection, which gives small lands in the north room enough to be tapped without blowing up Greenland
// the way Mercator does. The countries of a land become one shape, with the borders between them drawn thin.
import {LANDS, REGIONS, CROSSINGS, landsIn} from './lands.js';

export const WIDTH = 720;
const SCALE = 360 / Math.PI, TOP = 83.6, BOTTOM = -56;
const miller = lat => 1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * lat * Math.PI / 180)) * SCALE;
export const HEIGHT = Math.round(miller(TOP) - miller(BOTTOM));
/** Degrees east and north to a point on the board. */
export const project = (lon, lat) => [(lon + 180) * 2, miller(TOP) - miller(lat)];

const ringsOf = path => String(path).split(/(?=M)/).map(piece => { const n = piece.match(/-?\d+(?:\.\d+)?/g)?.map(Number) || []; return Array.from({length: Math.floor(n.length / 2)}, (_, i) => [n[i * 2], n[i * 2 + 1]]); }).filter(ring => ring.length > 2);
const placed = ([x, y]) => project(x / 2 - 180, 85 - y / 2);
const line = points => points.map((point, i) => { const [x, y] = placed(point); return `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`; }).join('');

/** How far a point is from the nearest edge of some rings. */
function near([x, y], rings, reach) {
  for (const ring of rings) for (let i = 0; i < ring.length; i++) {
    const [ax, ay] = ring[i], [bx, by] = ring[(i + 1) % ring.length], dx = bx - ax, dy = by - ay;
    const at = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    if (Math.hypot(x - ax - dx * at, y - ay - dy * at) < reach) return true;
  }
  return false;
}
// French Guiana is drawn as a part of France in the map file. On the board it lies with its neighbours.
const american = ring => ring.every(([x, y]) => x < 280 && y > 140);

/** {lands: {id: {fill, inner, outline, at, box}}, rest, ways, regions}: everything the board draws, worked out once. */
export function makeBoard(world) {
  const rings = new Map(world.regions.map(region => [region.id, ringsOf(region.path)]));
  const france = rings.get('fra') || [];
  rings.set('guf', france.filter(american));
  rings.set('fra', france.filter(ring => !american(ring)));
  const lands = {}, used = new Set();
  for (const land of LANDS) {
    const own = land.countries.map(code => { used.add(code); return rings.get(code) || []; });
    let inner = '', outline = '';
    for (const [index, country] of own.entries()) {
      const others = own.filter((_, other) => other !== index).flat();
      for (const ring of country) {
        if (!others.length) { outline += `${line(ring)}Z`; continue; }
        const touching = ring.map(point => near(point, others, 0.3));
        let part = [ring[0]], kind = null;
        const close = () => { if (part.length > 1) { if (kind) inner += line(part); else outline += line(part); } };
        for (let i = 0; i < ring.length; i++) {
          const next = (i + 1) % ring.length, shared = touching[i] && touching[next] && near([(ring[i][0] + ring[next][0]) / 2, (ring[i][1] + ring[next][1]) / 2], others, 0.3);
          if (kind !== null && shared !== kind) { close(); part = [ring[i]]; }
          kind = shared;
          part.push(ring[next]);
        }
        close();
      }
    }
    const points = own.flat().flat().map(placed), xs = points.map(point => point[0]), ys = points.map(point => point[1]);
    lands[land.id] = {fill: own.flat().map(ring => `${line(ring)}Z`).join(''), inner, outline, at: project(...land.at), box: [Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)]};
  }
  const rest = world.regions.filter(region => !used.has(region.id)).flatMap(region => rings.get(region.id)).map(ring => `${line(ring)}Z`).join('');
  return {lands, rest, ways: CROSSINGS.map(({a, b, from, to}) => ({a, b, d: bend(project(...from), project(...to))})), regions: Object.fromEntries(REGIONS.map(region => [region.id, frame(landsIn(region.id).map(land => lands[land.id].at))]))};
}
/** A line from one point to another, bent a little. `stop` ends it that much before the last point, so an arrow does not cover it. */
export function bend([ax, ay], [bx, by], stop = 0) {
  const length = Math.hypot(bx - ax, by - ay) || 1, x = bx - (bx - ax) / length * stop, y = by - (by - ay) / length * stop, dx = x - ax, dy = y - ay;
  return `M${ax.toFixed(1)},${ay.toFixed(1)}Q${((ax + x) / 2 + dy * 0.12).toFixed(1)},${((ay + y) / 2 - dx * 0.12).toFixed(1)} ${x.toFixed(1)},${y.toFixed(1)}`;
}
/** A view that holds some points, with air around them. */
export function frame(points, pad = 24, least = 130) {
  const xs = points.map(point => point[0]), ys = points.map(point => point[1]);
  const w = Math.max(least, Math.max(...xs) - Math.min(...xs) + pad * 2), h = Math.max(least * 0.8, Math.max(...ys) - Math.min(...ys) + pad * 2);
  return [(Math.min(...xs) + Math.max(...xs)) / 2 - w / 2, (Math.min(...ys) + Math.max(...ys)) / 2 - h / 2, w, h];
}
