<script>
  // Every riddle up to yesterday, newest first. The answer stands only by those that are finished.
  import {onMount} from 'svelte';
  import {openState, readResult, shown} from './engine.js';
  import {CLUES, dateLabel, dayOf, monthLabel} from './schedule.js';
  import {riddleById} from './riddles/index.js';
  let {record, today, clock, onopen} = $props();
  let heading;
  onMount(() => heading?.focus({preventScroll: true}));
  let months = $derived.by(() => {
    const list = [];
    for (let n = today - 1; n >= 1; n--) {
      const label = monthLabel(dayOf(n)), result = readResult(record, n), open = openState(record, n);
      if (list.at(-1)?.label !== label) list.push({label, rows: []});
      list.at(-1).rows.push({n, name: result ? riddleById.get(result.id)?.name || '' : '', line: result ? result.clues ? `Løst på ledetråd ${result.clues}` : 'Ikke løst' : open ? `Påbegynt, ${shown(open)} av ${CLUES} ledetråder` : 'Ikke spilt'});
    }
    return list;
  });
</script>

<h1 tabindex="-1" bind:this={heading}>Tidligere gåter</h1>
<p class="lead">Spill dem når du vil. De teller i statistikken, men gir ingen kiste.</p>
{#each months as month (month.label)}
  <h2 class="s-label">{month.label}</h2>
  {#each month.rows as row (row.n)}<button class="entity-row" onclick={() => onopen(row.n)}><span><strong>{dateLabel(row.n, clock)}{row.name ? `: ${row.name}` : ''}</strong><small>{row.line}</small></span></button>{/each}
{:else}<p class="s-meta">Dette er den første gåten. I morgen ligger den her.</p>{/each}

<style>
  h1:focus{outline:none}
  .lead{margin:8px 0 14px;color:var(--muted);font-size:15.5px}
  h2::first-letter{text-transform:uppercase}
</style>
