<script module>
  import {makeBoard} from './shapes.js';
  // The shapes are the same in every game, so they are worked out once.
  const made = new WeakMap();
  export const boardOf = world => { if (!made.has(world)) made.set(world, makeBoard(world)); return made.get(world); };
</script>

<script>
  // The board: the lands with their owners, the badges that stand on them, and the ways over water. A tap on a land, or
  // near its badge, picks it. The badges keep their size on the screen however far the map is zoomed.
  import PanZoomMap from '../PanZoomMap.svelte';
  import {LANDS, landById, shortName} from './lands.js';
  import {AGAIN, CRATE, MARKS} from './sides.js';
  import {HEIGHT, WIDTH, bend, frame} from './shapes.js';
  let {world, board, look = 'fun', reach = [], picked = '', from = '', plans = [], crates = [], waiting = [], arrow = null, offered = false, still = false, view = $bindable(null), start = null, label = 'Verdenskart', onpick} = $props();
  let shapes = $derived(boardOf(world)), unit = $state(0.4), map = $state();
  let size = $derived(Math.min(unit, 0.85)), near = $derived(unit < 1.25);
  let open = $derived(new Set(reach));
  const owner = id => board[id][0], held = id => board[id][1];
  // Names where there is room: always on what can be chosen, and on the rest when the map is close.
  const named = id => near && (id === picked || unit < 0.5 || unit < 0.7 && (open.has(id) || owner(id) === 'du'));
  const points = id => shapes.lands[id].at;
  let ends = $derived(arrow || (from && picked ? {from, to: picked} : null));
  let line = $derived(ends ? bend(points(ends.from), points(ends.to), size * 24) : '');
  let head = $derived.by(() => {
    if (!ends) return '';
    const [ax, ay] = points(ends.from), [bx, by] = points(ends.to), way = Math.atan2(by - ay, bx - ax), turn = way + 0.23;
    return `translate(${bx - Math.cos(way) * size * 27} ${by - Math.sin(way) * size * 27}) rotate(${turn * 180 / Math.PI}) scale(${size})`;
  });
  function tap({region, point}) {
    if (region) return onpick?.(region);
    const [closest] = LANDS.map(land => ({id: land.id, far: Math.hypot(points(land.id)[0] - point.x, points(land.id)[1] - point.y) / unit})).sort((a, b) => a.far - b.far);
    onpick?.(closest.far < 36 ? closest.id : '');
  }
  export function show(ids, options = {}) { map?.flyTo(frame(ids.map(points), options.pad, options.least), options.duration ?? 550); }
  /** How far apart two badges stand on the board. */
  export const apart = (a, b) => Math.hypot(points(a)[0] - points(b)[0], points(a)[1] - points(b)[1]);
</script>

