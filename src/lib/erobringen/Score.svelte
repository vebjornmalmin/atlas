<script>
  // The strip above the map: the points of all four, and the books in the learner's bag. The strip opens the full table.
  import Mark from './Mark.svelte';
  import {ME, SIDES, nameOf, standing} from './engine.js';
  import {BOOK, books} from './sides.js';
  let {run, ontable} = $props();
  let table = $derived(standing(run)), points = $derived(Object.fromEntries(table.map(row => [row.side, row.points])));
  let label = $derived(`Stillingen: ${table.map(row => `${nameOf(row.side)} ${row.points}`).join(', ')} poeng. ${books(run.purses[ME])} i sekken.`);
</script>

<button class="score" onclick={ontable} aria-label={label}>
  {#each SIDES as side (side)}<span class="side" class:first={table[0].side === side}><Mark {side} size={19} /><strong>{points[side]}</strong></span>{/each}
  <span class="purse"><svg viewBox="0 0 24 24" aria-hidden="true"><path d={BOOK} /></svg><strong>{run.purses[ME]}</strong></span>
</button>

<style>
  .score{display:flex;align-items:center;gap:6px;width:100%;min-height:44px;margin:0 0 8px;padding:4px 10px;border:1px solid var(--line-strong);border-radius:var(--r-m);background:var(--surface);color:var(--ink)}
  .side,.purse{display:flex;align-items:center;gap:6px;font-size:16px;font-variant-numeric:tabular-nums}
  .side{flex:1;padding:3px 0}
  .side strong,.purse strong{font-weight:600}
  .first strong{font-weight:800;text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:4px}
  .purse{padding-left:12px;border-left:1px solid var(--line-strong)}
  .purse svg{width:23px;height:23px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linejoin:round}
  :global([data-look="fun"]) .score{border:2px solid var(--edge)}
</style>
