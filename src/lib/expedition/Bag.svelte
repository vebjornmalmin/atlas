<script>
  // The bag: every rule can be read here, whenever the learner wants to. What can be used from here is used here.
  import Item from './Item.svelte';
  import {BAG, itemById} from './items.js';
  import {maxFood, usesLeft} from './engine.js';
  let {run, busy = false, sound = true, onsound, onact, onrules, onstop} = $props();
  let sure = $state(false);
</script>

{#if run.items.length}
  {#each run.items as id (id)}
    <Item {id}>{#if itemById(id).uses}<span class="left">{usesLeft(run, id)} igjen</span>{:else if id === 'niste'}<button class="secondary sm" disabled={busy || run.food >= maxFood(run)} onclick={() => onact({type: 'eat'})}>Spis</button>{/if}</Item>
  {/each}
{:else}<p class="empty-bag">Sekken er tom. Du får gjenstander på harde stopp, funn, hos voktere og på markeder.</p>{/if}
<p class="room">Det er plass til {BAG} gjenstander.</p>
<div class="acts">
  <button class="secondary" onclick={onrules}>Slik virker spillet</button>
  <button class="secondary" onclick={() => onsound(!sound)}>{sound ? 'Slå av lyden' : 'Slå på lyden'}</button>
  {#if sure}
    <p>Reisen avsluttes her, og du får se hva du lærte. Vil du heller ta en pause, trykk «Pause» øverst.</p>
    <button class="primary danger" disabled={busy} onclick={onstop}>Avslutt reisen</button><button class="quiet" onclick={() => { sure = false; }}>Fortsett å reise</button>
  {:else}<button class="quiet danger" onclick={() => { sure = true; }}>Avslutt reisen</button>{/if}
</div>

<style>
  .empty-bag,.room{margin:10px 0;font-size:15px;line-height:1.45}
  .room{color:var(--muted);font-size:13.5px}
  .left{flex:none;font-size:14px;font-weight:700}
  .acts{display:grid;gap:8px;margin-top:6px}
  .acts p{margin:8px 0 0;font-size:15px;line-height:1.45}
</style>