<div class="e-board" class:plain={look === 'boring'} class:still>
  <PanZoomMap bind:this={map} base={[0, 0, WIDTH, HEIGHT]} initial={start ? frame(start.map(points), 34, 150) : null} bind:view bind:unit maxZoom={14} controls={!still} {label} className="e-map" onTap={tap}>
    <defs>
      {#each [['karavanen', 'M0 8 8 0'], ['observatoriet', 'M4 3v2M3 4h2'], ['trykkeriet', 'M0 0 8 8M0 8 8 0']] as [side, d]}<pattern id="e-{side}" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="scale({unit})"><rect class="ground" width="8" height="8" /><path class="stripe" {d} /></pattern>{/each}
    </defs>
    <path class="rest" d={shapes.rest} />
    {#each LANDS as land (land.id)}
      {@const shape = shapes.lands[land.id]}
      <path class="land" data-region={land.id} data-side={owner(land.id)} class:offered={offered && open.has(land.id)} d={shape.fill} style:fill={look === 'boring' && owner(land.id) && owner(land.id) !== 'du' ? `url(#e-${owner(land.id)})` : null} />
      <path class="inner" d={shape.inner} />
    {/each}
    {#each LANDS as land (land.id)}<path class="edge" class:open={open.has(land.id)} d={shapes.lands[land.id].outline} />{/each}
    {#each shapes.ways as way}<path class="way" d={way.d} />{/each}
    {#if picked}<path class="edge chosen" d={shapes.lands[picked].outline} />{/if}
    {#if line}<path class="arrow" d={line} /><path class="tip" d="M0-7 12 0 0 7Z" transform={head} />{/if}
    {#each LANDS as land (land.id)}
      {@const [x, y] = points(land.id)}{@const side = owner(land.id)}
      <g class="badge" data-region={land.id} data-side={side} class:open={open.has(land.id)} transform="translate({x} {y}) scale({size})">
        {#if side || !crates.includes(land.id)}<path class="mark" d={MARKS[side]} />{:else}<path class="crate" d={CRATE} transform="scale(1.35)" />{/if}
        {#if side && near}<text class="count" y="5.5">{held(land.id)}</text>{/if}
        {#if near && waiting.includes(land.id)}<g transform="translate(-17 -15)"><circle class="again" r="9" /><path class="turn" d={AGAIN} /></g>{/if}
        {#if near}{#each plans.filter(plan => plan.to === land.id) as plan, i (plan.side)}<path class="plan" data-side={plan.side} d={MARKS[plan.side]} transform="translate({18 + i * 14} -16) scale(.48)" />{/each}{/if}
      </g>
    {/each}
    <!-- The names lie on top, so a badge beside never hides one. -->
    {#each LANDS.filter(land => named(land.id)) as land (land.id)}{@const [x, y] = points(land.id)}<text class="name" class:strong={land.id === picked} transform="translate({x} {y}) scale({size})" y={owner(land.id) ? 29 : crates.includes(land.id) ? 26 : 20}>{shortName(landById(land.id))}</text>{/each}
  </PanZoomMap>
</div>

<style>
  .e-board{position:relative;flex:1;min-height:0;background:light-dark(#cfe0e2,#17272d)}
  .e-board :global(.e-map.pz-map){position:absolute;inset:0;height:auto;margin:0;border-width:0;border-radius:0;background:transparent;box-shadow:none}
  .e-board :global(.pz-controls){right:8px;bottom:8px}
  .land,.rest,.inner,.edge,.way,.arrow,.tip,.mark,.crate,.plan,.turn,.stripe{vector-effect:non-scaling-stroke}
  .land.land{fill:var(--e-free);stroke:none;transition:fill .45s}
  .rest.rest{fill:light-dark(#d9d2bf,#2a332f);stroke:none}
  .land.land[data-side="du"]{fill:var(--e-du)}.land.land[data-side="karavanen"]{fill:var(--e-karavanen)}.land.land[data-side="observatoriet"]{fill:var(--e-observatoriet)}.land.land[data-side="trykkeriet"]{fill:var(--e-trykkeriet)}
  .land.land.offered{fill:light-dark(#f4ba3e,#a87a1c)}
  .inner.inner{fill:none;stroke:light-dark(#ffffff80,#00000059);stroke-width:.8;pointer-events:none}
  .edge.edge{fill:none;stroke:light-dark(#3b332a99,#0c1114);stroke-width:1.1;pointer-events:none}
  .edge.edge.open{stroke:light-dark(#2a2118,#f7e9c4);stroke-width:2}
  .edge.edge.chosen{stroke:light-dark(#1a1410,#fff6da);stroke-width:4}
  .way.way{fill:none;stroke:light-dark(#4b6b73,#7fa3ad);stroke-width:1.6;stroke-dasharray:3 4;stroke-linecap:round;pointer-events:none}
  .arrow.arrow{fill:none;stroke:light-dark(#1a1410,#fff6da);stroke-width:3;stroke-linecap:round;pointer-events:none}
  .tip.tip{fill:light-dark(#1a1410,#fff6da);stroke:none;pointer-events:none}
  .badge{cursor:pointer}
  .mark.mark,.plan.plan{stroke:light-dark(#2a2118,#0b0d0f);stroke-width:1.6}
  .badge[data-side=""] .mark.mark{fill:light-dark(#fffaf0,#cdbf9d)}
  .badge[data-side="du"] .mark.mark{fill:var(--e-du-deep)}
  .badge[data-side="karavanen"] .mark.mark,.plan.plan[data-side="karavanen"]{fill:var(--e-karavanen-deep)}
  .badge[data-side="observatoriet"] .mark.mark,.plan.plan[data-side="observatoriet"]{fill:var(--e-observatoriet-deep)}
  .badge[data-side="trykkeriet"] .mark.mark,.plan.plan[data-side="trykkeriet"]{fill:var(--e-trykkeriet-deep)}
  .crate.crate{fill:light-dark(#f7d489,#c99a45);stroke:light-dark(#2a2118,#0b0d0f);stroke-width:1.5}
  .again{fill:light-dark(#fffaf0,#efe4c8);stroke:light-dark(#2a2118,#0b0d0f);stroke-width:1.2}
  .turn.turn{fill:none;stroke:#2a2118;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
  .count,.name{text-anchor:middle;pointer-events:none;font-weight:750;fill:var(--ink)}
  .count{font-size:16px;fill:#fff}
  .badge[data-side="karavanen"] .count{fill:#211a08}
  .name{font-size:11.5px;font-weight:650;paint-order:stroke;stroke:light-dark(#fffaf0e6,#10171ae6);stroke-width:3px;stroke-linejoin:round}
  .name.strong{font-size:13px;font-weight:800}
  .ground{fill:var(--surface)}.stripe.stripe{fill:none;stroke:var(--ink);stroke-width:1}
  /* A picture of the board, not something to move: the page scrolls past it. */
  .still{pointer-events:none}
  .plain{background:var(--surface)}
  .plain :is(.land.land,.rest.rest){fill:var(--surface-2)}
  .plain .land.land[data-side="du"]{fill:var(--ink)}
  .plain .way.way{stroke:var(--line-strong)}
  .plain .land.land.offered{fill:var(--line)}
  .plain .badge[data-side] .mark.mark,.plain .plan.plan[data-side],.plain .crate.crate{fill:var(--surface);stroke:var(--ink)}
  .plain .badge[data-side="du"] .mark.mark{fill:var(--ink);stroke:var(--surface)}
  .plain .badge .count.count{fill:var(--ink)}.plain .badge[data-side="du"] .count.count{fill:var(--surface)}
  .plain .name{stroke:var(--surface)}
  .plain .inner.inner{stroke:var(--line)}
  @media(prefers-reduced-motion:no-preference){.badge.open .mark{animation:e-call 1.8s ease-in-out infinite}@keyframes e-call{50%{transform:scale(1.22)}}}
</style>
