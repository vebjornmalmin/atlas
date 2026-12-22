<script>
  // The map while travelling. The strip scrolls; the traveller stands at the last stop, and the stops that can be reached
  // are lit. One tap picks a stop and says what it is, the button travels there. `moving` is set while the way is
  // walked: the run is already saved at the new stop, so this is only the showing of it.
  import {onMount, tick, untrack} from 'svelte';
  import Land from './Land.svelte';
  import {HEIGHT, WIDTH, pathBetween, rowY, stopPoint} from './land.js';
  import {STOP_KINDS, TRAVELLERS} from './icons.js';
  import {STOPS, stageOf} from './map.js';
  import {costOf, currentNode, dueMissed, guardianAsks, openStops, sight} from './engine.js';
  import {placeAt} from './routes.js';
  let {run, route, moving = null, calm = false, busy = false, domainTitle, unitTitle, onpick, onplace, onmoved} = $props();
  let picked = $state(-1), scroller, traveller = $state();
  let at = $derived(run.path.length - 1), open = $derived(moving ? [] : openStops(run)), see = $derived(sight(run));
  let place = $derived(placeAt(route, run.path.length));
  let next = $derived(run.path.length < STOPS ? run.map[run.path.length] : []);
  // With only one way on there is nothing to choose, so it is picked already.
  let choice = $derived(open.includes(picked) ? picked : open.length === 1 ? open[0] : -1);
  let node = $derived(choice >= 0 ? next[choice] : null);
  let here = $derived(stopPoint(run, at, run.path.at(-1) ?? 0));
  const known = stop => stop <= at + see || stageOf(stop).last;
  const kindOf = (stop, item) => STOP_KINDS[known(stop) ? item.type : 'unknown'];
  const nameOf = (stop, item) => { const kind = kindOf(stop, item); return !known(stop) ? kind.name : item.type === 'guardian' ? `${route.stages[stageOf(stop).stage].guardian.name}: ${unitTitle(item.unitId)}` : item.domain ? `${kind.name}: ${domainTitle(item.domain)}` : item.type === 'market' ? route.market : item.type === 'rest' ? route.rest : kind.name; };
  let back = $derived(node?.type === 'question' && dueMissed(run).length > 0);
  let rule = $derived(!node ? '' : back ? 'Du har bommet på det før på denne reisen. Klarer du det nå, får du tilbake det du tapte.' : node.type === 'guardian' ? `En vokter stiller ${guardianAsks(run)} spørsmål om emnet.${run.missed.length ? ' Først får du prøve et kort du har bommet på.' : ' Høyst ett galt svar er lov.'}`
    : node.type === 'question' || node.type === 'hard' ? `${STOP_KINDS[node.type].text} Galt svar koster ${costOf(run, node.type, node.domain)} proviant.` : STOP_KINDS[node.type].text);

  function show(behavior = 'instant') {
    if (!scroller) return;
    const scale = scroller.clientWidth / WIDTH;
    scroller.scrollTo({top: Math.max(0, here[1] * scale - scroller.clientHeight * 0.72), behavior});
  }
  onMount(() => { show(); const watcher = new ResizeObserver(() => { if (!moving) show(); }); watcher.observe(scroller); return () => watcher.disconnect(); });
  $effect(() => {
    const step = moving;
    if (!step || !traveller) return;
    untrack(() => void walk(step));
  });
  async function walk({from, to}) {
    if (calm) { onmoved(); return; }
    await tick();
    const road = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    road.setAttribute('d', pathBetween(from, to));
    const length = road.getTotalLength(), scale = scroller.clientWidth / WIDTH;
    const frames = Array.from({length: 13}, (_, i) => { const point = road.getPointAtLength(length * i / 12); return {transform: `translate(${(point.x - to[0]) * scale}px,${(point.y - to[1]) * scale + (i % 3 === 1 ? -3 : 0)}px)`}; });
    show('smooth');
    try { await traveller.animate(frames, {duration: 820, easing: 'cubic-bezier(.45,.05,.4,1)'}).finished; } catch { /* Left in the middle; the run is where it should be. */ }
    onmoved();
  }
</script>

