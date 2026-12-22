<script>
  // The stops that are not a question: a guardian who announces what is coming, a resting place, a market, a find and
  // the things that happen on the way. Every price and every risk is written on the button.
  import Scene from './Scene.svelte';
  import Pick from './Pick.svelte';
  import {itemById, SELL_PRICE} from './items.js';
  import {eventById} from './events.js';
  import {stageOf} from './map.js';
  import {RULES, buyPrice, carries, closed, foodPrice, guardianToll, maxFood, restFood} from './engine.js';
  let {run, route, place, unitTitle, busy = false, onact} = $props();
  let scene = $derived(run.scene);
  let event = $derived(scene.type === 'event' ? eventById(scene.id) : null);
  let guardian = $derived(scene.type === 'guardian' ? route.stages[stageOf(run.path.length - 1).stage].guardian : null);
  let retries = $derived(Math.min(RULES.retries, run.missed.length));
  const amount = (count, one, many) => `${count} ${count === 1 ? one : many}`;
  const mynter = count => amount(count, 'mynt', 'mynter');
  const FOUND = {
    start: ['Klar til å dra', 'Hva tar du med?', 'Du får med deg én ting hjemmefra. Resten må du finne på veien.'],
    find: ['Funn', 'Du finner noe', 'Du kan ta med én av dem.'],
    hard: ['Belønning', 'Du har gjort deg fortjent til noe', 'Velg én av gjenstandene.'],
    guardian: ['Forbi vokteren', 'Vokteren har noe til deg', 'Velg én av gjenstandene.']
  };
</script>

