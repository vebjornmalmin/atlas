<script>
  // Deg → Innstillinger → Trygghet: is it safe, what copies are there, and what can be done.
  import {onMount} from 'svelte';
  import BringIn from './BringIn.svelte';
  import {saveOutside} from './outside.js';
  import {releaseInfo, useRelease} from './starts.js';
  import {asideLabel, outsideLabel, statusOf, whenLabel} from './wording.js';
  let {safety, db, answers = 0, missing = null, onbrought} = $props();
  let info = $state.raw(null), open = $state(false), working = $state(false), problem = $state(''), said = $state('');
  let ready = $state.raw(null), persisted = $state(null), older = $state(false);
  const now = new Date(), UNDO_DAYS = 7;
  let status = $derived(info ? statusOf({...info, answers, missing}, now) : null);
  async function load() { info = await safety.overview(); try { persisted = await navigator.storage.persisted(); } catch { persisted = null; } }
  onMount(() => { void load(); void releaseInfo().then(release => { older = release?.using === 'previous'; }); });
  const newest = () => act(async () => { await useRelease('latest'); location.reload(); });
  // The day's copy is made a few seconds after start, and again after a session.
  $effect(() => { answers; const timer = setInterval(() => { if (document.visibilityState === 'visible' && !working) void load(); }, 4000); return () => clearInterval(timer); });

  async function act(task) {
    if (working) return;
    working = true; problem = ''; said = '';
    try { await task(); await load(); } catch (error) { problem = error.message; } finally { working = false; }
  }
  const save = () => act(async () => {
    const {outcome, file} = await saveOutside(safety, db, {file: ready, answers});
    ready = outcome === 'tap' ? file : null;
    said = outcome === 'tap' ? 'Kopien er klar. Trykk en gang til for å velge hvor den skal ligge.' : outcome === 'cancelled' ? '' : outcome === 'shared' ? 'Kopien er lagret der du valgte.' : 'Kopien er lastet ned.';
  });
  const copyNow = () => act(async () => { const before = info?.copies[0]?.id, made = await safety.copy(db, {kind: 'daily'}); said = !made ? 'Det er ingenting å kopiere ennå.' : made.id === before ? 'Den siste kopien har allerede alt.' : 'En ny kopi er lagret på telefonen.'; });
  const undo = () => act(async () => { await onbrought({mode: 'undo', ...await safety.undo(db)}); });
  const askAgain = () => act(async () => { let granted = false; try { granted = await navigator.storage.persist(); } catch { /* Not offered here. */ } await safety.setNote('persist', {at: new Date().toISOString(), granted}); });
  const bringMissing = () => act(async () => onbrought({mode: 'merge', from: missing.copy.at, ...await safety.bringIn(db, await safety.open(missing.copy), {mode: 'merge', from: missing.copy.at})}));
</script>

<section class="set-group"><h2 class="group-title">Trygghet</h2>
  <div class="ts-status" class:bad={status && !status.good}>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.2 5 6v5.4c0 4.3 2.9 7.6 7 9.4 4.1-1.8 7-5.1 7-9.4V6l-7-2.8Z"/>{#if status?.good}<path d="m9 12 2.2 2.2L15.2 10"/>{:else if status}<path d="M12 8.4v4.4m0 2.9v.1"/>{/if}</svg>
    <div role="status"><p class="ts-line">{status?.text || 'Ser over kopiene …'}</p>{#if info}<p>{outsideLabel(info.outside, now)}</p>{/if}</div>
  </div>
  <div class="set-rows">
    {#if older}<div class="settings-row"><div><span>Du bruker forrige utgave</span><p>Du valgte den da Atlas ikke startet. Svarene er de samme.</p></div><button class="secondary" disabled={working} onclick={newest}>Bruk den nyeste</button></div>{/if}
    {#if missing}<div class="settings-row"><span>Hent tilbake svarene som mangler</span><button class="primary" disabled={working} onclick={bringMissing}>Hent tilbake</button></div>{/if}
    {#if info?.restored && now - new Date(info.restored.at) < UNDO_DAYS * 86400000}<div class="settings-row"><div><span>{info.restored.mode === 'merge' ? 'En kopi er slått sammen med det du hadde' : 'Historikken er erstattet med en kopi'}</span><p>Gjort {whenLabel(info.restored.at, now)}.</p></div><button class="secondary" disabled={working} onclick={undo}>Angre</button></div>{/if}
    <div class="settings-row"><div><span>Lagre en kopi i Filer</span><p>Trengs hvis telefonen blir borte eller Atlas slettes. Du velger selv hvor kopien havner.</p></div><button class={ready ? 'primary' : 'secondary'} disabled={working || !answers} onclick={save}>{ready ? 'Velg sted' : 'Lagre'}</button></div>
    {#if problem}<p class="settings-note ts-problem" role="alert">{problem}</p>{:else if said}<p class="settings-note" role="status">{said}</p>{/if}
    <div class="settings-row"><div><span>Kopier på telefonen</span><p>Lages av seg selv og hjelper hvis noe i appen blir skadet.</p></div><button class="secondary" aria-expanded={open} disabled={!info} onclick={() => open = !open}>{open ? 'Skjul' : `Vis ${info?.copies.length || 0}`}</button></div>
    {#if open}<div class="ts-list">{#key info.copies.map(copy => copy.id).join()}<BringIn {safety} {db} copies={info.copies} bind:working {onbrought} />{/key}<button class="quiet" disabled={working} onclick={copyNow}>Ta en kopi nå</button></div>
    {:else}<BringIn {safety} {db} showList={false} bind:working {onbrought} />{/if}
    {#if persisted !== null}<div class="settings-row"><div><span>Plass på telefonen</span><p>{persisted ? 'Telefonen rydder ikke bort Atlas av seg selv.' : 'Telefonen kan rydde bort Atlas hvis den går tom for plass. Ha en kopi i Filer.'}</p></div>{#if !persisted}<button class="secondary" disabled={working} onclick={askAgain}>Be om fast plass</button>{/if}</div>{/if}
    {#if asideLabel(info?.aside, now)}<p class="settings-note">{asideLabel(info.aside, now)}</p>{/if}
  </div>
</section>

<style>
  .ts-status{display:flex;align-items:flex-start;gap:12px;padding:14px 0;border-bottom:1px solid var(--line)}
  .ts-status svg{flex:none;width:30px;height:30px;color:var(--success)}
  .ts-status.bad svg{color:var(--danger)}
  .ts-status p{margin:3px 0 0;font-size:13px;line-height:1.45;color:var(--muted)}
  .ts-status .ts-line{margin:0;font-size:16.5px;line-height:1.35;font-weight:600;color:var(--ink)}
  .ts-list{padding:0 0 6px}
  .ts-list>.quiet{min-height:44px}
  .ts-problem{color:var(--danger)}
</style>
