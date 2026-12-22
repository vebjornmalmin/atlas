<script>
  // Choosing a journey: the four routes on real maps, and for the chosen one the steps, the best result and the start.
  import RouteMap from './RouteMap.svelte';
  import Rules from './Rules.svelte';
  import {EXPEDITIONS, placeAt, routeById} from './routes.js';
  import {MAX_STEP, STEPS} from './engine.js';
  import {STOPS} from './map.js';
  let {record, maps, busy = false, chosen = $bindable(''), lost = false, onstart, onclose} = $props();
  let route = $derived(routeById(chosen));
  const cleared = id => record.best[id]?.cleared || 0;
  let open = $derived(route ? Math.min(MAX_STEP, cleared(route.id) + 1) : 1);
  let wanted = $state(0);
  let step = $derived(wanted && wanted <= open ? wanted : open);
  const result = item => { const best = record.best[item.id]; if (!best) return 'Ikke prøvd ennå'; const done = best.cleared ? `Trinn ${best.cleared} fullført` : ''; return best.won ? done : [done, `Lengst: ${placeAt(item, best.stops).name}, ${best.stops} av ${STOPS} stopp${best.step > 1 ? ` på trinn ${best.step}` : ''}`].filter(Boolean).join('. '); };
  function choose(id) { chosen = id; wanted = 0; window.scrollTo(0, 0); }
</script>

{#if route}
  <button class="back-button" onclick={() => choose('')}><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m14.5 6-6 6 6 6"/></svg>Alle reiser</button>
  <h1 class="title">{route.title}</h1>
  <RouteMap {route} {maps} names />
  <p class="about">{route.about}</p>
  <h2 class="s-label">Trinn</h2>
  <div class="steps" role="group" aria-label="Velg trinn">{#each STEPS as _, i}<button class="chip" aria-pressed={step === i + 1} disabled={i + 1 > open} aria-label={i + 1 > open ? `Trinn ${i + 1}, åpnes når du har fullført trinn ${i}` : `Trinn ${i + 1}`} onclick={() => { wanted = i + 1; }}>{i + 1}</button>{/each}</div>
  <p class="s-meta step">{STEPS[step - 1].text}{open < MAX_STEP && step === open ? ` Trinn ${open + 1} åpnes når du fullfører dette.` : ''}</p>
  <button class="primary" disabled={busy} onclick={() => onstart(route.id, step)}>Start reisen</button>
  <p class="s-meta">{result(route)}. En reise tar 10–15 minutter, og du kan ta pause når du vil.</p>
  <h2 class="s-label">Etappene</h2>
  <ol class="stages">{#each route.stages as stage}<li><strong>{stage.title}</strong><span>{stage.guardian.name} venter til slutt</span></li>{/each}</ol>
  <details><summary>Slik virker spillet</summary><Rules {step} /></details>
  <details><summary>Steder og kilder</summary><ul class="places">{#each [route.start, ...route.places] as place}<li><strong>{place.name}.</strong> {place.text} <a href={place.source.url} target="_blank" rel="noreferrer">{place.source.title} ↗</a></li>{/each}</ul><p class="s-meta">{#if !route.space}Kartet: Natural Earth, fri bruk. {/if}Menneskene du møter på veien, er oppdiktet.</p></details>
{:else}
  <button class="back-button" onclick={onclose}><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m14.5 6-6 6 6 6"/></svg>Spill</button>
  <h1 class="title">Hvor vil du reise?</h1>
  {#if lost}<p class="told" role="status">Den påbegynte reisen var skadet og kunne ikke åpnes. Resultatene og kistene dine er i behold.</p>{/if}
  <div class="routes">
    {#each EXPEDITIONS as item (item.id)}
      <button class="card-route" onclick={() => choose(item.id)}><RouteMap route={item} {maps} stops={record.best[item.id]?.stops || 0} label={`Kart over ${item.title}`} ratio={2.2} /><span class="words"><strong>{item.title}</strong><span>{item.line}</span><small>{result(item)}</small></span></button>
    {/each}
  </div>
{/if}

<style>
  .title{margin:2px 0 12px}
  .about{margin:14px 0 10px;font-size:16px;line-height:1.5}
  .stages{margin:0 0 6px;padding:0;list-style:none;border-top:1px solid var(--line);counter-reset:e}
  .stages li{display:grid;grid-template-columns:26px minmax(0,1fr);padding:9px 0;border-bottom:1px solid var(--line);font-size:15px;line-height:1.35;counter-increment:e}
  .stages li::before{content:counter(e);grid-row:span 2;color:var(--accent);font-weight:700}
  .stages span{color:var(--muted);font-size:13.5px}
  .steps{display:flex;gap:9px}
  .steps .chip{flex:1;min-height:46px;font-size:17px;font-weight:700}
  .step{min-height:38px;margin:9px 0 12px;font-size:14px}
  .places{padding-left:18px}.places li{margin-bottom:8px;font-size:14.5px;line-height:1.45}
  .told{margin:0 0 12px;padding:10px 12px;border-radius:var(--r-m);background:var(--accent-soft);font-size:15px}
  .routes{display:grid;gap:16px}
  .card-route{display:block;width:100%;padding:0;border:1px solid var(--line-strong);border-radius:var(--r-l);background:var(--surface);color:var(--ink);overflow:hidden;text-align:left;font-weight:400}
  .card-route :global(.route){border:0;border-radius:0}
  .words{display:block;padding:11px 15px 13px;border-top:1px solid var(--line-strong)}
  .words strong{display:block;font-size:19px;line-height:1.3}
  .words span{display:block;font-size:15px;line-height:1.4}
  .words small{display:block;margin-top:4px;color:var(--muted);font-size:13.5px}
  :global([data-look="fun"]) .card-route{border:2px solid var(--edge);box-shadow:var(--shadow-l)}
  :global([data-look="fun"]) .card-route .words{border-top:2px solid var(--edge)}
  :global([data-look="fun"]) .card-route:active{transform:translate(3px,3px);box-shadow:1px 1px 0 var(--edge)}
</style>
