<script>
  // The end of a journey, whether it was finished, ran out of food or was ended early: the route on the map, what was
  // learned, and the way to practise the rest. Built from the saved summary, so it is still here after a restart.
  import {onMount} from 'svelte';
  import RouteMap from './RouteMap.svelte';
  import {placeAt, routeById} from './routes.js';
  import {MAX_STEP, winKey} from './engine.js';
  import {STOPS} from './map.js';
  let {summary, record, deck, maps, unitTitle, reward = null, rewardNote = '', busy = false, onpractise, onunit, onagain, ondone} = $props();
  let route = $derived(routeById(summary.route)), won = $derived(summary.status === 'won');
  let place = $derived(placeAt(route, summary.stops));
  let regained = $derived(summary.regained.filter(deck.has)), practise = $derived(summary.practise.filter(deck.has));
  let first = $derived(won && (record.best[summary.route]?.cleared || 0) === summary.step && record.finished.filter(item => item.route === summary.route && item.step === summary.step && item.status === 'won').length === 1);
  // The answers to the cards left to practise are not shown: the quiz below asks for them.
  let heading;
  onMount(() => { window.scrollTo({top: 0, behavior: 'instant'}); heading?.focus({preventScroll: true}); });
</script>

<div class="session-view s-summary end">
  <header class="s-summary-head"><p class="eyebrow">{route.title} · trinn {summary.step}</p><h1 tabindex="-1" bind:this={heading}>{won ? 'Du kom fram' : summary.status === 'left' ? 'Reisen er avsluttet' : 'Provianten tok slutt'}</h1><p class="s-sub">{won ? `Hele veien fra ${route.from} til ${route.to}, med ${summary.food} proviant igjen.` : summary.stops ? `Du kom til ${place.name}, ${summary.stops} av ${STOPS} stopp.` : 'Du la fra deg reisen før første stopp.'}</p></header>
  <RouteMap {route} {maps} stops={summary.stops} names draw />
  <div class="s-results" role="group" aria-label="Resultat av reisen"><span><strong>{summary.right}</strong>riktige med en gang</span><span><strong>{summary.regained.length}</strong>tatt igjen</span><span><strong>{practise.length}</strong>å øve på</span></div>
  {#if won}{@render reward?.(winKey(summary))}{#if rewardNote}<p class="s-meta waits">{rewardNote}</p>{/if}{/if}
  {#if first && summary.step < MAX_STEP}<p class="opened"><strong>Trinn {summary.step + 1} er åpnet.</strong> Reisen er litt tøffere der.</p>{/if}
  {#if regained.length}<h2 class="s-label">Dette tok du igjen</h2><ul class="cards">{#each regained as id (id)}<li><span>{deck.card(id).prompt}</span><strong>{deck.card(id).answer}</strong></li>{/each}</ul>{/if}
  {#if practise.length}<h2 class="s-label">Dette kan du øve mer på</h2><ul class="cards">{#each practise as id (id)}<li>{deck.card(id).prompt}</li>{/each}</ul>{/if}
  {#if summary.guardians.length}<h2 class="s-label">Voktere</h2><ul class="cards">{#each summary.guardians as guardian}<li><span>{guardian.right} av {guardian.total} riktige</span><button class="link-button" onclick={() => onunit(guardian.unitId)}>Les om emnet: {unitTitle(guardian.unitId)}</button></li>{/each}</ul>{/if}
  <div class="s-end-actions">
    {#if practise.length}<button class="primary" disabled={busy} onclick={() => onpractise(practise, route.title)}>Øv på {practise.length === 1 ? 'kortet' : `${practise.length} kort`} i en vanlig quiz</button>{/if}
    <button class={practise.length ? 'secondary' : 'primary'} disabled={busy} onclick={onagain}>Ny reise</button>
    <button class="quiet" disabled={busy} onclick={ondone}>Ferdig for nå</button>
  </div>
</div>

<style>
  .end :global(.route){margin:0 0 18px}
  .end h1:focus{outline:none}
  .waits{margin:0 0 16px;font-size:14px}
  .opened{margin:0 0 18px;padding:11px 14px;border-radius:var(--r-m);background:var(--accent-soft);font-size:15.5px}
  .cards{margin:0 0 20px;padding:0;list-style:none;border-top:1px solid var(--line)}
  .cards li{padding:10px 0;border-bottom:1px solid var(--line);font-size:15px;line-height:1.4}
  .cards span{display:block;color:var(--muted);font-size:14px}
  .cards strong{display:block;font-weight:650}
</style>
