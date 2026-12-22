<script>
  // Deg → Fremgang → Hukommelse: what Atlas believes is remembered, and what is worth training. The numbers are worked
  // out after the page is drawn, so opening it never waits for them.
  import Curve from './Curve.svelte';
  import Hooks from './Hooks.svelte';
  import {SOON_DAYS, rescueRound} from './analysis.js';
  import {buildExercise} from './exercises.js';
  import {endRun, noteSeen, saveRun} from './record.js';
  import {seenLately} from './rule.js';
  import {SCHEDULE_LINE, cards, fitLine, headline, mixLine, mixTitle, percent, shortDate} from './wording.js';
  let {memory, targets, states, reviews, data, maps, knownNames, busy = false, onrescue, ontrain, onend} = $props();
  let result = $state.raw(null), failed = $state(false), all = $state(false), starting = $state(false), note = $state('');
  $effect(() => {
    const input = {targets, states, reviews, curriculum: data.curriculum, knownNames};
    const timer = setTimeout(() => { try { result = memory.analysis(input); failed = false; } catch { failed = true; } }, 30);
    return () => clearTimeout(timer);
  });
  let workshop = $derived(result ? memory.workshop({data, targets, maps, knownNames}) : null);
  let seen = $derived(new Set(result ? [...result.recent, ...result.slipping.filter(row => seenLately(memory.record, row.target)).map(row => row.key)] : []));
  let round = $derived(result ? rescueRound(result.slipping, seen) : []);
  let head = $derived(result ? headline(result) : null);
  const trainedAt = key => memory.record.trained.find(item => item.key === key);
  // What has just been trained waits at the end of its list.
  const order = rows => { const fresh = row => Number(Date.now() - new Date(trainedAt(row.key)?.at || 0) < 3 * 86400000); return [...rows].sort((a, b) => fresh(a) - fresh(b)); };
  let patterns = $derived(result ? order(result.mixUps.filter(pair => pair.pattern)) : []), once = $derived(result ? result.mixUps.filter(pair => !pair.pattern) : []);
  let stuck = $derived(result ? order(result.stuck) : []);
  const runFor = (kind, row) => ({id: '', kind, key: row.key, ...(kind === 'pair' ? {a: row.a, b: row.b, asked: row.asked.map(target => target.id)} : {asked: [row.target.id]}), step: 0, answers: [], thought: ''});
  const possible = (kind, row) => { try { return Boolean(buildExercise(runFor(kind, row), workshop)); } catch { return false; } };
  async function start(kind, row) {
    if (starting || busy) return;
    starting = true; note = '';
    const run = {...runFor(kind, row), id: crypto.randomUUID()}, exercise = buildExercise(run, workshop);
    const stored = exercise && await memory.change(record => noteSeen(saveRun(endRun(record), run), exercise.facts));
    starting = false;
    if (stored && memory.record.run?.id === run.id) ontrain(); else note = 'Øvingen kunne ikke startes. Ingenting er endret. Prøv en gang til.';
  }
  const shorten = text => String(text).length > 90 ? `${String(text).slice(0, 88).replace(/\s+\S*$/, '')} …` : text;
  const doneLine = key => { const done = trainedAt(key); return done ? `Øvd ${shortDate(done.at)}${done.total ? `, ${done.right} av ${done.total} riktig` : ''}` : ''; };
</script>