<div class="journey">
  <div class="scroller" bind:this={scroller}>
    <div class="strip" style:aspect-ratio="{WIDTH} / {HEIGHT}">
      <!-- The drawings lie in boxes of their own: the screenshot in the feedback replaces them with pictures, which must stay in place. -->
      <div class="layer"><Land {route} /></div>
      <div class="layer"><svg class="roads" viewBox="0 0 {WIDTH} {HEIGHT}" aria-hidden="true">
        {#each run.map as layer, stop}
          {#if stop === 0}{#each layer as item, i}<path class="road" class:gone={run.path[0] === i} class:open={at === -1 && open.includes(i)} d={pathBetween(stopPoint(run, -1, 0), [item.x, rowY(0)])} />{/each}{/if}
          {#if stop < STOPS - 1}{#each layer as item, i}{#each item.to as to}<path class="road" class:gone={run.path[stop] === i && run.path[stop + 1] === to} class:open={stop === at && run.path[stop] === i && open.includes(to)} d={pathBetween([item.x, rowY(stop)], [run.map[stop + 1][to].x, rowY(stop + 1)])} />{/each}{/each}{/if}
        {/each}
        {#if at >= 0 && !moving}{#each open.filter(to => !currentNode(run).to.includes(to)) as to}<path class="road open off" d={pathBetween(here, [next[to].x, rowY(at + 1)])} />{/each}{/if}
      </svg></div>
      <span class="origin" style:top="{rowY(-1) / HEIGHT * 100}%" aria-hidden="true"></span>
      <p class="name start" style:top="{(rowY(-1) + 34) / HEIGHT * 100}%">{route.start.name}</p>
      {#each run.map as layer, stop}
        <p class="name" class:now={stop === at} class:seen={stop < at} style:top="{(rowY(stop) - 71) / HEIGHT * 100}%"><small>{stop + 1}</small> {route.places[stop].name}</p>
        {#each layer as item, i}
          {@const ready = stop === at + 1 && open.includes(i)}
          {@const done = run.path[stop] === i}
          <button class="stop" data-kind={known(stop) ? item.type : 'unknown'} class:ready class:done class:passed={stop <= at && !done} class:aimed={ready && choice === i} disabled={!ready || busy} aria-pressed={ready ? choice === i : undefined}
            aria-label={ready ? `${nameOf(stop, item)} i ${route.places[stop].name}` : undefined} aria-hidden={ready ? undefined : 'true'} style:left="{item.x / WIDTH * 100}%" style:top="{rowY(stop) / HEIGHT * 100}%" onclick={() => { picked = i; }}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={kindOf(stop, item).icon} /></svg>
          </button>
        {/each}
      {/each}
      <span class="traveller" class:home={at < 0} bind:this={traveller} style:left="{here[0] / WIDTH * 100}%" style:top="{here[1] / HEIGHT * 100}%" aria-hidden="true"><svg viewBox="0 0 40 32"><path d={TRAVELLERS[route.traveller]} fill-rule="evenodd" /></svg></span>
    </div>
  </div>
  <div class="panel">
    {#if run.note}<p class="note" role="status">{run.note}</p>{/if}
    <button class="place" onclick={onplace}><span><strong>{place.name}</strong><small>{at < 0 ? 'Start' : `Stopp ${at + 1} av ${STOPS} · ${route.stages[stageOf(at).stage].title}`}</small></span><svg class="s-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9.5 6 6 6-6 6"/></svg></button>
    <div class="choice" aria-live="polite">
      {#if moving}<p>På vei til {place.name} …</p>
      {:else}
        {#if picked < 0}<p>{place.text}</p>{/if}
        {#if node}<p><strong>{back ? 'Et kort kommer igjen' : nameOf(at + 1, node)}.</strong> {rule}</p>{:else if at < 1}<p class="ask">Trykk på et av de {open.length === 2 ? 'to' : 'tre'} opplyste stoppene for å se hva det er.</p>{/if}
      {/if}
    </div>
    <button class="primary go" disabled={!node || busy} onclick={() => onpick(choice)}>{node ? `Reis til ${route.places[at + 1].name}` : 'Velg et stopp'}</button>
  </div>
</div>

<style>
  .journey{display:flex;flex-direction:column;flex:1;min-height:0;margin:0 calc(var(--gutter)*-1)}
  .scroller{position:relative;flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;border-block:1px solid var(--line);scrollbar-width:none}
  .scroller::-webkit-scrollbar{display:none}
  .strip{position:relative;width:100%}
  .layer{position:absolute;inset:0;pointer-events:none}
  .roads{width:100%;height:100%}
  .road{fill:none;stroke:light-dark(#5b4a33,#cdbf9d);stroke-width:2.5;stroke-dasharray:1 8;stroke-linecap:round;opacity:.6}
  .road.open{stroke:light-dark(#c4472f,#ff9878);stroke-width:4;stroke-dasharray:2 9;opacity:1}
  .road.off{opacity:.7}
  .road.gone{stroke:light-dark(#c4472f,#ff9878);stroke-width:4;stroke-dasharray:none;opacity:1}
  :global(.journey:has(.land.space)) .road{stroke:#d9d6e2}
  :global(.journey:has(.land.space)) .road:is(.open,.gone){stroke:#ffb45c}
  .name{position:absolute;left:12px;margin:0;transform:translateY(-50%);padding:2px 8px;border-radius:7px;background:color-mix(in srgb,var(--surface) 84%,transparent);color:var(--ink);font-size:13.5px;font-weight:600;line-height:1.35;pointer-events:none}
  .name small{color:var(--muted);font-size:11.5px;font-weight:700}
  .name.now{background:var(--ink);color:var(--bg)}.name.now small{color:inherit}
  .name.start{left:50%;transform:translate(-50%,-50%)}
  .origin{position:absolute;left:50%;width:16px;height:16px;margin:-8px;border-radius:50%;background:light-dark(#7f2816,#ffb39c)}
  .stop{position:absolute;display:grid;place-items:center;width:46px;height:46px;min-height:0;margin:-23px;padding:0;border:2px solid light-dark(#6b5a40,#8c8068);border-radius:50%;background:light-dark(#fff9ec,#2b2a26);color:light-dark(#4a3d28,#d8ccb0);opacity:1}
  .stop svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
  .stop[data-kind="guardian"]{width:58px;height:58px;margin:-29px;border-radius:16px;border-width:3px}
  .stop[data-kind="guardian"] svg{width:32px;height:32px}
  .stop[data-kind="unknown"]{width:34px;height:34px;margin:-17px}
  .stop:disabled{opacity:1}
  .stop.passed{opacity:.42}
  .stop.done{background:light-dark(#c4472f,#d9694c);border-color:light-dark(#7f2816,#ffb39c);color:#fff}
  .stop.ready{width:54px;height:54px;margin:-27px;border-color:light-dark(#c4472f,#ff9878);border-width:3px}
  .stop.ready svg{width:28px;height:28px}
  .stop.ready[data-kind="guardian"]{width:64px;height:64px;margin:-32px}
  .stop.aimed{background:var(--yellow,#f4ba3e);color:#1f1a2b;border-color:light-dark(#7f2816,#fff)}
  .traveller{position:absolute;width:44px;margin:-58px 0 0 -22px;color:light-dark(#2a1d12,#fff3d6);filter:drop-shadow(0 0 2px light-dark(#fff8e6,#000)) drop-shadow(0 0 2px light-dark(#fff8e6,#000));pointer-events:none;z-index:3}
  .traveller.home{margin-top:-36px}
  .traveller path{fill:currentColor}
  :global(.journey:has(.land.space)) .traveller{color:#fff3d6;filter:drop-shadow(0 0 3px #000)}
  .panel{flex:none;padding:8px var(--gutter) calc(12px + env(safe-area-inset-bottom));background:var(--bg)}
  .note{margin:0 0 6px;padding:7px 10px;border-radius:8px;background:var(--accent-soft);font-size:14px;line-height:1.4}
  .place{display:flex;align-items:center;justify-content:space-between;width:100%;min-height:44px;padding:2px 0;border:0;background:transparent;box-shadow:none;color:var(--ink);text-align:left}
  .place strong{display:block;font-size:18px;line-height:1.25}
  .place small{display:block;color:var(--muted);font-size:12.5px}
  .choice{min-height:108px}
  .choice p{margin:0 0 4px;font-size:14.5px;line-height:1.45}
  .choice .ask{color:var(--muted);font-size:13.5px}
  .go{margin-top:6px}
  :global([data-look="fun"]) .panel{border-radius:0 0 12px 12px;padding-bottom:14px}
  :global([data-look="fun"]) .journey .place{border:0;box-shadow:none;background:transparent}
  :global([data-look="fun"]) .journey .scroller{border-block:2px solid var(--edge)}
  :global([data-look="fun"]) .journey .stop{border-color:var(--edge)}
  :global([data-look="fun"]) .journey .stop.ready{box-shadow:2px 3px 0 var(--edge)}
  :global([data-look="boring"]) .journey .stop{background:var(--surface);color:var(--ink);border-color:var(--line-strong)}
  :global([data-look="boring"]) .journey .stop.ready{border-color:var(--ink)}
  :global([data-look="boring"]) .journey .stop:is(.done,.aimed){background:var(--ink);color:var(--bg)}
  :global([data-look="boring"]) .journey .road{stroke:var(--line-strong)}
  :global([data-look="boring"]) .journey .road:is(.open,.gone){stroke:var(--ink)}
  :global([data-look="boring"]) .journey .traveller{color:var(--ink);filter:none}
  @media(prefers-reduced-motion:no-preference){.stop.ready:not(.aimed){animation:j-call 1.9s ease-in-out infinite}@keyframes j-call{50%{transform:scale(1.09)}}.road.open{animation:j-run 1.4s linear infinite}@keyframes j-run{to{stroke-dashoffset:-11}}}
</style>
