// The country a journey goes through, drawn as a strip map from the bottom up, like the old route maps that turned the
// road straight and the land around it. Shapes are plain paths with a colour name; Land.svelte gives the names colours
// for each route, in light and dark. Positions come from the route itself, so the drawing is the same every time.
import {seeded} from '../seeded.js';
import {STAGES, STOPS} from './map.js';

export const WIDTH = 360, ROW = 118, HEAD = 104, FOOT = 104;
export const HEIGHT = HEAD + STOPS * ROW + FOOT;
/** Where a row lies on the strip; the start is stop -1. */
export const rowY = stop => HEAD + (STOPS - 1 - stop) * ROW;

const n = value => Math.round(value * 10) / 10;
/** A path written around (0, 0) with its foot on the ground, moved and scaled into place. */
const put = (x, y, s, parts) => parts.map(([fill, d]) => ({fill, d: d.replace(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g, (_, px, py) => `${n(x + px * s)},${n(y + py * s)}`)}));
const box = (x, y, w, h) => `M${x},${y} L${x + w},${y} L${x + w},${y + h} L${x},${y + h}Z`;
const round = (x, y, r) => `M${x - r},${y} C${x - r},${y - r * 1.33} ${x + r},${y - r * 1.33} ${x + r},${y} C${x + r},${y + r * 1.33} ${x - r},${y + r * 1.33} ${x - r},${y}Z`;

