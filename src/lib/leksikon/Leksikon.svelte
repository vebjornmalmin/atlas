<script>
  // Everything the page shows of the encyclopedia: a page to read, the search, or the front under Emner.
  import Article from './Article.svelte';
  import Lists from './Lists.svelte';
  import Search from './Search.svelte';
  import Topics from './Topics.svelte';
  import Guard from './Guard.svelte';
  import {articleFor} from './article.js';
  import {openAnswers} from './cards.js';
  import {addSearch, clearRead, clearSearches, isSaved, noteRead, readPlace, removeSearch, setSaved} from './record.js';
  import {isList} from './place.js';
  import {randomPage} from './kit.js';
  import {sourceQueries} from '../source-loading.js';
  let {mode, kit, shelf, page = null, back = 'Atlas', query = '', now, progress, states = [], reviews = [], targets = [], maps = [], owned = null, question = null, closed = [], busy = false, focusUnitId = '', canMap, hasGraph = false, fetchNote = '',
    view = $bindable({letter: 'A', group: '', filter: '', domain: ''}), onback, onopen, oncard, onquery, onreturn, onpass, onstart, onreview, onmap, onfocus, onpractise, onfetch, onlens, onlisten = null} = $props();
  let record = $derived(shelf.record), library = $derived(kit.library);
  let today = $derived(new Date(now));
  let open = $derived(openAnswers({evidence: progress?.evidence, states, reviews, targets: library.targets, closed, now: today}));
  let article = $derived(mode === 'page' && page && !isList(page.id) ? articleFor(library, page.id) : null);
  let saved = $derived(page ? isSaved(record, page.id) : false);
  // The unfinished place is read once, when the page is opened; the place that is saved while reading must not move it.
  let resume = $derived.by(() => { if (!article || !shelf.ready || page.y || page.card) return null; if (!started.has(page)) started.set(page, readPlace(record, page.id)); const place = started.get(page); return place && !place.done && place.share > .1 && place.share < .97 ? place : null; });
  const started = new WeakMap();
  let targetCount = $derived(article?.kind === 'entity' ? targets.filter(target => target.entityId === article.id).length : 0);
  let contents = $state(false), section = $state(''), share = $state(0), scrolled = $state(0);
  let parts = $derived(article ? article.sections.filter(item => item.type !== 'sources' || item.sources.length) : []);
  let gate = $derived(Boolean(question && (mode === 'search' ? query.trim().length > 1 : mode === 'page' && !isList(page?.id))));
  $effect(() => { page?.id; contents = false; share = 0; section = ''; });
  function goTo(id) { contents = false; const target = document.getElementById(`del-${id}`); if (!target) return; const details = target.querySelector('details'); if (details) details.open = true; target.scrollIntoView({block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'}); }
  function change(what, id, on) { if (what === 'save') void shelf.change(value => setSaved(value, id, on)); }
  function clear(what) { void shelf.change(value => what === 'read' ? clearRead(value) : clearSearches(value)); }
  const random = () => { const id = randomPage(library, {avoid: record.read.slice(0, 40).map(item => item.id)}); if (id) onopen(id); };
</script>

<svelte:window bind:scrollY={scrolled} onkeydown={event => { if (event.key === 'Escape') contents = false; }} />

{#if mode === 'topics'}
  <Topics {kit} {record} {progress} now={today} bind:domain={view.domain} {onopen} onrandom={random} />
{:else if mode === 'search'}
  {#if gate}<Guard {question} {onreturn} {onpass} />
  {:else}<Search {kit} {query} {record} {open} {owned} {closed} bind:group={view.filter} {onopen} {oncard} {onquery} onremember={text => void shelf.change(value => addSearch(value, text))} onforget={text => void shelf.change(value => removeSearch(value, text))} onclear={clear} />{/if}
{:else if page}
  <div class="lx-bar" class:is-stuck={scrolled > 70}>
    <button class="s-back" onclick={onback}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m14.5 6-6 6 6 6"/></svg><span class="sr-only">Tilbake til </span><span>{back}</span></button>
    {#if article && !gate}
      {#if parts.length > 2}<button class="lx-bar-button" aria-expanded={contents} aria-controls="lx-innhold" onclick={() => contents = !contents}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M5 12h14M5 17h9"/></svg><span>Innhold</span></button>{/if}
      <button class="lx-bar-button lx-save" aria-pressed={saved} aria-label={saved ? 'På leselisten. Trykk for å fjerne' : 'Legg på leselisten'} onclick={() => change('save', page.id, !saved)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.500h10v15l-5-3.500-5 3.500z"/></svg></button>
      <span class="lx-read" style={`transform:scaleX(${share})`} aria-hidden="true"></span>
      {#if contents}<nav id="lx-innhold" class="lx-contents" aria-label="Innhold">{#each parts as item}<button aria-current={item.id === section ? 'location' : undefined} onclick={() => goTo(item.id)}>{item.title}</button>{/each}</nav>{/if}
    {/if}
  </div>
  {#if gate}<Guard {question} {onreturn} {onpass} />
  {:else if isList(page.id)}<Lists id={page.id} {kit} {record} now={today} bind:letter={view.letter} bind:group={view.group} {busy} {fetchNote} {onopen} onrecord={change} onclear={clear} {onfetch} />
  {:else if article}
    {#key page.id}<Article {article} {library} {maps} {open} focus={page.card} {resume} {progress} {busy} {focusUnitId} {targetCount} canFetch={article.kind === 'entity' && sourceQueries(library.byId.get(article.id), kit.data.sources).length > 0} {fetchNote} {canMap} {hasGraph}
      {onopen} onplace={(id, place) => void shelf.change(value => noteRead(value, id, place))} onsection={(id, part) => { section = id; share = part; }} {onstart} {onreview} {onmap} {onfocus} {onpractise} {onfetch} {onlens} {onlisten} />{/key}
  {:else}<div class="lx-empty"><h1>Finner ikke siden</h1><p>Oppslaget er ikke med i det innholdet som er installert nå.</p><button class="secondary" onclick={onback}>Tilbake</button></div>{/if}
{/if}