{#snippet pairRow(pair)}
  <li><div class="mem-words"><strong>{mixTitle(pair)}</strong><small>{mixLine(pair)}</small>{#if doneLine(pair.key)}<small>{doneLine(pair.key)}</small>{/if}</div>{#if possible('pair', pair)}<button class="secondary sm" disabled={starting || busy || memory.locked} aria-label={`Øv på forskjellen: ${mixTitle(pair)}`} onclick={() => start('pair', pair)}>Øv</button>{/if}</li>
{/snippet}

<div class="mem">
{#if failed}<p>Historikken kunne ikke regnes ut. Svarene dine er i behold. Lukk Atlas og prøv igjen.</p>
{:else if !result || !memory.ready}<p class="muted" aria-busy="true">Regner på svarene dine …</p>
{:else}
  <section aria-label="Det du husker nå">
    {#if head.ready}
      <p class="mem-lead">Nå husker du trolig</p>
      <p class="mem-number"><strong>{head.held}</strong> av {head.met} kort</p>
      <p class="muted">Et anslag, ikke en telling. {head.range}</p>
      {#if result.curve.length}<Curve points={result.curve} now={result.at} />{:else}<p class="muted">Kurven over tid kommer når du har øvd i en uke.</p>{/if}
      <details class="s-disclosure"><summary>Hva tallet betyr</summary>
        <p>For hvert kort du har svart på, regner Atlas ut sjansen for at du svarer riktig uten hjelp akkurat nå. Sjansen bygger på når du svarte sist, og på hvordan det har gått med kortet før. Tallet er summen av disse sjansene.</p>
        <p>Atlas vet ikke hvilke av kortene du har glemt. Spennet viser hva tilfeldigheter gjør med summen{result.fit.ready ? ', og hvor mye anslaget har bommet på svarene dine til nå' : '. Hvor godt anslaget treffer for deg, er ikke målt ennå'}.</p>
        <p>Regnestykket er det samme som bestemmer når kortene kommer tilbake, med verdier som passer for folk flest. Ekstraøving, spill og det du lærer andre steder, er ikke med, så du kan huske mer. I flervalg kan du gjette riktig, så noe kan også være gjetting.</p>
      </details>
    {:else}<h2>{head.title}</h2><p>{head.text}</p>{/if}
  </section>

  {#if memory.record.run && !memory.locked}<section class="mem-open"><h2>Påbegynt øving</h2><div class="mem-acts"><button class="primary" onclick={ontrain}>Fortsett</button><button class="quiet" onclick={async () => { if (await memory.change(record => endRun(record))) onend(); }}>Avslutt</button></div></section>{/if}

  {#if result.answers}
    <section><h2>Holder på å glippe</h2>
      {#if result.slipping.length}
        <p>{cards(result.slipping.length)} er under 80&nbsp;%. Lavest nå:</p>
        <ul class="mem-list mem-tight">{#each result.slipping.slice(0, 3) as row (row.key)}<li><div class="mem-words"><span>{shorten(row.target.prompt)}</span></div><span class="mem-share">{percent(row.chance)}</span></li>{/each}</ul>
        {#if round.length}<button class="primary" disabled={busy} onclick={() => onrescue(round.map(target => target.id))}>Redningsrunde med {cards(round.length)}</button>
        {:else}<p class="muted">Du har nettopp sett svarene på disse. Prøv dem i morgen, så er det hukommelsen som svarer.</p>{/if}
      {:else}<p>Ingen kort er under 80&nbsp;% nå.</p>{/if}
      {#if result.soon.length}<p class="muted">{cards(result.soon.length)} kommer under 80&nbsp;% de neste {SOON_DAYS} dagene hvis du ikke repeterer. Dagens økt henter fram slike kort etter hvert.</p>{/if}
    </section>

    <section><h2>Blandes sammen</h2>
      {#if patterns.length}<ul class="mem-list">{#each all ? patterns : patterns.slice(0, 4) as pair (pair.key)}{@render pairRow(pair)}{/each}</ul>{#if patterns.length > 4 && !all}<button class="quiet" onclick={() => { all = true; }}>Vis alle {patterns.length}</button>{/if}
      {:else if !result.wrong}<p>Du har ingen gale svar å lære av ennå.</p>
      {:else if !result.wrongKept}<p>Atlas vet ikke ennå hva du blander sammen.</p>
      {:else}<p>Ingen par er byttet om mer enn én gang.</p>{/if}
      {#if once.length}<details class="s-disclosure"><summary>Skjedd én gang ({once.length})</summary><p class="muted">Én gang kan være tilfeldig, så dette er ikke et mønster.</p><ul class="mem-list">{#each once.slice(0, 12) as pair (pair.key)}{@render pairRow(pair)}{/each}</ul></details>{/if}
      {#if result.wrong > result.wrongKept}<p class="muted">Atlas vet hva du svarte på {result.wrongKept} av {result.wrong} gale svar. Fra utgave 1.18.0 lagres det når svaret er en tekst, et valg eller et sted.</p>{/if}
    </section>

    <section><h2>Vil ikke sitte</h2>
      {#if stuck.length}<p class="muted">Bommet på minst fire ganger, på minst tre dager.</p><ul class="mem-list">{#each stuck.slice(0, 6) as row (row.key)}<li><div class="mem-words"><strong>{shorten(row.target.prompt)}</strong><small>Bommet {row.misses} av {row.asked} ganger{doneLine(row.key) ? `. ${doneLine(row.key)}` : ''}</small></div><button class="secondary sm" disabled={starting || busy || memory.locked} aria-label={`En annen vei inn: ${row.target.prompt}`} onclick={() => start('stuck', row)}>Annen vei</button></li>{/each}</ul>{#if stuck.length > 6}<p class="muted">{stuck.length - 6} til.</p>{/if}
      {:else}<p>Ingen kort er bommet på igjen og igjen.</p>{/if}
    </section>
    {#if note}<p role="alert">{note}</p>{/if}
    {#if memory.locked}<p>Øvingene er lagret av en nyere utgave av Atlas. Oppdater appen for å fortsette med dem.</p>{/if}
    <p class="muted">{SCHEDULE_LINE}</p>

    {#if head.ready}<section><h2>Fag for fag</h2><ul class="mem-list mem-tight">{#each result.subjects as subject (subject.id)}<li class="mem-subject"><div class="mem-words"><strong>{subject.title}</strong><small>{subject.met < 5 ? `${cards(subject.met)}, for lite til et anslag` : `Husker trolig ${Math.round(subject.held)} av ${subject.met}`}</small>{#if subject.met >= 5}<span class="bar small"><span style:width={`${Math.round(subject.share * 100)}%`}></span></span>{/if}</div>{#if subject.met >= 5}<span class="mem-share">{percent(subject.share)}</span>{/if}</li>{/each}</ul></section>
      <section><h2>Treffer anslaget?</h2><p>{fitLine(result.fit)}</p>
        {#if result.fit.ready && result.fit.bins.length}<table class="mem-table"><thead><tr><th scope="col">Atlas ventet</th><th scope="col">Riktig</th><th scope="col">Svar</th></tr></thead><tbody>{#each result.fit.bins as bin (bin.label)}<tr><th scope="row">{bin.label}</th><td>{percent(bin.right)}</td><td>{bin.n}</td></tr>{/each}</tbody></table>{/if}
        <p class="muted">Svar med hint teller som ikke husket. Repetisjonsplanen endres ikke av dette.</p></section>{/if}
  {/if}
  <Hooks {memory} />
{/if}
</div>
