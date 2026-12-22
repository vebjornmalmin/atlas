<script>
  // The pages that are lists: A–Å, the reading list, what has been read, and this day in history.
  import {ALPHABET} from './kit.js';
  import {GROUPS} from './documents.js';
  import {pageKind, pageLine, pageTitle} from './article.js';
  import {onDay} from './today.js';
  import {readingList} from './record.js';
  let {id, kit, record, now, letter = $bindable('A'), group = $bindable(''), busy = false, fetchNote = '', onopen, onrecord, onclear, onfetch} = $props();
  let library = $derived(kit.library), shown = $state(80);
  let ofGroup = $derived(id === 'liste:a-aa' ? kit.entries.filter(entry => !group || entry.group === group) : []);
  let letters = $derived(new Set(ofGroup.map(entry => entry.letter)));
  let entries = $derived(ofGroup.filter(entry => entry.letter === letter));
  let kinds = $derived([...new Set(kit.entries.map(entry => entry.group))].sort((a, b) => Object.keys(GROUPS).indexOf(a) - Object.keys(GROUPS).indexOf(b)));
  let saved = $derived(readingList(record).filter(item => pageTitle(library, item.id)));
  let read = $derived(record.read.filter(item => pageTitle(library, item.id)));
  let day = $derived(onDay(kit.days, now));
  let asking = $state(false);
  $effect(() => { letter; group; shown = 80; });
  // A letter the chosen kind has nothing under would show an empty list.
  $effect(() => { if (id === 'liste:a-aa' && letters.size && !letters.has(letter)) letter = ALPHABET.find(item => letters.has(item)); });
  const when = at => { const days = Math.floor((new Date(now).setHours(0, 0, 0, 0) - new Date(at).setHours(0, 0, 0, 0)) / 86400000); return days <= 0 ? 'i dag' : days === 1 ? 'i går' : new Date(at).toLocaleDateString('nb-NO', {day: 'numeric', month: 'long', ...(new Date(at).getFullYear() === new Date(now).getFullYear() ? {} : {year: 'numeric'})}); };
  const kindOf = entry => pageKind(library, entry.id);
</script>

{#snippet row(page, note, line = '')}
  <button class="lx-row" onclick={() => onopen(page)}><span><strong>{pageTitle(library, page)}</strong><small>{note}</small>{#if line}<small class="lx-two">{line}</small>{/if}</span></button>
{/snippet}

<article class="lx-article lx-list">
  {#if id === 'liste:a-aa'}
    <h1>A–Å</h1>
    <div class="lx-chips" role="group" aria-label="Vis bare">{#each ['', ...kinds] as kind}<button class="chip" aria-pressed={group === kind} onclick={() => group = kind}>{kind ? GROUPS[kind].title : 'Alt'}</button>{/each}</div>
    <div class="lx-letters" role="group" aria-label="Bokstav">{#each ALPHABET.filter(item => item !== '#' || letters.has('#')) as item}<button aria-pressed={letter === item} disabled={!letters.has(item)} aria-label={item === '#' ? 'Andre tegn' : item} onclick={() => letter = item}>{item}</button>{/each}</div>
    <h2 class="lx-letter">{letter === '#' ? 'Andre tegn' : letter} <small>{entries.length} oppslag</small></h2>
    {#each entries.slice(0, shown) as entry (entry.id)}<button class="lx-row" onclick={() => onopen(entry.id)}><span><strong>{entry.title}</strong><small>{kindOf(entry)}</small></span></button>{/each}
    {#if entries.length > shown}<button class="secondary lx-all" onclick={() => shown += 160}>Vis flere ({entries.length - shown})</button>{/if}
    <p class="lx-note">Personer står på siste del av navnet.</p>
    <div class="lx-tools"><button class="quiet" disabled={busy} onclick={() => onfetch('')}>Hent flere bilder og spørsmål</button><p class="lx-note" role="status">{fetchNote || 'Henter opptil åtte nye kildeposter. De lagres på telefonen og kan brukes uten nett.'}</p></div>
  {:else if id === 'liste:leseliste'}
    <h1>Leseliste</h1>
    {#each saved as item (item.id)}<div class="lx-pair">{@render row(item.id, pageKind(library, item.id), pageLine(library, item.id))}<button class="lx-remove" aria-label={`Ta ${pageTitle(library, item.id)} ut av leselisten`} onclick={() => onrecord('save', item.id, false)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17"/></svg></button></div>
    {:else}<p class="lx-lead">Listen er tom.</p><p>Trykk på bokmerket øverst i en artikkel for å spare den til senere.</p><button class="secondary" onclick={() => onopen('liste:a-aa')}>Bla i A–Å</button>{/each}
  {:else if id === 'liste:lest'}
    <h1>Lest</h1>
    {#each read as item (item.id)}{@render row(item.id, `${when(item.at)}${item.done ? ' · lest ferdig' : item.share > .05 ? ` · ${Math.round(item.share * 100)} %` : ''}`)}
    {:else}<p class="lx-lead">Her kommer det du har lest.</p><p>Listen blir bare lagret på telefonen, og du kan slette den når du vil.</p>{/each}
    {#if read.length}{#if asking}<div class="lx-actions"><button class="primary" onclick={() => { asking = false; onclear('read'); }}>Ja, slett historikken</button><button class="secondary" onclick={() => asking = false}>Avbryt</button></div>{:else}<button class="quiet lx-clear" onclick={() => asking = true}>Slett lesehistorikken</button>{/if}{/if}
  {:else}
    <h1>På denne dagen</h1><p class="lx-lead">{day.label}</p>
    {#each day.events as item}<div class="lx-written"><h2>{item.year}</h2><p>{item.text}</p><button class="lx-show" onclick={() => onopen(item.page)}>Les om {pageTitle(library, item.page)}</button></div>{/each}
    {#if day.born.length}<h2>Født denne dagen</h2><p class="lx-note">Fra Nobelprisregisteret.</p>{#each day.born as item}{@render row(item.page, String(item.year), pageLine(library, item.page))}{/each}{/if}
    {#if !day.events.length && !day.born.length}<p>Atlas har ikke noe som er datert til i dag.</p>{/if}
  {/if}
</article>