const SHAPES = {
  fjell: [['shade', 'M-34,0 L-10,-40 L-2,-32 L10,-50 L38,0Z'], ['light', 'M10,-50 L-1,-33 L4,-29 L9,-34 L15,-27 L21,-31Z'], ['light', 'M-10,-40 L-18,-27 L-12,-29 L-8,-24 L-3,-30Z']],
  ås: [['shade', 'M-44,0 C-30,-18 -14,-22 0,-14 C14,-24 34,-16 46,0Z']],
  dyne: [['shade', 'M-46,0 C-24,-6 -14,-24 2,-24 C16,-24 26,-8 48,0Z'], ['light', 'M2,-24 C-4,-14 -2,-6 -14,0 L-46,0 C-24,-6 -14,-24 2,-24Z']],
  gran: [['shade', 'M0,-34 L9,-18 L5,-18 L13,-4 L-13,-4 L-5,-18 L-9,-18Z'], ['dark', 'M-2,-4 L2,-4 L2,2 L-2,2Z']],
  palme: [['dark', 'M-2,0 C1,-12 0,-20 3,-30 L6,-30 C4,-20 5,-10 2,0Z'], ['shade', 'M4,-30 C-4,-38 -14,-36 -18,-27 C-10,-31 -4,-31 4,-28 C-2,-24 -5,-20 -5,-14 C0,-20 4,-24 6,-28 C10,-24 13,-20 13,-14 C15,-21 13,-26 8,-30 C15,-32 20,-30 24,-25 C22,-35 12,-38 5,-31Z']],
  pagode: [['mark', 'M-16,0 L16,0 L16,-9 L-16,-9Z M-12,-14 L12,-14 L12,-22 L-12,-22Z M-8,-27 L8,-27 L8,-34 L-8,-34Z'], ['dark', 'M-23,-9 C-14,-11 -10,-13 -9,-16 L9,-16 C10,-13 14,-11 23,-9Z M-18,-22 C-11,-24 -8,-26 -7,-29 L7,-29 C8,-26 11,-24 18,-22Z M-13,-34 C-7,-36 -3,-40 0,-48 C3,-40 7,-36 13,-34Z']],
  mur: [['mark', 'M-46,0 L-46,-16 L-40,-16 L-40,-12 L-34,-12 L-34,-16 L-28,-16 L-28,-12 L-22,-12 L-22,-16 L-14,-16 L-14,-34 L-9,-34 L-9,-30 L-3,-30 L-3,-34 L3,-34 L3,-30 L9,-30 L9,-34 L14,-34 L14,-16 L22,-16 L22,-12 L28,-12 L28,-16 L34,-16 L34,-12 L40,-12 L40,-16 L46,-16 L46,0Z'], ['dark', 'M-6,0 L-6,-11 C-6,-19 6,-19 6,-11 L6,0Z']],
  grotter: [['mark', 'M-42,0 L-40,-34 C-26,-44 -8,-38 4,-42 C20,-46 34,-38 42,-32 L44,0Z'], ['dark', `${round(-27, -10, 5)} ${round(-8, -12, 5)} ${round(12, -10, 5)} ${round(31, -12, 5)} ${round(-18, -26, 4)} ${round(2, -28, 4)} ${round(22, -26, 4)}`]],
  kuppel: [['mark', `${box(-20, -20, 40, 20)} M-15,-20 C-17,-36 -6,-38 0,-46 C6,-38 17,-36 15,-20Z ${box(24, -40, 6, 40)} ${box(-30, -40, 6, 40)}`], ['dark', 'M-6,0 L-6,-10 C-6,-16 6,-16 6,-10 L6,0Z M23,-40 L27,-48 L31,-40Z M-31,-40 L-27,-48 L-23,-40Z']],
  søyler: [['mark', `${box(-26, -4, 52, 4)} ${box(-22, -32, 6, 28)} ${box(-10, -32, 6, 28)} ${box(2, -32, 6, 28)} ${box(14, -20, 6, 16)} ${box(-25, -36, 36, 4)}`]],
  tempel: [['mark', `${box(-30, -4, 60, 4)} ${box(-25, -28, 5, 24)} ${box(-14, -28, 5, 24)} ${box(-3, -28, 5, 24)} ${box(8, -28, 5, 24)} ${box(19, -28, 5, 24)} ${box(-28, -32, 56, 4)}`], ['dark', 'M-30,-32 L0,-46 L30,-32Z']],
  pyramide: [['mark', 'M-34,0 L-4,-42 L26,0Z'], ['shade', 'M-4,-42 L8,0 L26,0Z'], ['shade', 'M22,0 L36,-18 L50,0Z']],
  fyr: [['mark', 'M-8,0 L-5,-34 L5,-34 L8,0Z'], ['accent', 'M-7,-12 L-6,-22 L6,-22 L7,-12Z M-7,-34 L7,-34 L5,-44 L-5,-44Z'], ['dark', 'M-7,-44 L0,-51 L7,-44Z'], ['light', 'M9,-42 L34,-50 L34,-34Z']],
  brygge: [['accent', 'M-34,0 L-34,-20 L-26,-29 L-18,-20 L-18,0Z M0,0 L0,-20 L8,-29 L16,-20 L16,0Z'], ['mark', 'M-17,0 L-17,-20 L-9,-29 L-1,-20 L-1,0Z M17,0 L17,-20 L25,-29 L33,-20 L33,0Z'], ['dark', `${box(-28, -14, 4, 5)} ${box(-11, -14, 4, 5)} ${box(6, -14, 4, 5)} ${box(23, -14, 4, 5)}`]],
  dom: [['mark', `${box(-26, -20, 46, 20)} ${box(-32, -32, 12, 32)}`], ['dark', 'M-34,-32 L-26,-50 L-18,-32Z M-20,-20 L-14,-28 L14,-28 L20,-20Z M0,-28 L4,-46 L8,-28Z']],
  rorbu: [['dark', 'M-16,2 L-16,-8 L-13,-8 L-13,2Z M12,2 L12,-8 L15,-8 L15,2Z'], ['accent', 'M-20,-6 L-20,-20 L0,-32 L20,-20 L20,-6Z'], ['light', box(-5, -18, 9, 8)]],
  isflak: [['light', 'M-30,0 L-22,-24 L-14,0Z M-16,0 L-4,-34 L8,0Z M6,0 L16,-26 L26,0Z']],
  klippe: [['shade', 'M-40,0 L-38,-30 L-30,-42 L40,-46 L40,0Z'], ['light', 'M-30,-42 L40,-46 L40,-40 L-31,-36Z']],
  øy: [['ground', 'M-40,0 C-34,-9 -20,-13 -4,-11 C12,-16 30,-10 38,-1 C24,6 -26,7 -40,0Z'], ['shade', 'M-14,-9 C-6,-19 6,-20 14,-10Z']],
  bølge: [['wave', 'M-14,0 C-10,-5 -4,-5 0,0 C4,-5 10,-5 14,0 C10,-2 4,-2 0,3 C-4,-2 -10,-2 -14,0Z']],
  vulkan: [['shade', 'M-44,0 L-12,-38 L-6,-34 L2,-38 L8,-34 L12,-38 L46,0Z'], ['light', 'M-4,-40 C-14,-50 0,-54 -4,-62 C8,-56 4,-50 10,-44Z']],
  kaktus: [['shade', 'M-3,0 L-3,-14 C-3,-18 3,-18 3,-14 L3,0Z']],
  sol: [['light', round(0, -12, 13)]],
  satellitt: [['mark', `${box(-6, -16, 12, 12)}`], ['accent', `${box(-30, -15, 20, 10)} ${box(10, -15, 20, 10)}`]],
  stasjon: [['mark', `${box(-34, -13, 68, 5)} ${box(-7, -20, 14, 18)}`], ['accent', `${box(-34, -30, 10, 15)} ${box(-34, -6, 10, 15)} ${box(24, -30, 10, 15)} ${box(24, -6, 10, 15)}`]],
  teleskop: [['mark', 'M-22,-6 L14,-20 L20,-6 L-16,8Z'], ['accent', `${box(-6, -34, 6, 14)} ${box(4, 2, 6, 14)}`], ['light', 'M14,-20 L24,-27 L22,-15Z']],
  krater: [['shade', 'M-20,0 C-20,-9 20,-9 20,0 C20,8 -20,8 -20,0Z'], ['light', 'M-20,0 C-20,8 20,8 20,0 C16,5 -16,5 -20,0Z']],
  lander: [['mark', 'M-12,-10 L-8,-24 L8,-24 L12,-10Z'], ['accent', box(-13, -11, 26, 6)], ['dark', 'M-13,-6 L-20,2 L-17,2 L-9,-6Z M13,-6 L20,2 L17,2 L9,-6Z']],
  mars: [['mars', round(0, -20, 20)], ['shade', 'M-12,-30 C-4,-34 4,-30 10,-33 C6,-26 -6,-26 -12,-30Z M-14,-14 C-4,-18 6,-12 15,-16 C8,-8 -6,-8 -14,-14Z']],
  jupiter: [['jupiter', round(0, -34, 34)], ['jupiter2', 'M-32,-44 C-12,-40 12,-40 32,-44 L34,-37 C12,-33 -12,-33 -34,-37Z M-33,-26 C-12,-22 12,-22 33,-26 L28,-18 C10,-15 -10,-15 -28,-18Z'], ['mars', 'M8,-29 C8,-32 20,-32 20,-29 C20,-26 8,-26 8,-29Z']],
  saturn: [['jupiter', round(0, -24, 20)], ['light', 'M-38,-14 C-40,-22 34,-46 38,-34 C41,-24 -34,-2 -38,-14 C-30,-10 30,-28 30,-33 C28,-38 -28,-20 -38,-14Z']]
};

