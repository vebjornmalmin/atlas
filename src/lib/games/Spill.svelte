<script>
  // The Spill tab: the games that can be played alone. A game in progress comes first. Opening one loads its component,
  // which then has the whole tab until it is closed.
  import {onMount} from 'svelte';
  import Motif from './Motif.svelte';
  import {GAMES, gameById} from './registry.js';
  import {loadRecord} from './record.js';
  let {db, open = $bindable(''), onstate = () => {}, ...game} = $props();
  let records = $state.raw({}), ready = $state(false), failed = $state(false);
  let current = $derived(gameById(open));
  let started = $derived(GAMES.filter(item => records[item.id]?.run).sort((a, b) => String(records[b.id].run.updatedAt || '').localeCompare(String(records[a.id].run.updatedAt || ''))));
  let component = $state.raw(null);
  $effect(() => {
    const wanted = current;
    component = null; failed = false;
    if (!wanted) { onstate(null); void refresh(); return; }
    wanted.load().then(module => { if (current === wanted) component = module.default; }, () => { failed = true; });
  });
  async function refresh() {
    try { records = Object.fromEntries(await Promise.all(GAMES.map(async item => [item.id, (await loadRecord(db, item.id)).record]))); } catch { /* The games are listed without their progress; opening one tells what is wrong. */ }
    ready = true;
  }
  function choose(id) { open = id; window.scrollTo(0, 0); }
  function close() { open = ''; window.scrollTo(0, 0); }
  onMount(() => () => onstate(null));
  const wins = item => { if (item.tally) return records[item.id] ? item.tally(records[item.id]) : ''; const count = records[item.id]?.wins.length || 0; return count ? `${count} ${count === 1 ? 'seier' : 'seire'}` : ''; };
</script>

{#if current}
  {#if component}{@const Game = component}<Game {db} {onstate} onclose={close} {...game} />
  {:else if failed}<h1>{current.title}</h1><p>Spillet kunne ikke hentes. Åpne Atlas med nett én gang, og prøv igjen.</p><button class="secondary" onclick={close}>Tilbake til Spill</button>
  {:else}<p class="muted" aria-busy="true">Åpner {current.title} …</p>{/if}
{:else}
  <div class="today">
    <header class="t-head"><h1>Spill</h1></header>
    <p class="lead">Spill du spiller alene. De påvirker ikke repetisjonene dine.</p>
    {#if ready}
      {#each started as item (item.id)}
        <div class="t-chapter t-resume"><p class="eyebrow">Påbegynt</p><h2>{item.title}</h2><p class="t-sub">{item.resume(records[item.id].run)}</p><div class="t-actions"><button class="primary" onclick={() => choose(item.id)}>Fortsett</button></div></div>
      {/each}
      <div class="games">
        {#each GAMES.filter(item => !started.includes(item)) as item (item.id)}
          <button class="game" onclick={() => choose(item.id)}><Motif name={item.motif} /><span class="words"><strong>{item.title}</strong><span>{item.line}</span><small>{[item.minutes, wins(item)].filter(Boolean).join(' · ')}</small></span></button>
        {/each}
      </div>
    {/if}
  </div>
{/if}

<style>
  .lead{margin:0 0 16px;font-size:15.5px;line-height:1.5;color:var(--muted)}
  .games{display:grid;gap:14px}
  .game{display:flex;align-items:center;gap:15px;width:100%;padding:14px;border:1px solid var(--line-strong);border-radius:var(--r-l);background:var(--surface);color:var(--ink);text-align:left;font-weight:400}
  .game :global(.motif){flex:none}
  .words strong{display:block;font-size:20px;line-height:1.3}
  .words span{display:block;margin-top:3px;font-size:15px;line-height:1.42}
  .words small{display:block;margin-top:6px;color:var(--muted);font-size:13.5px}
  :global([data-look="fun"]) .game{border:2px solid var(--edge);box-shadow:var(--shadow-l)}
  :global([data-look="fun"]) .game :global(.motif){border:2px solid var(--edge)}
  :global([data-look="fun"]) .game:active{transform:translate(3px,3px);box-shadow:1px 1px 0 var(--edge)}
</style>
