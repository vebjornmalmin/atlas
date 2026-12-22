<script>
  // Shown instead of the app when it cannot start, stops on a fault, or finds the history gone. It opens the
  // storage itself and does not use anything the rest of the app has loaded.
  import {onMount} from 'svelte';
  import pkg from '../../../package.json' with {type: 'json'};
  import Feedback from '../Feedback.svelte';
  import BringIn from './BringIn.svelte';
  import {openDatabase, readPersonal} from '../storage.js';
  import {hasHistory, sortRecords} from './records.js';
  import {summarize} from './copies.js';
  import {createSafety, reinstallLibrary, startOver} from './safety.js';
  import {saveOutside} from './outside.js';
  import {forgetPlace, lookForUpdate, releaseInfo, startFinished, takeUpdate, useRelease} from './starts.js';
  import {contentsLabel, plural, whenLabel} from './wording.js';
  let {error = null} = $props();
  // The fault that opened this screen; it does not change while the screen is up.
  // svelte-ignore state_referenced_locally
  const fault = error, now = new Date(), kind = fault?.kind || 'fault';
  let safety = $state.raw(null), db = $state.raw(null), here = $state.raw(null), copies = $state.raw([]), release = $state.raw(null);
  let looking = $state(true), working = $state(false), problem = $state(''), said = $state(''), ready = $state.raw(null), more = $state(kind !== 'fault');
  const TITLES = {missing: 'Historikken mangler', storage: 'Atlas får ikke åpnet historikken', unreadable: 'Atlas får ikke lest historikken', crash: 'Atlas stoppet under oppstarten', fault: 'Noe gikk galt'};
  const title = kind === 'missing' && fault.details?.here ? 'En del av historikken mangler' : TITLES[kind] || TITLES.fault;

  onMount(() => {
    document.documentElement.classList.add('rescue');
    void (async () => {
      safety = await createSafety({app: pkg.version});
      try { db = await openDatabase(); const read = await readPersonal(db), good = sortRecords(read.stores).good; here = hasHistory(good) ? summarize(good) : null; } catch { /* The text says that it cannot be read. */ }
      copies = await safety.list(); release = await releaseInfo(); looking = false; void lookForUpdate();
    })();
    return () => { document.documentElement.classList.remove('rescue'); db?.close(); safety?.close(); };
  });
  let newest = $derived(copies[0]);
  let calm = $derived(looking ? 'Ser over det som ligger på telefonen …'
    : kind === 'missing' ? `${here ? `${plural(fault.details.answers, 'svar', 'svar')} som var her før, finnes ikke lenger.` : 'Atlas finner ingen svar på telefonen.'} Det finnes en kopi, så du kan hente dem tilbake.`
    : here ? `Svarene dine er i behold: ${contentsLabel(here, now)}.`
    : newest ? `Svarene kan ikke leses nå, men det finnes en kopi fra ${whenLabel(newest.at, now)}.`
    : db ? 'Det er ingen svar på telefonen ennå, så ingenting er tapt.'
    : 'Svarene kan ikke leses nå, og det er ingen kopi på telefonen. Prøv igjen, og lukk gjerne appen helt først.');

  async function restart() { working = true; startFinished(); forgetPlace(); await takeUpdate(); location.reload(); }
  async function act(task) { if (working) return; working = true; problem = ''; said = ''; try { await task(); } catch (failure) { problem = failure.message; } finally { working = false; } }
  // A database that cannot be opened is replaced by an empty one, but only when a copy is about to be put into it.
  const database = async () => db ||= await startOver();
  function brought({answers}) { try { sessionStorage.setItem('atlas-brought', `Kopien er hentet inn. Du har ${plural(answers, 'svar', 'svar')}.`); } catch { /* Only the message is lost. */ } restart(); }
  const save = () => act(async () => { const {outcome, file} = await saveOutside(safety, db, {file: ready, answers: here?.reviews || newest?.summary.reviews || 0}); ready = outcome === 'tap' ? file : null; said = outcome === 'tap' ? 'Kopien er klar. Trykk en gang til for å velge hvor den skal ligge.' : outcome === 'cancelled' ? '' : 'Kopien er lagret.'; });
  const library = () => act(async () => { if (!db) db = await openDatabase(); await reinstallLibrary(db); restart(); });
  const older = () => act(async () => { const answer = await useRelease('previous'); if (answer?.using !== 'previous') throw new Error('Den forrige utgaven er ikke på telefonen lenger.'); startFinished(); forgetPlace(); location.reload(); });
  const goOn = () => act(async () => { if (db) await safety.accept(db); restart(); });
