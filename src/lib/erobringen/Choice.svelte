<script>
  // Below the map: what the learner can do now. With no land chosen it tells what is going on; with one it says who holds it,
  // what a question there is about, and what is at stake.
  import Mark from './Mark.svelte';
  import {landById, landsIn, shortName} from './lands.js';
  import {ME, RULES, booksIn, fromFor, helpsWith, nameOf, ownerOf, priceOf, returning} from './engine.js';
  import {books, list, stakeText, worthText} from './sides.js';
  let {run, picked, reach, busy = false, domainTitle, ongo, onstrengthen, onmore, ondone, onlist, onsheet} = $props();
  let land = $derived(landById(picked)), side = $derived(land ? ownerOf(run, picked) : ''), held = $derived(land ? booksIn(run, picked) : 0);
  let purse = $derived(run.purses[ME]), canGo = $derived(Boolean(land) && reach.includes(picked));
  let from = $derived(canGo ? fromFor(run, ME, picked) : ''), price = $derived(canGo ? priceOf(run, ME, from) : '');
  let back = $derived(canGo ? returning(run, picked) : null);
  let waits = $derived(canGo && !back && run.missed.some(card => card.land === picked));
  let mine = $derived(land ? landsIn(land.region).filter(item => ownerOf(run, item.id) === ME).length : 0);
  let after = $derived(land ? run.plans.filter(plan => plan.to === picked).map(plan => nameOf(plan.side)) : []);
  let threats = $derived([...new Set(run.plans.filter(plan => ownerOf(run, plan.to) === ME).map(plan => plan.to))]);
  let rivals = $derived([...new Set(run.plans.filter(plan => threats.includes(plan.to)).map(plan => nameOf(plan.side)))]);
  let last = $derived(run.round === RULES.rounds);
  const status = $derived(run.tries ? `Du har ${run.tries} forsøk igjen${purse ? ` og ${books(purse)} i sekken` : ''}.` : 'Du har ingen forsøk igjen i denne runden.');
</script>

{#if land}
  <button class="land-name" onclick={onsheet} aria-label={`${land.name}, mer om landet`}><span><strong>{land.name}</strong><small>{#if side}<Mark {side} size={13} /> {side === ME ? 'Ditt' : nameOf(side)} · {books(held)}{:else}Ledig{run.crates.includes(picked) ? ` · ${books(RULES.crate)} i kasse` : ''}{/if} · {mine} av {landsIn(land.region).length} i regionen</small></span><svg class="s-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9.5 6 6 6-6 6"/></svg></button>
  <div class="words" aria-live="polite">
    {#if after.length}<p><strong>{list(after)} vil hit.</strong></p>{/if}
    {#if side === ME}<p>Gir gratis hint i {domainTitle(land.subject)}.{held < RULES.most ? ` Med ${books(held + 1)} trengs det ${held + 1} riktige svar for å ta landet.` : ' Biblioteket er fullt.'}</p>
    {:else if !run.tries}<p>{status}</p>
    {:else if !canGo}<p>{reach.length ? 'Du kan ikke gå hit nå. Du må ha et land ved siden av, eller en sjørute dit.' : ''}</p>
    {:else if back}<p><strong>Et kort du bommet på, kommer igjen.</strong> Det teller dobbelt. {stakeText({hits: RULES.hard, need: held, price, from})}</p>
    {:else}<p>Spørsmål om stedet, eller fra {domainTitle(land.subject)}{helpsWith(run, ME, land.subject) ? ', der første hint er gratis' : ''}. {stakeText({hits: 1, need: held, price, from})}{waits ? ' Kortet du bommet på her, kommer igjen når du har svart på et annet.' : ''}</p>{/if}
  </div>
  <div class="buttons">
    {#if side === ME}
      <button class="primary" disabled={busy || held >= RULES.most || purse < RULES.strengthen} onclick={onstrengthen}>{held >= RULES.most ? 'Fullt' : purse < RULES.strengthen ? 'Ingen bøker i sekken' : 'Legg inn 1 bok'}</button>
    {:else if canGo && run.tries}
      <button class="primary" disabled={busy} onclick={() => ongo(false)}>{back ? 'Ta det igjen' : 'Vanlig spørsmål'}</button>
      {#if !back}<button class="secondary" disabled={busy} onclick={() => ongo(true)}>Hardt<small>teller dobbelt</small></button>{/if}
    {:else}<button class="secondary" onclick={onlist}>Land du kan gå til</button>{/if}
  </div>
{:else}
  <div class="words open" aria-live="polite">
    <p><strong>{last && run.tries ? 'Siste runde. ' : ''}{status}</strong> {run.tries ? 'Trykk på et land med tykk kant.' : ''}</p>
    {#if threats.length}<p>{list(rivals)} vil ta {list(threats.map(id => shortName(landById(id))))} fra deg. {purse ? threats.length > 1 ? 'Trykk på et av dem for å styrke det.' : 'Trykk på landet for å styrke det.' : ''}</p>
    {:else if last}<p>Når de andre har spilt, telles poengene.</p>
    {:else if run.round === 1}<p>De små merkene på kartet viser hvor de andre vil gå. {worthText(landById(Object.keys(run.board).find(id => ownerOf(run, id) === ME)).region)}</p>{/if}
  </div>
  <div class="buttons">
    {#if run.tries}<button class="primary" onclick={onlist}>Land du kan gå til</button><button class="secondary" disabled={busy} onclick={ondone}>Avslutt runden</button>
    {:else}<button class="primary" disabled={busy} onclick={ondone}>La de andre spille</button>{#if !run.bought && purse >= RULES.more && reach.length}<button class="secondary" disabled={busy} onclick={onmore}>Ett forsøk til<small>{books(RULES.more)}</small></button>{/if}{/if}
  </div>
{/if}

<style>
  .land-name{display:flex;align-items:center;justify-content:space-between;width:100%;min-height:46px;padding:2px 0;border:0;background:transparent;box-shadow:none;color:var(--ink);text-align:left}
  .land-name strong{display:block;font-size:18.5px;line-height:1.25}
  .land-name small{display:block;color:var(--muted);font-size:13px;line-height:1.4}
  .words{min-height:86px}
  .words p{margin:0 0 5px;font-size:15px;line-height:1.42}
  .words.open{min-height:132px;padding-top:6px}
  .buttons{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:10px}
  .buttons button{min-height:50px;margin:0;padding:6px 10px}
  .buttons small{display:block;font-size:12.5px;font-weight:500;line-height:1.2}
</style>
