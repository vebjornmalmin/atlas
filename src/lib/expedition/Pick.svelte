<script>
  // Choosing a thing. When the bag is full, one has to be left behind, and both are chosen before anything happens.
  import {BAG, itemById} from './items.js';
  import Item from './Item.svelte';
  let {run, offers, button = 'Ta med', price = null, instead = '', busy = false, ontake, oninstead} = $props();
  let chosen = $state(''), drop = $state('');
  let full = $derived(run.items.length >= BAG);
  let pick = $derived(offers.includes(chosen) ? chosen : offers.length === 1 ? offers[0] : '');
  let ready = $derived(pick && (!full || run.items.includes(drop)) && (!price || run.coins >= price(pick)));
</script>

<div class="offers" role="group" aria-label="Velg en gjenstand">{#each offers as id (id)}<Item {id} chosen={pick === id} side={price ? `${price(id)} mynter` : ''} disabled={busy || Boolean(price && run.coins < price(id))} onclick={() => { chosen = id; }} />{/each}</div>
{#if full && pick}
  <h2 class="s-label">Sekken er full. Hva legger du igjen?</h2>
  <div class="offers" role="group" aria-label="Velg hva du legger igjen">{#each run.items as id (id)}<Item {id} chosen={drop === id} disabled={busy} onclick={() => { drop = id; }} />{/each}</div>
{/if}
<div class="acts">
  <button class="primary" disabled={!ready || busy} onclick={() => ontake(pick, full ? drop : undefined)}>{pick ? `${button} ${itemById(pick).name.toLowerCase()}` : 'Velg en gjenstand'}</button>
  {#if instead}<button class="secondary" disabled={busy} onclick={oninstead}>{instead}</button>{/if}
</div>

<style>
  .offers{display:grid;gap:9px;margin:0 0 16px}
  .acts{display:grid;gap:9px}
  .acts .secondary{min-height:50px}
</style>