{#if scene.type === 'choose'}
  {@const [eyebrow, title, text] = FOUND[scene.from]}
  <Scene kind={scene.from === 'guardian' ? 'guardian' : scene.from === 'start' ? 'event' : 'find'} by={route.traveller} />
  <p class="eyebrow">{eyebrow}</p><h1 class="title" tabindex="-1">{title}</h1>
  <p class="lead">{text}{scene.food ? ` Alt var riktig, så du får også ${scene.food} proviant.` : ''}</p>
  <Pick {run} offers={scene.offers} {busy} instead={scene.coins ? `Ta ${scene.coins} mynter i stedet` : ''} ontake={(item, drop) => onact({type: 'choose', item, drop})} oninstead={() => onact({type: 'choose'})} />
{:else if scene.type === 'guardian'}
  <Scene kind="guardian" by={route.traveller} />
  <p class="eyebrow">Vokter · {place.name}</p><h1 class="title" tabindex="-1">{guardian.name}</h1>
  <p class="lead">{guardian.line}</p>
  <dl class="facts"><div><dt>Emne</dt><dd>{unitTitle(run.map[run.path.length - 1][0].unitId)}</dd></div><div><dt>Spørsmål</dt><dd>{scene.total}, og de blir vanskeligere</dd></div><div><dt>For å passere</dt><dd>Høyst ett galt svar. Ellers må du betale {guardianToll(run)} proviant.</dd></div></dl>
  {#if run.missed.length}<p class="lead">Først får du prøve et kort du har bommet på, så du kan vinne tilbake det du tapte.</p>{/if}
  <button class="primary" disabled={busy} onclick={() => onact({type: 'begin'})}>Begynn</button>
{:else if scene.type === 'rest'}
  <Scene kind="rest" by={route.traveller} />
  <p class="eyebrow">{route.rest} · {place.name}</p><h1 class="title" tabindex="-1">{scene.slept || scene.practised ? 'Du rekker én ting til' : 'Tid for en pause'}</h1>
  {#if run.note}<p class="told" role="status">{run.note}</p>{/if}
  <p class="lead">{scene.left > 1 ? 'Kaffekjelen er med, så du rekker to ting.' : scene.slept || scene.practised ? 'Hva bruker du resten av kvelden på?' : 'Du rekker én ting før du må videre.'}</p>
  <div class="choices">
    {#if !scene.slept}<button class="choice" disabled={busy || run.food >= maxFood(run)} onclick={() => onact({type: 'sleep'})}><strong>Hvil</strong><span>{run.food >= maxFood(run) ? 'Sekken er alt full av proviant.' : `Gir ${Math.min(restFood(run), maxFood(run) - run.food)} proviant.`}</span></button>{/if}
    {#if !scene.practised}<button class="choice" disabled={busy || !run.missed.length} onclick={() => onact({type: 'practise'})}><strong>Ta igjen kort du har bommet på</strong><span>{retries ? `Du får prøve ${retries === 1 ? 'kortet' : `${retries} kort`} på nytt. Riktig gir tilbake det kortet kostet. Galt koster ingenting her.` : 'Du har ingen kort å ta igjen.'}</span></button>{/if}
    <button class="secondary" disabled={busy} onclick={() => onact({type: 'leave'})}>Gå videre</button>
  </div>
{:else if scene.type === 'market'}
  {@const stock = scene.stock.filter(id => !scene.sold.includes(id) && !run.items.includes(id))}
  <Scene kind="market" by={route.traveller} />
  <p class="eyebrow">{route.market} · {place.name}</p><h1 class="title" tabindex="-1">Du har {mynter(run.coins)}</h1>
  <div class="choices">
    <button class="choice" disabled={busy || scene.food >= RULES.buy.times || run.coins < foodPrice(run) || run.food >= maxFood(run)} onclick={() => onact({type: 'buy', item: 'food'})}><strong>{RULES.buy.food} proviant for {mynter(foodPrice(run))}</strong><span>{scene.food >= RULES.buy.times ? 'Utsolgt.' : run.food >= maxFood(run) ? 'Du har ikke plass til mer.' : `${RULES.buy.times - scene.food} igjen.`}</span></button>
    {#if carries(run, 'byttevare')}<button class="choice" disabled={busy} onclick={() => onact({type: 'sell'})}><strong>Selg byttevaren</strong><span>Du får {SELL_PRICE} mynter.</span></button>{/if}
  </div>
  {#if stock.length}
    <h2 class="s-label">Gjenstander</h2>
    {#key `${stock.join()}${run.items.join()}`}<Pick {run} offers={stock} {busy} button="Kjøp" price={id => buyPrice(run, id)} instead="Gå videre" ontake={(item, drop) => onact({type: 'buy', item, drop})} oninstead={() => onact({type: 'next'})} />{/key}
  {:else}<p class="lead">Boden er tom.</p><button class="primary" disabled={busy} onclick={() => onact({type: 'next'})}>Gå videre</button>{/if}
{:else if event}
  <Scene kind="event" by={route.traveller} />
  <p class="eyebrow">På veien · {place.name}</p><h1 class="title" tabindex="-1">{event.title}</h1>
  {#if !scene.done}
    <p class="lead">{event.text}</p>
    <div class="choices">{#each event.choices as choice, index}{@const why = closed(run, choice)}<button class="choice" disabled={busy || Boolean(why)} onclick={() => onact({type: 'decide', choice: index})}><strong>{choice.label}</strong><span>{why ? `${why}.` : carries(run, 'firklover') && choice.chance ? `${choice.note} Med firkløveren går det bra.` : choice.note}</span></button>{/each}</div>
  {:else}
    <p class="lead">{scene.done.text}</p>
    {#if scene.done.food || scene.done.coins || scene.done.lost}<ul class="got">{#if scene.done.food}<li>{scene.done.food > 0 ? '+' : '−'}{Math.abs(scene.done.food)} proviant</li>{/if}{#if scene.done.coins}<li>{scene.done.coins > 0 ? '+' : '−'}{amount(Math.abs(scene.done.coins), 'mynt', 'mynter')}</li>{/if}{#if scene.done.lost}<li>Du ga bort: {itemById(scene.done.lost)?.name}</li>{/if}</ul>{/if}
    {#if scene.done.item}<Pick {run} offers={[scene.done.item]} {busy} instead="La den ligge" ontake={(item, drop) => onact({type: 'gift', item, drop})} oninstead={() => onact({type: 'gift'})} />
    {:else}<button class="primary" disabled={busy} onclick={() => onact({type: 'next'})}>Gå videre</button>{/if}
  {/if}
{/if}

<style>
  .title{margin:0 0 8px;font-size:27px;outline:none}
  .lead{margin:0 0 16px;font-size:16px;line-height:1.5;color:var(--ink)}
  .told{margin:0 0 10px;padding:8px 11px;border-radius:8px;background:var(--accent-soft);font-size:14.5px}
  .choices{display:grid;gap:9px;margin:0 0 18px}
  .choice{display:block;width:100%;min-height:62px;padding:11px 14px;border:1px solid var(--line-strong);border-radius:var(--r-m);background:var(--surface);color:var(--ink);text-align:left;font-weight:400}
  .choice strong{display:block;font-size:16.5px;line-height:1.3}
  .choice span{display:block;margin-top:2px;color:var(--muted);font-size:14px;line-height:1.4}
  .choice:disabled{opacity:.6}
  .facts{margin:0 0 16px;border-top:1px solid var(--line)}
  .facts div{display:grid;grid-template-columns:104px minmax(0,1fr);gap:10px;padding:9px 0;border-bottom:1px solid var(--line);font-size:15px;line-height:1.4}
  .facts dt{color:var(--muted)}.facts dd{margin:0;font-weight:600}
  .got{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 18px;padding:0;list-style:none}
  .got li{padding:5px 12px;border-radius:8px;background:var(--accent-soft);font-size:15px;font-weight:650}
  :global([data-look="fun"]) .choice{border:2px solid var(--edge);box-shadow:var(--shadow)}
  :global([data-look="fun"]) .choice:disabled{box-shadow:none}
  :global([data-look="fun"]) .choice:active:not(:disabled){transform:translate(2px,2px);box-shadow:1px 1px 0 var(--edge)}
</style>
