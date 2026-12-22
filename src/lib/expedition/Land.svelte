<script>
  // The strip map behind the stops. Colours follow the theme through light-dark(); Kjedelig gets the same land in grey.
  import {HEIGHT, WIDTH, landOf} from './land.js';
  let {route} = $props();
  const COLOURS = {
    silkeveien: {sky: ['#f0dcae', '#3b3222'], ground1: ['#cfd8a2', '#2f3a26'], ground2: ['#e9c98d', '#4a3920'], ground: ['#e2cf9b', '#3b3222'], ground3: ['#e2cf9b', '#3b3222'], sea: ['#8fc3cf', '#1f3f4a'], shade: ['#b99c62', '#5d4a2c'], light: ['#fbf3dc', '#8d7a55'], mark: ['#c9764e', '#7a4630'], dark: ['#7b4a33', '#251a13'], accent: ['#d4573f', '#8e4032'], wave: ['#5e9dac', '#3a6a78']},
    norskekysten: {sky: ['#a9cfdd', '#1c3340'], ground: ['#b9cda0', '#2c3d2c'], ground3: ['#d3d9cf', '#36424a'], ground1: ['#b9cda0', '#2c3d2c'], ground2: ['#b9cda0', '#2c3d2c'], sea: ['#a9cfdd', '#1c3340'], shade: ['#7f977c', '#46594a'], light: ['#fdfbf0', '#93a6a8'], mark: ['#e8d9b8', '#8a7d62'], dark: ['#4d5a55', '#121b1d'], accent: ['#c2503e', '#8f4035'], wave: ['#7bb0c4', '#33586a']},
    middelhavet: {sky: ['#8ecbd3', '#16393f'], ground: ['#ead9a8', '#453a24'], ground2: ['#e8c587', '#4a3820'], ground1: ['#ead9a8', '#453a24'], ground3: ['#ead9a8', '#453a24'], sea: ['#8ecbd3', '#16393f'], shade: ['#bb9e66', '#6a5534'], light: ['#fdf6e2', '#a08e68'], mark: ['#f7ecd2', '#8f8264'], dark: ['#c0673f', '#6d3a26'], accent: ['#c95a3c', '#8c3f2c'], wave: ['#5da9b5', '#2d5f68']},
    manen: {sky: ['#2a2b4d', '#14152a'], ground: ['#6d9a6b', '#31492f'], ground1: ['#6d9a6b', '#31492f'], ground2: ['#6d9a6b', '#31492f'], ground3: ['#6d9a6b', '#31492f'], sea: ['#4c86b8', '#1f3f5c'], air: ['#7c9fd0', '#2e4468'], shade: ['#9d9aa6', '#44434f'], light: ['#f1ecdc', '#a7a294'], mark: ['#d9d6e2', '#8d8a9a'], dark: ['#55536a', '#1b1a28'], accent: ['#f0a23c', '#a8702c'], wave: ['#7c9fd0', '#2e4468'], star: ['#fdf6d8', '#cfc8ae'], moon: ['#bab7c2', '#4f4d5b'], mars: ['#d9714a', '#8d4830'], jupiter: ['#e2c096', '#8f7654'], jupiter2: ['#b98a5e', '#6d5238'], glow: ['#e6b95c', '#8a6a34']}
  };
  let land = $derived(landOf(route));
  let colours = $derived(Object.entries(COLOURS[route.id]).map(([name, [light, dark]]) => `--c-${name}:light-dark(${light},${dark})`).join(';'));
</script>

<svg class="land" class:space={route.space} viewBox="0 0 {WIDTH} {HEIGHT}" style={colours} aria-hidden="true">
  <rect class="sky" width={WIDTH} height={HEIGHT} />
  {#each land.shapes as shape}<path class="f-{shape.fill}" d={shape.d} />{/each}
  {#each land.lines as line}<path class="line" d={line.d} />{/each}
</svg>

<style>
  .land{width:100%;height:100%}
  .sky{fill:var(--c-sky)}.f-ground{fill:var(--c-ground)}.f-ground1{fill:var(--c-ground1)}.f-ground2{fill:var(--c-ground2)}.f-ground3{fill:var(--c-ground3)}
  .f-sea{fill:var(--c-sea)}.f-air{fill:var(--c-air)}.f-shade{fill:var(--c-shade)}.f-light{fill:var(--c-light)}.f-mark{fill:var(--c-mark)}.f-dark{fill:var(--c-dark)}.f-accent{fill:var(--c-accent)}
  .f-wave{fill:var(--c-wave)}.f-star{fill:var(--c-star)}.f-moon{fill:var(--c-moon)}.f-mars{fill:var(--c-mars)}.f-jupiter{fill:var(--c-jupiter)}.f-jupiter2{fill:var(--c-jupiter2)}.f-glow{fill:var(--c-glow);opacity:.7}
  .line{fill:none;stroke:var(--c-dark);stroke-width:1.5;stroke-dasharray:7 6;opacity:.55}
  :global([data-look="boring"]) .land .sky{fill:var(--surface)}
  :global([data-look="boring"]) .land path{fill:var(--surface-2)}
  :global([data-look="boring"]) .land :is(.f-shade,.f-mark,.f-wave,.f-jupiter2){fill:var(--line)}
  :global([data-look="boring"]) .land :is(.f-dark,.f-accent,.f-star,.f-mars){fill:var(--line-strong);opacity:.6}
  :global([data-look="boring"]) .land .f-light{fill:var(--surface)}
  :global([data-look="boring"]) .land .line{fill:none;stroke:var(--line-strong)}
</style>
