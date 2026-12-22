<script module>
  const kept = new Map();
</script>

<script>
  // One page to read. Everything on it comes from article.js; this file only decides how it looks.
  import {onMount, tick} from 'svelte';
  import Flag from '../Flag.svelte';
  import Pieces from './Pieces.svelte';
  import MiniMap from './MiniMap.svelte';
  import Questions from './Questions.svelte';
  import TopicRows from './TopicRows.svelte';
  import {pageTitle, pageLine} from './article.js';
  import {STEP_LABELS} from '../core-curriculum.js';
  import {UNIT_STATUS} from '../progression.js';
  import {minutesFor, wordsIn, worthHearing} from '../lytt/parts.js';
  let {article, library, maps = [], open, focus = '', resume = null, progress = null, busy = false, focusUnitId = '', targetCount = 0, canFetch = false, fetchNote = '', canMap = () => false, hasGraph = false,
    onopen, onplace, onstart, onreview, onmap, onfocus, onpractise, onfetch, onlens, onsection = () => {}, onlisten = null} = $props();
  // Answers asked for stay open while the app is, also when another page has been read in between.
  let shown = $state(kept.get(article.id) || new Set());
  $effect(() => { kept.set(article.id, shown); });
  let full = $state({});
  let root = $state();
  let resumed = $state(false);
  let row = $derived(article.unitId ? progress?.units.get(article.unitId) : null);
  let cards = $derived(article.sections.find(section => section.type === 'cards'));
  let folded = $derived(cards ? cards.groups.flatMap(group => group.cards).filter(card => !open(card.id) && !shown.has(card.id)) : []);
  const ROWS = 6;
  const limit = key => full[key] || ROWS;
  const more = (key, total) => { full = {...full, [key]: Math.min(total, limit(key) + 60)}; };
  const world = $derived(maps.find(map => map.id === 'world')), norway = $derived(maps.find(map => map.id === 'norway'));
  const regionsOf = section => section.map === 'norway' ? norway?.regions.filter(region => section.labels.includes(region.label)).map(region => region.id) : section.regions;

  // Which part is being read, and how far down. Saved a little after the reader stops scrolling, and when the page is left.
  let timer, since = Date.now(), place = {section: '', share: 0, done: false}, moved = false;
  function measure() {
    if (!root) return;
    const end = root.getBoundingClientRect().bottom + window.scrollY - window.innerHeight, sections = [...root.querySelectorAll('[data-section]')];
    const current = sections.filter(section => section.getBoundingClientRect().top < window.innerHeight * .35).at(-1);
    const share = end <= 0 ? 1 : Math.min(1, Math.max(0, window.scrollY / end));
    // The sources at the end are not part of the reading.
    const sources = root.querySelector('[data-section="kilder"]'), done = Boolean(sources && sources.getBoundingClientRect().top < window.innerHeight);
    place = {section: current?.dataset.section || '', share, done: place.done || done && moved};
    onsection(place.section, share);
  }
  const keep = () => { clearTimeout(timer); if (moved || Date.now() - since > 3000) onplace(article.id, place); };
  function scrolled() { if (window.scrollY > 40) moved = true; measure(); clearTimeout(timer); timer = setTimeout(keep, 1200); }
  onMount(() => {
    const hidden = () => { if (document.visibilityState === 'hidden') keep(); };
    measure(); timer = setTimeout(keep, 3200);
    window.addEventListener('scroll', scrolled, {passive: true}); document.addEventListener('visibilitychange', hidden);
    if (focus) void showCard();
    return () => { window.removeEventListener('scroll', scrolled); document.removeEventListener('visibilitychange', hidden); keep(); };
  });
  async function showCard() { await tick(); requestAnimationFrame(() => root?.querySelector(`[data-card="${CSS.escape(focus)}"]`)?.scrollIntoView({block: 'center'})); }
  function carryOn() { resumed = true; const end = root.getBoundingClientRect().bottom + window.scrollY - window.innerHeight; window.scrollTo({top: Math.max(0, end * resume.share), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'}); }
  const sectionTitle = id => article.sections.find(section => section.id === id)?.title || '';
  const showAll = () => { shown = new Set([...shown, ...folded.map(card => card.id)]); };
</script>

{#snippet picture(item)}
  {@const known = !item.card || open(item.card) || shown.has(item.card)}
  <figure class="lx-figure"><img src={item.url} alt={known ? `${item.title} av ${item.artist}` : 'Maleri fra emnet'} width={item.width} height={item.height} loading="lazy">
    <figcaption>{#if known}<strong>{item.title}</strong>, {item.artist}, {item.year}. {item.context} <span class="lx-credit">{item.credit}. <a href={item.sourceUrl} target="_blank" rel="noreferrer">Bildekilde</a></span>
    {:else}<button class="lx-show" onclick={() => { shown = new Set([...shown, item.card]); }}>Vis tittel og kunstner</button>{/if}</figcaption></figure>
{/snippet}
{#snippet pageRow(id, note = '')}
  <button class="lx-row" onclick={() => onopen(id)}><span><strong>{pageTitle(library, id)}</strong>{#if note}<small>{note}</small>{/if}</span></button>
{/snippet}

<article class="lx-article" bind:this={root} lang="nb">
  <header class="lx-head">
    <p class="eyebrow">{#if article.kind === 'topic'}<button class="lx-crumb" onclick={() => onopen(`fag:${article.domainId}`)}>{article.eyebrow}</button>{:else}{article.eyebrow}{/if}{#if article.years}{' '}· {article.years}{/if}</p>
    <h1>{#if article.iso2}<Flag iso2={article.iso2} size="medium" />{/if}{article.title}</h1>
    {#if article.lead.some(part => part.text)}<p class="lx-lead"><Pieces parts={article.lead} {onopen} /></p>{/if}
  </header>

  {#if resume && !resumed}<button class="lx-resume" onclick={carryOn}><span>Fortsett der du slapp</span><small>{sectionTitle(resume.section) || `${Math.round(resume.share * 100)} % lest`}</small></button>{/if}

  {#if onlisten && worthHearing(article)}<button class="secondary lx-listen" onclick={() => onlisten(article.id)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13.500a8 8 0 0 1 16 0M4 13.500v3.500a2 2 0 0 0 2 2h1.500v-6H4.500M20 13.500v3.500a2 2 0 0 1-2 2h-1.500v-6h3"/></svg>Lytt til artikkelen · {minutesFor(wordsIn(article))} min</button>{/if}

  {#if article.kind === 'topic' && row}
    <div class="lx-status">
      <p><strong>{UNIT_STATUS[row.status].label}</strong><span>{row.attempted ? `${row.correct} av ${row.total} riktig sist` : `${row.total} kort å øve på`}</span></p>
      {#if row.attempted}<div class="lx-steps" aria-hidden="true">{#each [1, 2, 3, 4] as step}{#if row.steps[step].total}<span><i style={`width:${100 * row.steps[step].correct / row.steps[step].total}%`}></i><small>{STEP_LABELS[step]}</small></span>{/if}{/each}</div>{/if}
      {#if row.unseen.length}<button class="primary" disabled={busy} onclick={() => onstart(article.unitId)}>{row.status === 'new' ? 'Øv på emnet' : `Fortsett · ${row.unseen.length} nye kort`}</button>
      {:else}<button class="primary" disabled={busy} onclick={() => onreview(article.unitId)}>Øv på emnet{row.weak.length ? ` · ${row.weak.length} å styrke` : ''}</button>{/if}
    </div>
  {/if}
  {#if article.facts?.length}<dl class="lx-facts">{#each article.facts as fact}<div><dt>{fact.label}</dt><dd>{#each fact.values as value, at}{at ? ', ' : ''}{#if value.page}<a class="lx-link" href="#atlas" onclick={event => { event.preventDefault(); onopen(value.page); }}>{value.text}</a>{:else}{value.text}{/if}{/each}</dd></div>{/each}</dl>{/if}
  {#if article.kind === 'entity' && targetCount}<button class="primary lx-practise" disabled={busy} onclick={() => onpractise(article.id, article.title)}>Øv på {article.title}<small>{targetCount} spørsmål</small></button>{/if}
  {#if article.kind === 'subject' && progress}<TopicRows units={article.unitIds.map(id => library.units.get(id))} {progress} {library} onopen={id => onopen(`unit:${id}`)} />{/if}

  {#each article.sections as section (section.id)}
    {#if section.id === 'kilder'}
      {#if article.kind === 'topic' && row}
        <section class="lx-end" aria-label="Øv videre">
          <h2>Sitter det?</h2>
          <p>{row.attempted ? `Du svarte riktig på ${row.correct} av ${row.total} kort sist.` : 'Å hente det fram uten hjelp er det som får det til å feste seg.'}</p>
          <div class="lx-actions">
            {#if row.unseen.length}<button class="primary" disabled={busy} onclick={() => onstart(article.unitId)}>{row.status === 'new' ? 'Øv på emnet' : 'Fortsett med nye kort'}</button>{/if}
            {#if row.attempted}<button class={row.unseen.length ? 'secondary' : 'primary'} disabled={busy} onclick={() => onreview(article.unitId)}>Øv på det du har svart på</button>{/if}
            {#if canMap(article.unitId)}<button class="secondary" disabled={busy} onclick={() => onmap(article.unitId)}>Øv på kartet</button>{/if}
            {#if row.unseen.length}<button class="secondary" disabled={busy || focusUnitId === article.unitId} onclick={() => onfocus(article.unitId)}>{focusUnitId === article.unitId ? 'Valgt som neste kapittel' : 'Velg som neste kapittel'}</button>{/if}
          </div>
        </section>
      {:else if article.kind === 'entity' && (canFetch || hasGraph)}
        <div class="lx-tools">
          {#if hasGraph}<button class="quiet" onclick={() => onlens(article.id)}>Se {article.title} gjennom historiesynene</button>{/if}
          {#if canFetch}<button class="quiet" disabled={busy} onclick={() => onfetch(article.id)}>Hent bilder og flere spørsmål</button>{/if}
          {#if fetchNote}<p class="lx-note" role="status">{fetchNote}</p>{/if}
        </div>
      {/if}
    {/if}
    <section id={`del-${section.id}`} class="lx-section" data-section={section.id} data-type={section.type}>
      {#if section.type === 'sources'}
        {#if section.sources.length}<details class="lx-sources" open={section.id !== 'kilder'}><summary><h2>{section.title}</h2><span>{section.sources.length}</span></summary><ul>{#each section.sources.slice(0, full[section.id] ? undefined : 12) as source}<li><a href={source.url} target="_blank" rel="noreferrer">{source.title}</a></li>{/each}</ul>{#if section.sources.length > 12 && !full[section.id]}<button class="lx-show" onclick={() => full = {...full, [section.id]: 1}}>Vis alle {section.sources.length}</button>{/if}</details>{/if}
      {:else}
        <h2>{section.title}</h2>
        {#if section.type === 'text'}{#each section.paragraphs as paragraph}<p><Pieces parts={paragraph} {onopen} /></p>{/each}
        {:else if section.type === 'points'}<ul class="lx-points">{#each section.points as point}<li><Pieces parts={point} {onopen} /></li>{/each}</ul>
        {:else if section.type === 'timeline'}
          {#if section.cards.every(id => open(id) || shown.has(id))}<ol class="lx-line">{#each section.items as item}<li><span>{item.when}</span><b>{item.label}</b></li>{/each}</ol>
          {:else}<p class="lx-note">Rekkefølgen er svaret på et spørsmål du får når du øver på emnet.</p><button class="lx-show" onclick={() => { shown = new Set([...shown, ...section.cards]); }}>Vis tidslinjen</button>{/if}
        {:else if section.type === 'pictures'}{#each section.pictures as item}{@render picture(item)}{/each}
        {:else if section.type === 'lens'}<p class="lx-question">{section.question}</p>{#if section.critique}<h3>Innvendinger</h3><p>{section.critique}</p>{/if}{#if section.blindspot}<h3>Det Atlas ikke ser</h3><p>{section.blindspot}</p>{/if}
        {:else if section.type === 'cards'}
          {#if folded.length}<p class="lx-note">{folded.length === section.groups.flatMap(group => group.cards).length ? 'Svarene er skjult til du ber om dem, så du kan prøve selv først.' : 'Svar du ikke kan ennå, eller som er til repetisjon, er skjult.'}</p>{/if}
          <Questions groups={section.groups} {open} bind:shown {focus} {onopen} />
          {#if folded.length > 1}<button class="secondary lx-all" onclick={showAll}>Vis alle {folded.length} svarene</button>{/if}
        {:else if section.type === 'map'}
          {@const dataset = section.map === 'norway' ? norway : world}
          {@const names = section.map === 'norway' ? section.labels : section.places.length ? section.places.map(id => pageTitle(library, id)) : [article.title]}
          {#if dataset}<MiniMap {dataset} regions={regionsOf(section)} label={`Kart. Markert: ${names.join(', ')}.`} />{/if}
          {#if section.note}<p class="lx-note">{section.note}</p>{/if}
          {#if section.places.length}<p class="lx-names">{#each section.places as id, at}{at ? ', ' : ''}<a class="lx-link" href="#atlas" onclick={event => { event.preventDefault(); onopen(id); }}>{pageTitle(library, id)}</a>{/each}</p>{/if}
        {:else if section.type === 'pages'}{#each section.groups as group}{#if section.groups.length > 1}<h3>{group.title}</h3>{/if}{#each group.pages as id}{@render pageRow(id, pageLine(library, id))}{/each}{/each}
        {:else if section.type === 'topics'}{#each section.groups as group}<h3>{group.title}</h3>{#each group.rows as item}{@render pageRow(item.id, item.note)}{/each}{/each}
        {:else if section.type === 'written'}
          {#each section.topics.slice(0, limit('i-emnene')) as topic}<div class="lx-written"><h3><a class="lx-link" href="#atlas" onclick={event => { event.preventDefault(); onopen(topic.id); }}>{pageTitle(library, topic.id)}</a></h3>{#each topic.lines as line}<p><Pieces parts={line} {onopen} /></p>{/each}</div>{/each}
          {#if section.topics.length > limit('i-emnene')}<button class="lx-show" onclick={() => more('i-emnene', section.topics.length)}>Vis flere emner ({section.topics.length - limit('i-emnene')})</button>{/if}
        {:else if section.type === 'relations'}
          {#each section.groups as group}
            <h3>{group.title}</h3>
            {#if group.text}{#each group.rows.slice(0, limit(group.title)) as item}<div class="lx-written"><h4><a class="lx-link" href="#atlas" onclick={event => { event.preventDefault(); onopen(item.id); }}>{pageTitle(library, item.id)}</a>{#if item.uncertain}<small> · {item.uncertain}</small>{/if}</h4><p>{item.text}</p></div>{/each}
            {:else}{#each group.rows.slice(0, limit(group.title)) as item}{@render pageRow(item.id, [item.note, item.uncertain].filter(Boolean).join(' · '))}{/each}{/if}
            {#if group.rows.length > limit(group.title)}<button class="lx-show" onclick={() => more(group.title, group.rows.length)}>Vis flere ({group.rows.length - limit(group.title)})</button>{/if}
          {/each}
        {/if}
      {/if}
    </section>
  {/each}
</article>
