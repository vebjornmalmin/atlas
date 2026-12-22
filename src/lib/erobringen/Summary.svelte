<script>
  // The end of a game: who won, the map as it ended, what was learned, and the way to practise the rest. Built from the saved
  // summary, so it is still here after a restart.
  import {onMount} from 'svelte';
  import Board from './Board.svelte';
  import Mark from './Mark.svelte';
  import {MAX_STEP, ME, RULES, nameOf, winKey} from './engine.js';
  import {LANDS, regionById} from './lands.js';
  import {list} from './sides.js';
  let {summary, record, deck, world, look, reward = null, rewardNote = '', busy = false, onpractise, onagain, ondone} = $props();
  let won = $derived(summary.status === 'won'), top = $derived(summary.table[0]), mine = $derived(summary.table.find(row => row.side === ME));
  let regained = $derived(summary.regained.filter(deck.has)), practise = $derived(summary.practise.filter(deck.has));
  let first = $derived(won && (record.best.verden?.cleared || 0) === summary.step && record.finished.filter(item => item.step === summary.step && item.status === 'won').length === 1);
  let board = $derived(Object.fromEntries(LANDS.map(land => [land.id, [summary.owners?.[land.id] || '', 1]])));
  let heading;
  onMount(() => { window.scrollTo({top: 0, behavior: 'instant'}); heading?.focus({preventScroll: true}); });
</script>

<div class="session-view s-summary end">
  <header class="s-summary-head"><p class="eyebrow">Erobringen · trinn {summary.step}</p><h1 tabindex="-1" bind:this={heading}>{won ? 'Du vant' : summary.status === 'left' ? 'Spillet er avsluttet' : `${nameOf(top.side)} vant`}</h1><p class="s-sub">{summary.status === 'left' ? `Du ga deg i runde ${summary.round} med ${mine.points} poeng.` : summary.half ? `${won ? 'Du' : nameOf(top.side)} fikk ${RULES.half} land i runde ${summary.round}, og da er spillet over.` : won ? `Flest poeng etter ${summary.round} runder: ${mine.points}.` : `${top.points} poeng mot dine ${mine.points}.`}</p></header>
  {#if world}<div class="map"><Board {world} {look} {board} still label="Kartet da spillet sluttet" /></div>{/if}
  <table><tbody>{#each summary.table as row (row.side)}<tr class:me={row.side === ME}><th scope="row"><Mark side={row.side} size={20} /> {nameOf(row.side)}{#if row.regions.length}<small>Hele {list(row.regions.map(id => regionById(id)?.name).filter(Boolean))}</small>{/if}</th><td>{row.lands} land</td><td><strong>{row.points}</strong> poeng</td></tr>{/each}</tbody></table>
  <div class="s-results" role="group" aria-label="Svarene dine"><span><strong>{summary.right}</strong>riktige med en gang</span><span><strong>{summary.regained.length}</strong>tatt igjen</span><span><strong>{practise.length}</strong>å øve på</span></div>
  {#if won}{@render reward?.(winKey(summary))}{#if rewardNote}<p class="s-meta waits">{rewardNote}</p>{/if}{/if}
  {#if first && summary.step < MAX_STEP}<p class="opened"><strong>Trinn {summary.step + 1} er åpnet.</strong> De andre svarer bedre der.</p>{/if}
  {#if regained.length}<h2 class="s-label">Dette tok du igjen</h2><ul class="cards">{#each regained as id (id)}<li><span>{deck.card(id).prompt}</span><strong>{deck.card(id).answer}</strong></li>{/each}</ul>{/if}
  {#if practise.length}<h2 class="s-label">Dette kan du øve mer på</h2><ul class="cards">{#each practise as id (id)}<li>{deck.card(id).prompt}</li>{/each}</ul>{/if}
  <div class="s-end-actions">
    {#if practise.length}<button class="primary" disabled={busy} onclick={() => onpractise(practise, 'Erobringen')}>Øv på {practise.length === 1 ? 'kortet' : `${practise.length} kort`} i en vanlig quiz</button>{/if}
    <button class={practise.length ? 'secondary' : 'primary'} disabled={busy} onclick={onagain}>Nytt spill</button>
    <button class="quiet" disabled={busy} onclick={ondone}>Ferdig for nå</button>
  </div>
</div>

<style>
  .end h1:focus{outline:none}
  .map{display:flex;height:200px;margin:0 0 14px;border:1px solid var(--line-strong);border-radius:var(--r-m);overflow:hidden}
  :global([data-look="fun"]) .map{border:2px solid var(--edge)}
  table{width:100%;margin:0 0 18px;border-collapse:collapse;font-size:15.5px;font-variant-numeric:tabular-nums}
  th,td{padding:9px 2px;border-bottom:1px solid var(--line);text-align:right;vertical-align:top;font-weight:500}
  th{text-align:left;font-weight:600}
  td{padding-left:12px;white-space:nowrap}
  .me th{font-weight:800}
  th small{display:block;padding-left:26px;color:var(--muted);font-size:13px;font-weight:500}
  .waits{margin:0 0 16px;font-size:14px}
  .opened{margin:0 0 18px;padding:11px 14px;border-radius:var(--r-m);background:var(--accent-soft);font-size:15.5px}
  .cards{margin:0 0 20px;padding:0;list-style:none;border-top:1px solid var(--line)}
  .cards li{padding:10px 0;border-bottom:1px solid var(--line);font-size:15px;line-height:1.4}
  .cards span{display:block;color:var(--muted);font-size:14px}
  .cards strong{display:block;font-weight:650}
</style>
