<script>
  // One exercise, for two things that are mixed up or for a card that does not stick. Every step is stored before the
  // screen changes, so the app can be closed at any moment. Nothing here touches the answers or the repetition plan.
  import {onMount, tick, untrack} from 'svelte';
  import PlaceMap from './PlaceMap.svelte';
  import {advance, buildExercise, canContinue, resultOf, stageOf} from './exercises.js';
  import {LIMITS, endRun, hookFor, noteSeen, saveRun, setHook} from './record.js';
  import {readDraft, saveDraft} from './store.js';
  import {mixTitle, shortDate} from './wording.js';
  let {memory, workshop, data, maps = [], due = () => null, onstate = () => {}, onclose, ondone} = $props();
  let run = $derived(memory.record.run), exercise = $derived.by(() => { if (!run) return null; try { const built = buildExercise(run, workshop); return canContinue(run, built) ? built : null; } catch { return null; } });
  let stage = $derived(exercise ? stageOf(run, exercise) : ''), clue = $derived(stage === 'clue' ? exercise.clues[run.step - 1] : null);
  let given = $derived(run && exercise ? run.answers.find(item => item.id === (clue?.id || (stage === 'angle' ? 'angle' : ''))) || null : null);
  let dataset = $derived(maps.find(item => item.id === (exercise?.dataset || exercise?.angle?.map?.dataset)));
  let words = $state(''), busy = $state(false), problem = $state(''), top = $state();
  const sourcesOf = ids => (ids || []).map(id => data.sources.find(source => source.id === id)).filter(Boolean);
  const labelOf = side => side === 'a' ? exercise.a.label : exercise.b.label;
  // Two short names stand beside each other; long ones under each other.
  let beside = $derived(exercise?.type === 'pair' && Math.max(exercise.a.label.length, exercise.b.label.length) <= 18);
  const hookLabel = () => exercise.type === 'pair' ? mixTitle(exercise) : exercise.target.prompt;

  const field = () => run && ['think', 'compare', 'hook'].includes(stage) ? `${run.id}:${stage}` : '';
  $effect(() => { const id = field(); untrack(() => { if (id) words = readDraft(localStorage, id) ?? (stage === 'think' ? run.thought : hookFor(memory.record, run.key)?.text || ''); }); });
  $effect(() => { const id = field(), text = words; if (id) saveDraft(localStorage, id, text); });
  $effect(() => { onstate(run && exercise ? {kind: run.kind, step: run.step, stage, key: `${run.id}:${run.step}`, answered: !clue && stage !== 'angle' || Boolean(given), card: clue ? {id: clue.card, prompt: clue.text} : stage === 'angle' ? {id: exercise.target.id, prompt: exercise.angle.text} : null} : null); });
  let screen = $derived(`${stage}:${run?.step}:${Boolean(given)}`);
  $effect(() => { void screen; void tick().then(() => { top?.focus({preventScroll: true}); window.scrollTo({top: 0, behavior: 'instant'}); }); });
  onMount(() => { window.scrollTo(0, 0); });

  async function step(action) {
    if (busy) return;
    busy = true; problem = '';
    const next = advance(run, exercise, action), {facts} = exercise;
    if (next !== run && !await memory.change(record => record.run?.id === next.id ? noteSeen(saveRun(record, next), facts) : record)) problem = 'Det siste ble ikke lagret. Prøv en gang til.';
    else if (action.type === 'next') saveDraft(localStorage, '');
    busy = false;
  }
  async function finish() {
    if (busy) return;
    busy = true; problem = '';
    const hook = {key: run.key, text: words, label: hookLabel(), cards: exercise.facts}, result = resultOf(run), {facts} = exercise;
    const stored = await memory.change(record => endRun(noteSeen(setHook(record, hook), facts), result));
    busy = false;
    if (!stored) { problem = 'Det siste ble ikke lagret. Prøv en gang til.'; return; }
    saveDraft(localStorage, ''); onstate(null); ondone();
  }
  async function leave() { if (await memory.change(record => endRun(record))) { onstate(null); ondone(); } }
</script>