</script>

<svelte:head><title>Atlas · Hjelp</title></svelte:head>
<main id="main-view" class="rs" tabindex="-1">
  <section class="rs-head"><h1>{title}</h1><p role="status">{calm}</p></section>
  {#if kind !== 'missing'}<button class="primary rs-wide" disabled={working} onclick={restart}>Prøv igjen</button>{/if}
  {#if !looking}
    {#if (kind === 'missing' || !here) && copies.length}
      <h2>Hent tilbake fra en kopi</h2>
      <BringIn {safety} {db} {database} {copies} suggest={copies.reduce((best, copy) => copy.summary.reviews > best.summary.reviews ? copy : best)} bind:working onbrought={brought} />
    {/if}
    {#if !more}<button class="quiet rs-wide" onclick={() => more = true}>Hjelper det ikke?</button>{/if}
    {#if more}
      <h2>Andre muligheter</h2>
      <div class="rs-row"><div><strong>Lagre en kopi utenfor telefonen</strong><p>Alt som kan leses, samlet i én fil. Gjør dette først hvis du er i tvil.</p></div><button class={ready ? 'primary' : 'secondary'} disabled={working || (!here && !newest)} onclick={save}>{ready ? 'Velg sted' : 'Lagre'}</button></div>
      {#if kind !== 'missing' && release?.previous && release.using === 'latest'}<div class="rs-row"><div><strong>Bruk forrige utgave</strong><p>Hvis feilen kom med en oppdatering. Atlas går videre til en nyere utgave når den kommer.</p></div><button class="secondary" disabled={working} onclick={older}>Bytt</button></div>{/if}
      {#if kind !== 'missing' && db}<div class="rs-row"><div><strong>Hent kunnskapsbiblioteket på nytt</strong><p>Spørsmål og emner installeres på nytt. Svarene dine røres ikke.</p></div><button class="secondary" disabled={working} onclick={library}>Hent</button></div>{/if}
      {#if kind !== 'missing' && here}<details class="rs-copies"><summary>Hent tilbake fra en kopi</summary><BringIn {safety} {db} {database} {copies} bind:working onbrought={brought} /></details>
      {:else if !copies.length}<BringIn {safety} {db} {database} showList={false} bind:working onbrought={brought} />{/if}
      {#if kind === 'missing'}<div class="rs-row"><div><strong>Fortsett uten</strong><p>Kopiene blir liggende. Du finner dem under Deg → Innstillinger → Trygghet.</p></div><button class="secondary" disabled={working} onclick={goOn}>Fortsett</button></div>{/if}
      {#if fault?.message}<details class="rs-tech"><summary>Teknisk beskrivelse</summary><p>{fault.name}: {fault.message}</p><p>App {pkg.version}</p></details>{/if}
    {/if}
    {#if problem}<p class="rs-problem" role="alert">{problem}</p>{:else if said}<p role="status">{said}</p>{/if}
  {/if}
</main>
<Feedback context={() => ({appVersion: pkg.version, view: 'redning', kind, error: fault?.message || '', answers: here?.reviews ?? null, copies: copies.length})} />

<style>
  :global(html.rescue .bottom-nav){display:none}
  .rs{padding:6px 0 24px}
  .rs-head h1{margin:8px 0 10px}
  .rs-head p{font-size:16px;line-height:1.5}
  .rs-wide{display:block;width:100%;min-height:48px;margin:6px 0 10px}
  .rs h2{margin:26px 0 4px;font-size:18px}
  .rs-row{display:flex;align-items:center;justify-content:space-between;gap:14px;min-height:64px;padding:12px 0;border-bottom:1px solid var(--line)}
  .rs-row div{flex:1;min-width:0}
  .rs-row strong{display:block;font-size:15px;line-height:1.35}
  .rs-row p{margin:3px 0 0;font-size:12.5px;line-height:1.45;color:var(--muted)}
  .rs-row button{flex:none;width:auto;min-height:44px;padding:8px 14px;font-size:13px}
  .rs details{margin:0;border:0;border-bottom:1px solid var(--line)}
  .rs summary{min-height:48px;padding:12px 0;font-size:15px;cursor:pointer}
  .rs-tech p{font-size:12.5px;color:var(--muted);overflow-wrap:anywhere;margin:0 0 8px}
  .rs-problem{margin:14px 0;color:var(--danger)}
</style>
