<script>
  // Every land one can go to, and one's own, as rows to tap: the way to choose without hitting a small shape on the map.
  import Mark from './Mark.svelte';
  import {REGIONS, landsIn, regionWorth} from './lands.js';
  import {ME, booksIn, nameOf, ownerOf, reachable} from './engine.js';
  import {books} from './sides.js';
  let {run, domainTitle, onpick} = $props();
  let reach = $derived(new Set(reachable(run)));
  let groups = $derived(REGIONS.map(region => { const lands = landsIn(region.id); return {region, all: lands.length, own: lands.filter(land => ownerOf(run, land.id) === ME).length, lands: lands.filter(land => reach.has(land.id) || ownerOf(run, land.id) === ME)}; }).filter(group => group.lands.length).sort((a, b) => b.own / b.all - a.own / a.all));
  const says = land => [ownerOf(run, land.id) ? `${ownerOf(run, land.id) === ME ? 'Ditt' : nameOf(ownerOf(run, land.id))}, ${books(booksIn(run, land.id))}` : 'Ledig', run.crates.includes(land.id) ? 'bokkasse' : '', domainTitle(land.subject), run.missed.some(card => card.land === land.id) ? 'kort å ta igjen' : ''].filter(Boolean).join(' · ');
</script>

{#each groups as {region, all, own, lands} (region.id)}
  <h3>{region.name}<small>{own} av {all} · {regionWorth(region.id).points} poeng for alle</small></h3>
  <ul>{#each lands as land (land.id)}<li><button onclick={() => onpick(land.id)}><Mark side={ownerOf(run, land.id)} size={22} /><span><strong>{land.name}</strong><small>{says(land)}</small></span></button></li>{/each}</ul>
{/each}

<style>
  h3{display:flex;justify-content:space-between;align-items:baseline;gap:10px;margin:18px 0 4px;font-size:15.5px}
  h3 small{color:var(--muted);font-size:13px;font-weight:500}
  ul{margin:0;padding:0;list-style:none;border-top:1px solid var(--line)}
  li button{display:flex;align-items:center;gap:13px;width:100%;min-height:54px;padding:7px 2px;border:0;border-bottom:1px solid var(--line);border-radius:0;background:transparent;box-shadow:none;color:var(--ink);text-align:left;font-weight:400}
  li strong{display:block;font-size:16px;font-weight:650;line-height:1.3}
  li small{display:block;color:var(--muted);font-size:13.5px}
</style>
