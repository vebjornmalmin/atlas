<script>
  // One search in everything. Results come while the learner types; the index is built the first time it is needed.
  import Pieces from './Pieces.svelte';
  import {GROUPS} from './documents.js';
  import {marked, search, snippet} from './engine.js';
  import {pageKind, pageLine, pageTitle} from './article.js';
  let {kit, query, record, open, owned = null, closed = [], group = $bindable(''), onopen, oncard, onquery, onremember, onforget, onclear} = $props();
  let index = $state.raw(null), failed = $state(false);
  $effect(() => { let live = true; index = null; failed = false; kit.index().then(built => { if (live) index = built; }, () => { if (live) failed = true; }); return () => { live = false; }; });
  let text = $derived(query.trim());
  let found = $derived(index && text.length > 1 ? search(index, text, {open, owned, closed}) : null);
  // A filter that has nothing for this search is not in use.
  let chosen = $derived(found?.all.some(item => item.id === group) ? group : '');
  let groups = $derived(found ? found.groups.filter(item => !chosen || item.id === chosen) : []);
  let full = $state({});
  $effect(() => { text; full = {}; });
  const SHOWN = 4;
  const count = item => chosen ? full[item.id] || 40 : full[item.id] || (item.id === 'sporsmal' ? 3 : SHOWN);
  const kind = doc => doc.type === 'question' || doc.type === 'answer' ? pageTitle(kit.library, doc.page) : pageKind(kit.library, doc.page);
  const promptOf = id => kit.library.targets.get(id)?.prompt || '';
  function choose(result, item) {
    onremember(text);
    if (item.id === 'kort') oncard(result.doc.id); else onopen(result.doc.page, result.doc.target || '');
  }
  const TRY = ['Vikingtiden', 'Marie Curie', '1814', 'inflasjon', '400 f.Kr.'];
</script>

{#if !text}
  <div class="lx-search">
    {#if record.searches.length}
      <h2 class="s-label">Siste søk</h2>
      {#each record.searches as item (item.text)}<div class="lx-pair"><button class="lx-row" onclick={() => onquery(item.text)}><span><strong>{item.text}</strong></span></button><button class="lx-remove" aria-label={`Slett søket ${item.text}`} onclick={() => onforget(item.text)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17"/></svg></button></div>{/each}
      <button class="quiet lx-clear" onclick={() => onclear('searches')}>Slett alle søk</button>
    {:else}
      <p class="lx-note">Søk i emner, personer, steder, verk, begreper og spørsmål. Du kan også søke på et årstall. Skrivefeil går bra.</p>
      <div class="lx-chips">{#each TRY as word}<button class="chip" onclick={() => onquery(word)}>{word}</button>{/each}</div>
    {/if}
  </div>
{:else if failed}<p class="lx-note">Søket kunne ikke gjøres klart. Lukk Atlas helt og åpne appen igjen.</p>
{:else if !index}<p class="lx-note" role="status">Gjør klart søket …</p>
{:else if text.length < 2}<p class="lx-note">Skriv minst to tegn.</p>
{:else if found}
  <div class="lx-search">
    <p class="sr-only" role="status">{found.total} treff</p>
    {#if found.all.length > 1}<div class="lx-chips" role="group" aria-label="Vis bare">{#each [{id: '', title: 'Alt', count: found.total}, ...found.all] as item}<button class="chip" aria-pressed={chosen === item.id} onclick={() => group = item.id}>{item.title} <small>{item.count}</small></button>{/each}</div>{/if}
    {#if found.uncertain}<p class="lx-note">Ingen treff på akkurat «{text}». Dette ligner.</p>{/if}
    {#each groups as item (item.id)}
      <section aria-labelledby={`treff-${item.id}`}>
        {#if !chosen}<h2 class="s-label" id={`treff-${item.id}`}>{GROUPS[item.id].title}</h2>{:else}<h2 class="sr-only" id={`treff-${item.id}`}>{GROUPS[item.id].title}</h2>{/if}
        {#each item.results.slice(0, count(item)) as result (result.doc.id)}
          {@const doc = result.doc}
          {@const line = item.id === 'kort' ? '' : result.covers ? `Dekker året ${result.covers < 0 ? `${-result.covers} f.Kr.` : result.covers}` : snippet(doc, result.terms) || (doc.target ? '' : pageLine(kit.library, doc.page))}
          <button class="lx-row lx-hit" onclick={() => choose(result, item)}><span>
            <strong><Pieces parts={marked(doc.type === 'answer' ? promptOf(doc.target) : doc.target ? doc.title : pageTitle(kit.library, doc.page), result.terms)} /></strong>
            {#if line}<span class="lx-two"><Pieces parts={marked(line, result.terms)} /></span>{/if}
            {#if !['emne', 'fag', 'kort', 'historiesyn'].includes(item.id)}<small>{kind(doc)}</small>{/if}
          </span></button>
        {/each}
        {#if item.results.length > count(item)}<button class="lx-show" onclick={() => { if (chosen) full = {...full, [item.id]: count(item) + 80}; else group = item.id; }}>Vis alle {item.results.length}</button>{/if}
      </section>
    {/each}
    {#if found.hidden && (!chosen || chosen === 'sporsmal')}<p class="lx-note">{found.hidden === 1 ? 'Ett spørsmål til har dette i svaret.' : `${found.hidden} spørsmål til har dette i svaret.`} {found.hidden === 1 ? 'Det' : 'De'} vises når du kan svaret, så søket ikke røper det.</p>{/if}
    {#if !found.total}
      <div class="lx-empty"><h2>Ingen treff på «{text}»</h2><p>Prøv færre eller andre ord, eller bare etternavnet. Atlas kan også mangle det du leter etter.</p><button class="secondary" onclick={() => onopen('liste:a-aa', '')}>Bla i A–Å</button></div>
    {/if}
  </div>
{/if}
