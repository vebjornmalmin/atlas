<script>
  // Where the route really goes: the places at their own coordinates on the open world map. In space there is no such
  // map, so the route is drawn as a line outwards, and the text says that it is not to scale.
  import {placeAt} from './routes.js';
  let {route, maps = [], stops = 0, names = false, draw = false, label = '', ratio = 1.55} = $props();
  let world = $derived(maps.find(map => map.id === 'world'));
  let points = $derived([route.start, ...route.places].map(place => route.space ? [place.at[0] * 3.6, place.at[1] * 2] : [(place.at[0] + 180) * 2, (85 - place.at[1]) * 2]));
  // Degrees of longitude are narrower than degrees of latitude this far north; without this the land would look flattened.
  let squeeze = $derived(route.space ? 1 : Math.cos([route.start, ...route.places].reduce((sum, place) => sum + place.at[1], 0) / (route.places.length + 1) * Math.PI / 180));
  let drawn = $derived(points.map(([x, y]) => [x * squeeze, y]));
  let box = $derived.by(() => {
    if (route.space) return [0, 0, 360, 200];
    const xs = drawn.map(point => point[0]), ys = drawn.map(point => point[1]);
    let x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x, h = Math.max(...ys) - y;
    // Wide enough to recognise the coasts around the route, and always the same shape on the screen.
    const pad = Math.max(w, h) * 0.12;
    w += pad * 2; h += pad * 2; x -= pad; y -= pad;
    if (w / h < ratio) { x -= (h * ratio - w) / 2; w = h * ratio; } else { y -= (w / ratio - h) / 2; h = w / ratio; }
    return [x, y, w, h];
  });
  let unit = $derived(box[2] / 360);
  let nearby = $derived(route.space || !world ? [] : world.regions.filter(region => { const numbers = region.path.match(/-?\d+(?:\.\d+)?/g)?.map(Number) || []; let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity; for (let i = 0; i + 1 < numbers.length; i += 2) { const x = numbers[i] * squeeze, y = numbers[i + 1]; if (x < left) left = x; if (x > right) right = x; if (y < top) top = y; if (y > bottom) bottom = y; } return right > box[0] && left < box[0] + box[2] && bottom > box[1] && top < box[1] + box[3]; }));
  const line = list => list.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(2)},${y.toFixed(2)}`).join('');
  let here = $derived(drawn[Math.min(stops, drawn.length - 1)]);
  let text = $derived(label || `Kart over ruten fra ${route.from} til ${route.to}. ${stops ? `Du er kommet til ${placeAt(route, stops).name}.` : ''}`);
</script>

<svg class="route" class:space={route.space} viewBox={box.map(value => value.toFixed(2)).join(' ')} role="img" aria-label={text} style:--u={unit}>
  <rect class="water" x={box[0]} y={box[1]} width={box[2]} height={box[3]} />
  <g transform="scale({squeeze} 1)">{#each nearby as region (region.id)}<path class="country" d={region.path} fill-rule="evenodd" />{/each}</g>
  {#if route.space}<circle class="earth" cx="-34" cy="128" r="58" /><circle class="moon" cx="184" cy="106" r="22" /><circle class="mars" cx="230" cy="88" r="7" /><circle class="jupiter" cx="270" cy="112" r="15" /><ellipse class="ring" cx="310" cy="72" rx="20" ry="6" /><circle class="jupiter" cx="310" cy="72" r="10" /><path class="edge" d="M338-10Q362 100 338 210" />{/if}
  <path class="way" d={line(drawn)} />
  {#if stops}<path class="gone" class:draw pathLength="1" d={line(drawn.slice(0, stops + 1))} />{/if}
  {#each drawn as [x, y], i}<circle class="stop" class:passed={i <= stops} cx={x} cy={y} r={unit * (i === 0 || i === drawn.length - 1 ? 4.2 : 2.8)} />{/each}
  {#if here && stops}<circle class="here" cx={here[0]} cy={here[1]} r={unit * 6.5} />{/if}
  {#if names}{#each [[0, route.start.name], [drawn.length - 1, route.places.at(-1).name]] as [i, name]}{@const x = drawn[i][0]}{@const right = x > box[0] + box[2] * .6}<text x={x + (right ? -9 : 9) * unit} y={drawn[i][1] + (route.space ? i ? 26 : 20 : 4) * unit} text-anchor={right ? 'end' : 'start'} font-size={12.5 * unit}>{name}</text>{/each}{/if}
</svg>

<style>
  .route{display:block;width:100%;height:auto;border-radius:var(--r-m);border:1px solid var(--line);background:var(--surface-2)}
  .water{fill:light-dark(#cfe0e2,#1b2c33)}
  .country{fill:light-dark(#f4ecd6,#37402f);stroke:light-dark(#c9bd9d,#55604b);stroke-width:calc(var(--u)*.7);vector-effect:none}
  .space .water{fill:light-dark(#2a2b4d,#14152a)}
  .earth{fill:light-dark(#4c86b8,#1f3f5c)}
  .moon{fill:light-dark(#bab7c2,#4f4d5b)}
  .mars{fill:#d9714a}.jupiter{fill:light-dark(#e2c096,#a88c68)}.ring{fill:none;stroke:#cfc6b0;stroke-width:2.5}.edge{fill:none;stroke:#e6b95c;stroke-width:3;opacity:.6}
  .way,.gone{fill:none;stroke-linejoin:round;stroke-linecap:round}
  .way{stroke:light-dark(#8a6f45,#a8946c);stroke-width:calc(var(--u)*1.8);stroke-dasharray:calc(var(--u)*3) calc(var(--u)*4)}
  .space .way{stroke:#a7a4bf}
  .gone{stroke:light-dark(#c4472f,#ef7b5d);stroke-width:calc(var(--u)*3.2)}
  .stop{fill:light-dark(#fffaf0,#20261f);stroke:light-dark(#8a6f45,#a8946c);stroke-width:calc(var(--u)*1.4)}
  .stop.passed{fill:light-dark(#c4472f,#ef7b5d);stroke:light-dark(#fffaf0,#20261f)}
  .here{fill:none;stroke:light-dark(#c4472f,#ef7b5d);stroke-width:calc(var(--u)*2)}
  text{fill:var(--ink);font-weight:700;paint-order:stroke;stroke:light-dark(#fbf5e6,#1b2119);stroke-width:calc(var(--u)*3.4);stroke-linejoin:round}
  .space text{fill:#fdf6d8;stroke:#1c1d36}
  :global([data-look="fun"]) .route{border:2px solid var(--edge)}
  :global([data-look="boring"]) .route .water{fill:var(--surface)}
  :global([data-look="boring"]) .route .country{fill:var(--surface-2);stroke:var(--line-strong)}
  :global([data-look="boring"]) .route :is(.earth,.moon,.mars,.jupiter){fill:var(--line)}
  :global([data-look="boring"]) .route :is(.ring,.edge){stroke:var(--line-strong)}
  :global([data-look="boring"]) .route :is(.way,.stop){stroke:var(--line-strong)}
  :global([data-look="boring"]) .route :is(.gone,.here){stroke:var(--ink)}
  :global([data-look="boring"]) .route .stop.passed{fill:var(--ink)}
  :global([data-look="boring"]) .route text{fill:var(--ink);stroke:var(--surface)}
  @media(prefers-reduced-motion:no-preference){.gone.draw{stroke-dasharray:1;animation:x-draw 1.6s .2s both ease-in-out}@keyframes x-draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}}
</style>