const PLACES = {
  silkeveien: [['ås', -1, 60, 1.2], ['pagode', -1, 306, 1.05], ['ås', 0, 300, 1], ['fjell', 1, 312, 1], ['mur', 2, 300, 1], ['grotter', 3, 306, .95], ['mur', 4, 60, .8], ['dyne', 4, 300, 1], ['dyne', 5, 302, 1.2], ['dyne', 6, 60, 1], ['grotter', 6, 306, .8], ['fjell', 7, 312, 1.25], ['fjell', 8, 52, 1.1], ['fjell', 8, 306, 1.3], ['kuppel', 9, 302, 1.1], ['ås', 10, 60, 1], ['kuppel', 10, 306, .9], ['palme', 11, 292, 1.05], ['palme', 11, 324, .8], ['søyler', 12, 302, 1.05], ['palme', 12, 48, .9], ['tempel', 13, 304, .9], ['bølge', 13, 50, 1], ['bølge', 13, 84, .8]],
  norskekysten: [['gran', -1, 318, 1], ['gran', -1, 340, .8], ['bølge', -1, 40, 1], ['fyr', 0, 318, 1], ['bølge', 0, 60, 1], ['ås', 1, 316, .9], ['øy', 2, 44, .8], ['gran', 2, 324, 1], ['brygge', 3, 314, .95], ['klippe', 4, 320, 1], ['bølge', 4, 50, 1.2], ['bølge', 4, 92, .9], ['fjell', 5, 318, .9], ['øy', 6, 44, .9], ['brygge', 6, 318, .8], ['dom', 7, 314, .95], ['øy', 8, 48, 1], ['øy', 8, 90, .5], ['fjell', 8, 322, .9], ['sol', 9, 58, 1.1], ['fjell', 9, 318, 1.1], ['bølge', 10, 48, 1.3], ['fjell', 10, 320, 1.1], ['rorbu', 11, 314, .95], ['fjell', 11, 54, .7], ['isflak', 12, 314, 1], ['bølge', 12, 54, 1], ['klippe', 13, 318, 1.1], ['bølge', 13, 50, 1]],
  middelhavet: [['tempel', -1, 304, 1], ['bølge', -1, 52, 1], ['øy', 0, 312, .8], ['tempel', 1, 308, .8], ['bølge', 1, 60, 1], ['øy', 2, 52, 1], ['søyler', 2, 312, .9], ['øy', 3, 312, .9], ['bølge', 3, 52, 1.1], ['fyr', 4, 314, 1.1], ['pyramide', 5, 300, .95], ['palme', 5, 44, 1], ['dyne', 6, 306, 1], ['søyler', 7, 308, 1.05], ['palme', 7, 48, .9], ['bølge', 8, 56, 1], ['brygge', 8, 314, .85], ['øy', 9, 54, 1], ['tempel', 9, 308, .8], ['tempel', 10, 306, .95], ['bølge', 10, 54, 1], ['vulkan', 11, 306, 1.05], ['bølge', 12, 50, 1], ['brygge', 12, 314, .8], ['kuppel', 13, 306, .9], ['søyler', 13, 54, .8]],
  manen: [['stasjon', 1, 304, .9], ['teleskop', 2, 306, 1], ['satellitt', 3, 58, .9], ['satellitt', 3, 312, .7], ['satellitt', 4, 306, 1], ['lander', 7, 306, 1.1], ['krater', 7, 60, 1.1], ['krater', 8, 300, 1.2], ['krater', 8, 70, .7], ['krater', 9, 306, .9], ['krater', 9, 54, 1.2], ['mars', 10, 306, 1], ['jupiter', 11, 306, 1.02], ['saturn', 12, 304, 1.05]]
};

