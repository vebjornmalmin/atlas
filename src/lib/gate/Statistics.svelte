<script>
  // How many are solved and with how many clues. Nothing here is lost by a day off.
  import {statistics} from './engine.js';
  let {record} = $props();
  let sums = $derived(statistics(record)), most = $derived(Math.max(1, ...sums.spread));
</script>

{#if sums.played}
  <section class="sums" aria-labelledby="gate-sums">
    <h2 id="gate-sums">Så langt</h2>
    <p>{sums.solved} av {sums.played} {sums.played === 1 ? 'gåte' : 'gåter'} løst{sums.solved ? `, i snitt med ${sums.average.toLocaleString('nb-NO', {maximumFractionDigits: 1})} ledetråder` : ''}.</p>
    <ul>{#each sums.spread as count, at (at)}<li><span class="label"><span class="sr-only">Med {at + 1} {at ? 'ledetråder' : 'ledetråd'}: </span><span aria-hidden="true">{at + 1}</span></span><span class="bar" aria-hidden="true"><span style={`width:${Math.round(100 * count / most)}%`}></span></span><span class="count">{count}</span></li>{/each}</ul>
  </section>
{/if}

<style>
  .sums{margin-top:24px}
  h2{margin-bottom:4px}
  p{margin:0 0 10px;color:var(--muted)}
  ul{display:grid;gap:6px;margin:0;padding:0;list-style:none}
  li{display:grid;grid-template-columns:16px minmax(0,1fr) 26px;align-items:center;gap:10px;font-size:15px;font-variant-numeric:tabular-nums}
  .label{color:var(--muted)}
  .bar{height:14px;border-radius:4px;background:var(--surface-2);overflow:hidden}
  .bar span{display:block;height:100%;background:var(--accent)}
  .count{text-align:right}
  :global([data-look="fun"]) .bar{border:1.5px solid var(--edge)}
</style>
