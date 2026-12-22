<script>
  // Atlas → Emner: the way into the encyclopedia. The subjects with their topics, and above them the other ways to wander.
  import {pageTitle} from './article.js';
  import {onDay} from './today.js';
  import {readingList} from './record.js';
  import TopicRows from './TopicRows.svelte';
  let {kit, record, progress, now, domain = $bindable(''), onopen, onrandom} = $props();
  let library = $derived(kit.library), domains = $derived([...library.domains.values()].sort((a, b) => a.order - b.order));
  let saved = $derived(readingList(record).filter(item => pageTitle(library, item.id)));
  let unfinished = $derived(record.read.find(item => !item.done && item.share > .08 && item.share < .95 && pageTitle(library, item.id)));
  let day = $derived(onDay(kit.days, now));
  let first = $derived(day.events[0] ? `${day.events[0].year}: ${pageTitle(library, day.events[0].page)}` : day.born.length ? `${day.born[0].year}: ${day.born[0].text} ble født` : '');
  const percent = row => row?.total ? Math.round(100 * row.correct / row.total) : 0;
</script>

<div class="atlas-emner lx-front">
  <h2 class="sr-only">Emner</h2>
  <div class="lx-ways">
    <button onclick={() => onopen('liste:a-aa')}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 17 7 7l3.5 10M4.7 13.7h4.6M14 7h6l-6 10h6"/></svg>A–Å</button>
    <button onclick={() => onopen('liste:leseliste')}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5h10v15l-5-3.5-5 3.5z"/></svg>Leseliste{#if saved.length}<span class="sr-only">, </span><b>{saved.length}</b>{/if}</button>
    <button onclick={() => onopen('liste:lest')}><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/></svg>Lest</button>
    <button onclick={onrandom}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h3c4 0 6 10 10 10h3M4 17h3c1.5 0 2.7-1.4 3.8-3.2M13.2 10.2C14.300 8.400 15.500 7 17 7h3M17.500 4.500 20 7l-2.500 2.500M17.500 14.500 20 17l-2.500 2.500"/></svg>Tilfeldig</button>
  </div>
  {#if unfinished}<button class="lx-row lx-continue" onclick={() => onopen(unfinished.id)}><span><small>Fortsett å lese</small><strong>{pageTitle(library, unfinished.id)}</strong></span></button>{/if}
  {#if first}<button class="lx-row lx-day" onclick={() => onopen('liste:dagen')}><span><small>På denne dagen, {day.label}</small><strong>{first}</strong></span></button>{/if}
  {#each domains as item (item.id)}
    {@const row = progress.domains.get(item.id)}
    <section class="card domain-card">
      <button class="domain-header" aria-expanded={domain === item.id} onclick={() => domain = domain === item.id ? '' : item.id}>
        <span><strong>{item.title}</strong><small class="muted">{row.started ? `${row.complete} av ${row.units} gjennomført · ${percent(row)} % riktig` : `${row.units} emner`}</small></span>
        <span class="bar small"><span style={`width:${percent(row)}%`}></span></span>
      </button>
      {#if domain === item.id}<p class="muted domain-description">{item.description}</p><TopicRows units={item.unitIds.map(id => library.units.get(id)).filter(Boolean)} {progress} onopen={id => onopen(`unit:${id}`)} />{/if}
    </section>
  {/each}
</div>