/** The edge of a coast or a band: a soft line across the strip, or along one side of it. */
function wavy(points) {
  let d = `M${n(points[0][0])},${n(points[0][1])}`;
  for (let i = 1; i < points.length; i++) { const [x0, y0] = points[i - 1], [x1, y1] = points[i]; d += ` Q${n(x0)},${n(y0)} ${n((x0 + x1) / 2)},${n((y0 + y1) / 2)}`; }
  return d + ` L${n(points.at(-1)[0])},${n(points.at(-1)[1])}`;
}
function band(top, random, fill) {
  const points = Array.from({length: 9}, (_, i) => [i * 45, top + (random() - 0.5) * 34]);
  return {fill, d: `${wavy(points)} L${WIDTH},${HEIGHT} L0,${HEIGHT}Z`};
}
/** Land along one side, with fjords and headlands. */
function coast(side, from, to, depth, random, fill, rough = 26) {
  const points = [], edge = side === 'right' ? WIDTH : 0;
  for (let y = from; y <= to; y += 26) points.push([side === 'right' ? WIDTH - depth + (random() - 0.5) * rough * 2 : depth + (random() - 0.5) * rough * 2, y]);
  return {fill, d: `${wavy(points)} L${edge},${to} L${edge},${from}Z`};
}

export function landOf(route) {
  const random = seeded(`land:${route.id}`), shapes = [], firsts = STAGES.map((_, i) => STAGES.slice(0, i + 1).reduce((sum, count) => sum + count, 0));
  // Where one stage gives way to the next: midway between a guardian and the row after it.
  const borders = firsts.slice(0, 2).map(stop => rowY(stop) + ROW / 2);
  if (route.id === 'silkeveien') {
    shapes.push(band(borders[1], random, 'ground2'), band(borders[0], random, 'ground1'));
    shapes.push(coast('left', 0, rowY(12) + 20, 74, random, 'sea', 14));
  } else if (route.id === 'norskekysten') {
    shapes.push(coast('right', 0, HEIGHT, 66, random, 'ground', 24), coast('right', 0, borders[1], 58, random, 'ground3', 20));
  } else if (route.id === 'middelhavet') {
    shapes.push(coast('right', borders[0] - 30, HEIGHT, 62, random, 'ground', 26), coast('right', borders[1] - 40, borders[0] - 60, 76, random, 'ground2', 16), coast('right', 0, borders[1] - 70, 66, random, 'ground', 20), coast('left', rowY(8), rowY(4), 40, random, 'ground2', 16));
  } else {
    for (let i = 0; i < 150; i++) { const x = random() * WIDTH, y = random() * (HEIGHT - 220), r = random() < 0.12 ? 1.6 : 0.8; shapes.push({fill: 'star', d: `M${n(x - r)},${n(y)} L${n(x)},${n(y - r)} L${n(x + r)},${n(y)} L${n(x)},${n(y + r)}Z`}); }
    // The Earth below, the Moon as ground halfway, and the edge of the solar wind at the top.
    shapes.push({fill: 'air', d: `M0,${HEIGHT - 118} Q${WIDTH / 2},${HEIGHT - 200} ${WIDTH},${HEIGHT - 118} L${WIDTH},${HEIGHT} L0,${HEIGHT}Z`}, {fill: 'sea', d: `M0,${HEIGHT - 84} Q${WIDTH / 2},${HEIGHT - 164} ${WIDTH},${HEIGHT - 84} L${WIDTH},${HEIGHT} L0,${HEIGHT}Z`}, {fill: 'ground', d: `M60,${HEIGHT - 116} C110,${HEIGHT - 140} 170,${HEIGHT - 128} 196,${HEIGHT - 118} C220,${HEIGHT - 96} 180,${HEIGHT - 74} 150,${HEIGHT - 60} C120,${HEIGHT - 48} 70,${HEIGHT - 70} 60,${HEIGHT - 116}Z M250,${HEIGHT - 110} C290,${HEIGHT - 112} 330,${HEIGHT - 86} 340,${HEIGHT - 56} C310,${HEIGHT - 40} 262,${HEIGHT - 70} 250,${HEIGHT - 110}Z`});
    const low = rowY(7) + 66, high = rowY(9) - 70;
    shapes.push({fill: 'moon', d: `M-60,${low} Q${WIDTH / 2},${low + 60} ${WIDTH + 60},${low} L${WIDTH + 60},${high} Q${WIDTH / 2},${high - 60} -60,${high}Z`});
    shapes.push({fill: 'glow', d: `M0,${rowY(13) - 20} Q${WIDTH / 2},${rowY(13) - 96} ${WIDTH},${rowY(13) - 20} L${WIDTH},${rowY(13) - 8} Q${WIDTH / 2},${rowY(13) - 84} 0,${rowY(13) - 8}Z`});
  }
  for (const [name, stop, x, scale] of PLACES[route.id] || []) shapes.push(...put(x, rowY(stop) - 28, scale, SHAPES[name]));
  // The polar circle is a real line on this route, so it is drawn.
  const lines = route.id === 'norskekysten' ? [{d: `M0,${rowY(9) + 30} L${WIDTH},${rowY(9) + 30}`}] : [];
  return {shapes, lines};
}

/** The way between two stops. */
export const pathBetween = ([x0, y0], [x1, y1]) => `M${n(x0)},${n(y0)} C${n(x0)},${n(y0 - (y0 - y1) * 0.5)} ${n(x1)},${n(y1 + (y0 - y1) * 0.5)} ${n(x1)},${n(y1)}`;
export const START_X = WIDTH / 2;
export const stopPoint = (run, stop, at) => stop < 0 ? [START_X, rowY(-1)] : [run.map[stop][at].x, rowY(stop)];
