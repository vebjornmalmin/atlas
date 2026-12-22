<script>
  // Choosing a copy, seeing what is in it, and bringing it in: used under Deg and on the rescue screen.
  import {onMount, tick} from 'svelte';
  import {readPersonal} from '../storage.js';
  import {hasHistory, sortRecords} from './records.js';
  import {summarize} from './copies.js';
  import {compareStores} from './merge.js';
  import {FILE_LIMIT, readFile} from './outside.js';
  import {capital, contentsLabel, kindLabel, number, plural, whenLabel} from './wording.js';
  // `database` gives an open database; on the rescue screen it may have to make a new one first.
  let {safety, copies = [], db = null, database = async () => db, showList = true, suggest = null, working = $bindable(false), onbrought} = $props();
  let chosen = $state.raw(null), problem = $state(''), input = $state(), shown = $state();
  const now = new Date();

  async function choose(id, load) {
    if (working) return;
    problem = '';
    if (chosen?.id === id) { chosen = null; return; }
    working = true; chosen = null;
    try {
      const found = await load();
      let mine = null;
      if (db) try { mine = sortRecords((await readPersonal(db)).stores).good; } catch { /* Then there is nothing here to compare with. */ }
      chosen = {id, ...found, summary: summarize(found.stores), empty: !hasHistory(mine), ...compareStores(mine, found.stores)};
      if (id !== suggest?.id) { await tick(); shown?.scrollIntoView({block: 'nearest'}); }
    } catch (error) { problem = error.message; }
    finally { working = false; }
  }
  const fromPhone = meta => choose(meta.id, async () => ({stores: await safety.open(meta), at: meta.at}));
  // On the rescue screen the copy with most in it is opened at once, so one tap is enough.
  onMount(() => { if (suggest) void fromPhone(suggest); });
  function fromFile(event) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    if (file.size > FILE_LIMIT) { problem = 'Filen er større enn 100 MB og er ikke en kopi fra Atlas.'; return; }
    void choose('file', async () => ({...await readFile(await file.text()), name: file.name}));
  }
  async function bring(mode) {
    if (working) return;
    working = true; problem = '';
    try {
      const from = chosen.at, result = await safety.bringIn(await database(), chosen.stores, {mode, from});
      await onbrought({mode, from, ...result});
    } catch (error) { problem = error.message; }
    finally { working = false; }
  }
</script>

{#snippet choice()}
  <div class="bi-choice" bind:this={shown} role="group" aria-label="Innholdet i kopien">
    {#if chosen.id === 'file'}<p><strong>{chosen.at ? `Kopi fra ${whenLabel(chosen.at, now)}` : 'Kopi uten dato'}</strong><br>{contentsLabel(chosen.summary, now)}</p>{/if}
    {#if chosen.changed || chosen.damaged}<p class="bi-warn">{chosen.damaged ? `${plural(chosen.damaged, 'oppføring', 'oppføringer')} i filen er skadet og blir ikke med.` : 'Filen er endret etter at den ble laget, men kan leses.'}</p>{/if}
    {#if chosen.empty}
      <p>{db ? 'Atlas blir slik det var da kopien ble laget.' : 'Den skadde lagringen byttes ut, og Atlas blir slik det var da kopien ble laget.'}</p>
      <button class="primary" disabled={working} onclick={() => bring('replace')}>Hent tilbake {plural(chosen.summary.reviews, 'svar', 'svar')}</button>
    {:else}
      <p>{chosen.onlyThere ? `${plural(chosen.onlyThere, 'svar', 'svar')} i kopien finnes ikke på telefonen.` : 'Alle svarene i kopien finnes på telefonen fra før.'} {chosen.onlyHere ? `På telefonen er det ${plural(chosen.onlyHere, 'svar', 'svar')} som ikke er i kopien.` : 'Kopien har alt som er på telefonen.'}</p>
      {#if chosen.onlyThere}<button class="primary" disabled={working} onclick={() => bring('merge')}>Slå sammen</button>
      <p class="bi-note">Beholder svarene fra begge steder.</p>{/if}
      <button class="secondary" disabled={working} onclick={() => bring('replace')}>Erstatt</button>
      <p class="bi-note">Atlas blir slik det var i kopien.{chosen.onlyHere ? ` De ${number(chosen.onlyHere)} svarene som bare er her, blir borte.` : ''}</p>
      <p class="bi-note">Det som er her nå, kopieres først, så du kan angre.</p>
    {/if}
    <button class="quiet" disabled={working} onclick={() => chosen = null}>Avbryt</button>
  </div>
{/snippet}

{#if showList}
  <ul class="bi-list">
    {#each copies as copy (copy.id)}
      <li><button class="bi-copy" aria-expanded={chosen?.id === copy.id} disabled={working} onclick={() => fromPhone(copy)}><span><strong>{capital(whenLabel(copy.at, now))}</strong><small>{kindLabel(copy)}</small><small>{contentsLabel(copy.summary, now)}</small></span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9.5 6 6 6-6"/></svg></button>
      {#if chosen?.id === copy.id}{@render choice()}{/if}</li>
    {:else}<li><p class="muted">Ingen kopier på telefonen ennå.</p></li>{/each}
  </ul>
{/if}
<div class="bi-file"><div><span>Hent inn en kopi fra en fil</span><p>Fra Filer, eller fra en annen telefon.</p></div><button class="secondary" disabled={working} onclick={() => input.click()}>Velg fil</button><input bind:this={input} type="file" accept=".json,application/json" aria-label="Velg en kopi fra en fil" hidden onchange={fromFile}></div>
{#if chosen?.id === 'file'}{@render choice()}{/if}
{#if problem}<p class="bi-warn" role="alert">{problem}</p>{/if}

<style>
  .bi-list{list-style:none;margin:0;padding:0}
  .bi-list li{border-bottom:1px solid var(--line)}
  .bi-list li>p{margin:0;padding:12px 0}
  .bi-list .bi-copy{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;min-height:56px;padding:10px 0;border:0;border-radius:0;background:none;box-shadow:none;color:var(--ink);text-align:left;font-weight:400}
  .bi-copy span{min-width:0}
  .bi-copy strong{display:block;font-size:15px;font-weight:600}
  .bi-copy small{display:block;font-size:12.5px;line-height:1.45;color:var(--muted)}
  .bi-copy svg{flex:none;width:20px;height:20px;transition:transform .15s}
  .bi-copy[aria-expanded="true"] svg{transform:rotate(180deg)}
  .bi-choice{margin:4px 0 14px;scroll-margin:90px 0 calc(var(--nav-h) + 40px);padding:14px;border:1px solid var(--line-strong);border-radius:var(--r-m);background:var(--surface);font-size:14px;line-height:1.5}
  .bi-choice p{margin:0 0 10px}
  .bi-choice button{display:block;width:100%;min-height:46px}
  .bi-choice .bi-note{margin:5px 0 12px;font-size:12.5px;color:var(--muted)}
  .bi-choice .quiet{margin-top:4px}
  .bi-file{display:flex;align-items:center;justify-content:space-between;gap:14px;min-height:60px;padding:12px 0;border-bottom:1px solid var(--line);font-size:15px}
  .bi-file p{margin:2px 0 0;font-size:12px;line-height:1.45;color:var(--muted)}
  .bi-file button{flex:none;min-height:44px;padding:8px 14px;font-size:13px}
  .bi-warn{margin:10px 0;font-size:13.5px;line-height:1.45;color:var(--danger)}
  @media(prefers-reduced-motion:reduce){.bi-copy svg{transition:none}}
</style>
