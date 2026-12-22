<script>
  // The shape and colour of a side, small enough to stand in a line of text.
  import {MARKS} from './sides.js';
  let {side, size = 18} = $props();
</script>

<svg class="side" data-side={side} width={size} height={size} viewBox="-18 -18 36 36" aria-hidden="true"><path d={MARKS[side]} transform={side ? null : 'scale(1.7)'} /></svg>

<style>
  .side{display:inline-block;flex:none;vertical-align:-.2em;overflow:visible}
  path{stroke:light-dark(#2a2118,#0b0d0f);stroke-width:3}
  [data-side=""] path{fill:light-dark(#fffaf0,#cdbf9d)}
  [data-side="du"] path{fill:var(--e-du-deep)}[data-side="karavanen"] path{fill:var(--e-karavanen-deep)}[data-side="observatoriet"] path{fill:var(--e-observatoriet-deep)}[data-side="trykkeriet"] path{fill:var(--e-trykkeriet-deep)}
  :global([data-look="boring"]) .side path{fill:var(--surface);stroke:var(--ink)}
  :global([data-look="boring"]) .side[data-side="du"] path{fill:var(--ink)}
</style>