{#snippet sources(ids, extra = [])}{@const rows = [...extra, ...sourcesOf(ids)]}{#if rows.length}<div class="s-more"><details class="s-disclosure"><summary>Kilder</summary>{#each rows as source}<a class="source-link" href={source.url} target="_blank" rel="noreferrer">{source.title} ↗</a>{/each}</details></div>{/if}{/snippet}
{#snippet verdict(right, answer, chosen, text)}
  <div class="s-feedback" class:is-right={right} class:is-wrong={!right}>
    <p class="s-verdict">{#if right}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>RIKTIG{:else}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><path d="M6.5 6.5l11 11m0-11-11 11"/></svg>IKKE HELT{/if}</p>
    <h1 class="s-answer" class:is-long={answer.length > 48} tabindex="-1" bind:this={top}><span class="sr-only">{right ? 'Riktig. ' : 'Ikke helt. Riktig svar: '}</span>{answer}</h1>
    {#if !right}<div class="s-yours"><p>Du valgte: <strong>{chosen}</strong></p></div>{/if}
    {#if text}<p class="s-explain">{text}</p>{/if}
  </div>
{/snippet}
{#snippet hookField(note)}
  <div class="mem-write"><label class="s-field-label" for="mem-hook">Din huskeregel</label><p class="s-meta">{note}</p>
    <textarea id="mem-hook" class="textarea s-input" rows="3" maxlength={LIMITS.text} bind:value={words} placeholder="Et bilde, et rim eller noe det ligner på"></textarea>
    {#if run.thought && !words.trim()}<button class="quiet" onclick={() => { words = run.thought; }}>Bruk det du skrev først</button>{/if}</div>
{/snippet}

{#if !memory.ready}<p class="muted" aria-busy="true">Henter øvingen …</p>
{:else if !exercise}
  <h1>Øvingen kan ikke fortsette</h1><p>{memory.locked ? 'Den er lagret av en nyere utgave av Atlas. Oppdater appen først.' : run ? 'Innholdet er endret siden sist. Ingen svar er tapt.' : 'Den er alt avsluttet.'}</p><button class="secondary" onclick={run && !memory.locked ? leave : ondone}>Tilbake</button>
{:else}
  <div class="session-view mem-train">
    <div class="s-top"><button class="s-back" onclick={onclose} aria-label="Pause øvingen og gå tilbake"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m14.5 6-6 6 6 6"/></svg><span>Pause</span></button></div>
    <div class="s-progress"><div class="s-progress-line"><div class="s-steps" role="progressbar" aria-label="Steg i øvingen" aria-valuemin="0" aria-valuemax={exercise.steps} aria-valuenow={run.step}>{#each {length: exercise.steps} as _, i}<span class:done={i < run.step} class:independent={i < run.step} class:active={i === run.step} aria-hidden="true"></span>{/each}</div><span class="s-count"><strong>{run.step + 1}</strong>/{exercise.steps}</span></div></div>
    <section class="s-exercise">
    {#if stage === 'think'}
      <p class="eyebrow s-eyebrow">Tenk først</p>
      <h1 class="s-question" tabindex="-1" bind:this={top}>{exercise.both ? `Hva skiller ${exercise.a.label} fra ${exercise.b.label}?` : `Hvorfor er ikke «${exercise.b.label}» svaret?`}</h1>
      {#if !exercise.both}<p class="s-context">{exercise.clues[0].text} Svaret er «{exercise.a.label}».</p>{:else if exercise.question && exercise.kind === 'text'}<p class="s-context">{exercise.question}</p>{/if}
      <label class="s-field-label" for="mem-thought">Skriv kort, eller tenk det gjennom</label>
      <textarea id="mem-thought" class="textarea s-input" rows="3" maxlength={LIMITS.text} bind:value={words}></textarea>
      <div class="s-bar"><button class="primary" disabled={busy} onclick={() => step({type: 'next', thought: words.trim()})}>Videre</button></div>
    {:else if stage === 'clue'}
      <p class="eyebrow s-eyebrow">Hvor hører dette? · {run.step} av {exercise.clues.length}</p>
      {#if !given}
        <h1 class="s-question" tabindex="-1" bind:this={top}>{clue.text}</h1>
        {#if clue.region && dataset}<PlaceMap {dataset} frame={exercise.regions} marked={[clue.region]} alone={clue.kind === 'outline'} label={clue.kind === 'outline' ? 'Omriss av et sted' : 'Kart med ett sted markert'} />{/if}
        <div class="s-choices" class:mem-beside={beside} role="group" aria-label="Velg hvor det hører til">{#each ['a', 'b'] as side}<button class="s-choice" disabled={busy} onclick={() => step({type: 'answer', choice: side})}><span class="s-choice-label">{labelOf(side)}</span></button>{/each}</div>
      {:else}
        <p class="s-question is-answered">{clue.text}</p>
        {#if clue.region && dataset}<PlaceMap {dataset} frame={exercise.regions} marked={[clue.region]} alone={clue.kind === 'outline'} label={labelOf(clue.side)} />{/if}
        {@render verdict(given.correct, labelOf(clue.side), labelOf(given.choice), clue.explanation)}
        {@render sources(clue.sourceIds)}
        <div class="s-bar"><button class="primary" disabled={busy} onclick={() => step({type: 'next'})}>Videre</button></div>
      {/if}
    {:else if stage === 'compare'}
      <p class="eyebrow s-eyebrow">{exercise.both ? 'Side om side' : 'Svaret og forklaringen'} · {resultOf(run).right} av {resultOf(run).total} riktig</p>
      <h1 class="s-question" tabindex="-1" bind:this={top}>{exercise.both ? mixTitle(exercise) : exercise.a.label}</h1>
      {#if exercise.kind === 'map' && dataset}<PlaceMap {dataset} frame={exercise.regions} marked={exercise.regions} label={`${exercise.a.label} og ${exercise.b.label} på kartet`} /><p class="mem-legend"><span><i class="first"></i>{exercise.a.label}</span><span><i class="second"></i>{exercise.b.label}</span></p><p class="s-meta">Kart: {dataset.source.attribution || dataset.source.title}</p>{/if}
      {#each [exercise.a, exercise.b] as side (side.key)}{#if side.told.length}<div class="mem-side">{#if exercise.both}<h2>{side.label}</h2>{/if}{#each side.told as row}{#if row.question}<p class="s-meta">{row.question}</p>{/if}<p>{row.text}</p>{#if row.unit}<p class="s-meta">Fra innføringen i {row.unit}</p>{/if}{/each}</div>{/if}{/each}
      {#if run.thought}<div class="s-yours"><p>Du skrev først: <strong>{run.thought}</strong></p></div>{/if}
      {@render hookField('Vises etter svaret neste gang du får et av disse kortene. Du kan la den stå tom.')}
      {@render sources(exercise.sourceIds)}
      <div class="s-bar"><button class="primary" disabled={busy} onclick={finish}>Ferdig</button></div>
    {:else if stage === 'read'}
      <p class="eyebrow s-eyebrow">Forklaringen først</p>
      <p class="s-question is-answered">{exercise.target.prompt}</p>
      {#if exercise.target.regionId && dataset}<PlaceMap {dataset} frame={[exercise.target.regionId]} marked={[exercise.target.regionId]} label={exercise.target.answer} />{/if}
      <h1 class="s-answer" class:is-long={String(exercise.target.answer).length > 48} tabindex="-1" bind:this={top}>{exercise.target.answer}{exercise.target.numberUnit ? ` ${exercise.target.numberUnit}` : ''}</h1>
      <p class="s-explain">{exercise.target.explanation}</p>
      {#each exercise.told as row}<p class="s-explain">{row.text}</p><p class="s-meta">Fra innføringen i {row.unit}</p>{/each}
      {#if exercise.target.hint}<p class="s-context">{exercise.target.hint}</p>{/if}
      {@render sources(exercise.sourceIds, exercise.sources)}
      <div class="s-bar"><button class="primary" disabled={busy} onclick={() => step({type: 'next'})}>Videre</button></div>
    {:else if stage === 'angle'}
      <p class="eyebrow s-eyebrow">Fra en annen kant</p>
      {#if !given}
        <h1 class="s-question" tabindex="-1" bind:this={top}>{exercise.angle.text}</h1>
        {#if exercise.angle.map && dataset}<PlaceMap {dataset} frame={exercise.angle.options.map(option => option.id)} marked={[exercise.angle.map.region]} label="Kart med ett sted markert" />{/if}
        <div class="s-choices" role="group" aria-label="Svaralternativer">{#each exercise.angle.options as option, i (option.id)}<button class="s-choice" disabled={busy} onclick={() => step({type: 'answer', choice: option.id})}><span class="s-choice-key" aria-hidden="true">{'ABCDEF'[i]}</span><span class="s-choice-label">{option.label}</span></button>{/each}</div>
      {:else}
        {@const label = id => exercise.angle.options.find(option => option.id === id)?.label || ''}
        <p class="s-question is-answered">{exercise.angle.text}</p>
        {@render verdict(given.correct, label(exercise.angle.right), label(given.choice), exercise.angle.note)}
        <div class="s-bar"><button class="primary" disabled={busy} onclick={() => step({type: 'next'})}>Videre</button></div>
      {/if}
    {:else}
      {@const next = due(exercise.target)}
      <p class="eyebrow s-eyebrow">Gjør det til ditt</p>
      <h1 class="s-question" tabindex="-1" bind:this={top}>Hva kan få dette til å henge?</h1>
      <p class="s-context">{exercise.target.prompt} <strong>{exercise.target.answer}</strong></p>
      {@render hookField('Vises etter svaret neste gang du får kortet. Du kan la den stå tom.')}
      <p class="s-next-note">{next ? new Date(next) <= new Date() ? 'Kortet er til repetisjon, men vent helst til i morgen. Et svar de neste tolv timene flytter ikke planen.' : `Repetisjonsplanen er den samme. Kortet kommer ${shortDate(next)}` : 'Repetisjonsplanen er den samme som før.'}</p>
      <div class="s-bar"><button class="primary" disabled={busy} onclick={finish}>Ferdig</button></div>
    {/if}
    {#if problem}<p class="s-meta" role="alert">{problem}</p>{/if}
    </section>
  </div>
{/if}
