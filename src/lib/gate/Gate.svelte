<script>
  // Dagens gåte: the start of a riddle, the clues and the guesses, the answer, and the riddles from other days. Every step
  // is worked out by engine.js and saved before the screen changes, so the app can be closed at any moment.
  import {onMount, tick, untrack} from 'svelte';
  import {loadRecord, saveRecord} from '../games/record.js';
  import {readDraft, saveDraft} from '../games/draft.js';
  import {gameChests, readWins} from '../games/rewards.js';
  import {createGameSounds} from '../games/sound.js';
  import Archive from './Archive.svelte';
  import Clues from './Clues.svelte';
  import GuessField from './GuessField.svelte';
  import Result from './Result.svelte';
  import Rules from './Rules.svelte';
  import Statistics from './Statistics.svelte';
  import {GAME, finish, guess, isOver, keep, mend, openState, readResult, readRun, readView, setView, show, shown, skip, start, winKey} from './engine.js';
  import {pageFor, sourcesFor} from './facts.js';
  import {createGuesses, KINDS} from './guesses.js';
  import {createAtlas, nearness} from './near.js';
  import {CLUES, dateLabel, numberFor, riddleIdFor, untilTomorrow} from './schedule.js';
  import {NAMES, RIDDLES, riddleById} from './riddles/index.js';
  import {ORDER} from './riddles/order.js';
  let {db, data, sound = true, reward = null, chestsOn = true, onread, onwin, onfail, onstate = () => {}, onclose} = $props();

  const sounds = createGameSounds({enabled: () => sound});
  const shelf = {getItem: key => localStorage.getItem(`${key}-gate`), setItem: (key, value) => localStorage.setItem(`${key}-gate`, value), removeItem: key => localStorage.removeItem(`${key}-gate`)};
  let record = $state.raw(null), locked = $state(false), lost = $state(false), problem = $state(''), message = $state(''), busy = $state(false);
  let clock = $state.raw(new Date()), chosen = $state(0), archive = $state(false), text = $state(''), picked = $state.raw(null), offered = $state.raw([]), rewardNote = $state('');
  let today = $derived(numberFor(clock));
  let n = $derived(chosen || today);
  let running = $derived(record ? openState(record, n) : null), result = $derived(record ? readResult(record, n) : null);
  let riddle = $derived(riddleById.get((result || running)?.id || riddleIdFor(n, ORDER)) || null);
  let kind = $derived(riddle ? KINDS[riddle.kind] : null);
  let title = $derived(n === today ? 'Dagens gåte' : `Gåten fra ${dateLabel(n, clock)}`);
  // The names that can be guessed are worked out when a riddle is open, not when the page is.
  let lookup = $state.raw(null), atlas = null;
  let answer = $derived(lookup && riddle ? lookup.byId.get(riddle.page.startsWith('unit:') ? `gate:${riddle.id}` : riddle.page) : null);
  let options = $derived(offered.length ? offered : lookup && riddle && !picked ? lookup.suggest(text, riddle.kind) : []);
  let unfinished = $derived((record?.run?.open || []).filter(state => state.n !== n && state.n <= today).sort((a, b) => b.n - a.n));
  let screen = $derived(archive ? 'archive' : result ? 'result' : running ? 'play' : 'start');

  $effect(() => { onstate({game: GAME, playing: screen === 'play', screen, step: n, clues: running ? shown(running) : result?.clues || 0, answered: Boolean(result), card: riddle && (running || result) && !archive ? {id: `gate:${n}`, prompt: riddle.clues[Math.max(0, (running ? shown(running) : result.clues || CLUES) - 1)], mode: 'recall'} : null}); });
  $effect(() => { if (record) setView(sessionStorage, chosen || 'today'); });
  $effect(() => { if (running) untrack(prepare); });
  $effect(() => { if (running) saveDraft(shelf, `gate:${n}`, text); });

  onMount(() => {
    void open();
    let midnight;
    const look = () => { clock = new Date(); clearTimeout(midnight); midnight = setTimeout(look, Math.min(untilTomorrow(clock) + 500, 1800000)); };
    const back = () => { if (document.visibilityState === 'visible') look(); };
    look(); document.addEventListener('visibilitychange', back);
    return () => { clearTimeout(midnight); document.removeEventListener('visibilitychange', back); sounds.dispose(); onstate(null); };
  });
  async function open() {
    try {
      const loaded = await loadRecord(db, GAME, readRun);
      ({locked, lost} = loaded);
      const at = readView(sessionStorage, loaded.record = mend(loaded.record, id => riddleById.has(id)));
      chosen = at === numberFor(new Date()) ? 0 : at;
      record = loaded.record;
      if (openState(record, at)) text = readDraft(shelf, `gate:${at}`);
      else if (readResult(record, at)) void explainReward();
    } catch (failure) { fail(failure); }
  }
  function fail(failure) { problem = 'Det siste ble ikke lagret, så ingenting er endret. Prøv en gang til.'; onfail?.(failure); }
  function prepare() { if (!lookup) { lookup = createGuesses(data, RIDDLES, NAMES); atlas = createAtlas(data); } }
  function clear() { text = ''; picked = null; offered = []; message = ''; }

  /** Saves first. The screen follows what was saved. */
  async function save(next) {
    if (busy) return false;
    busy = true; problem = '';
    try { record = await saveRecord(db, next); return true; } catch (failure) { fail(failure); return false; } finally { busy = false; }
  }
  async function begin() {
    if (!riddle) return;
    sounds.wake(); clear();
    // The day can have changed since the page was drawn; a riddle counts as today's only when it is.
    clock = new Date();
    if (await save(keep(record, start(n, riddle.id, today, clock), clock))) { await tick(); scrollTo({top: 0, behavior: 'instant'}); document.querySelector('#gate-question')?.focus({preventScroll: true}); }
  }
  async function step(next, right = null) {
    if (next === running) return;
    sounds.wake();
    const now = new Date(), over = isOver(next), won = over && next.marks.endsWith('r'), before = record.wins.length;
    if (!await save(over ? finish(record, next, now) : keep(record, next, now))) return;
    clear();
    if (right !== null || over) sounds.play(won ? 'arrive' : over ? 'end' : 'wrong');
    if (over) { document.activeElement?.blur?.(); await tick(); scrollTo({top: 0, behavior: 'instant'}); document.querySelector('#gate-answer')?.focus({preventScroll: true}); await explainReward(); if (record.wins.length > before) onwin?.(); return; }
    await tick();
    document.querySelector('.clue.is-latest')?.scrollIntoView({block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
  }
  function submit() {
    if (!lookup || busy || !text.trim()) return;
    const found = picked ? {entry: picked, spelled: true} : lookup.read(text, riddle.kind);
    message = ''; offered = [];
    if (found.entry && !found.spelled) { picked = found.entry; text = found.entry.name; message = `Mente du ${found.entry.name}? Trykk Gjett en gang til.`; return; }
    if (found.entry) {
      if (running.guesses.some(item => item.id === found.entry.id)) { clear(); message = `Du har alt gjettet ${found.entry.name}. Det kostet ingenting.`; return; }
      const right = found.entry.id === answer?.id;
      void step(guess(running, found.entry, right, right ? [] : nearness(found.entry, answer, atlas)), right);
      return;
    }
    if (found.options) { offered = found.options; message = 'Velg den du mener.'; return; }
    message = found.other ? `${found.other.name} er ${KINDS[found.other.kind].one}. Svaret er ${kind.one}. Det kostet ingenting.` : `Atlas finner ikke «${text.trim()}». Prøv en annen skrivemåte. Det kostet ingenting.`;
  }
  function pick(entry) { picked = entry; text = entry.name; offered = []; message = ''; }
  function type(value) { text = value; picked = null; offered = []; message = ''; }

  /** What is said about the chest when it does not come at once. */
  async function explainReward() {
    rewardNote = '';
    const done = readResult(record, n);
    if (!done?.clues || !done.own || !chestsOn) return;
    const events = gameChests(await readWins(db));
    rewardNote = events.some(event => event.key === winKey(n)) ? '' : 'Du får en trekiste for gåten. Spill gir høyst én kiste om dagen, så den kommer en av de neste dagene.';
  }
  async function visit(number) {
    clear(); archive = false; chosen = number === today ? 0 : number;
    if (record.run && record.run.current !== number) await save(show(record, number));
    if (openState(record, number)) text = readDraft(shelf, `gate:${number}`);
    void explainReward(); scrollTo(0, 0);
  }
  async function back() {
    if (archive) { archive = false; scrollTo(0, 0); return; }
    if (chosen && chosen !== today) { await visit(today); return; }
    onclose();
  }
</script>

{#if problem}<div class="banner error" role="alert"><p>{problem}</p><button class="quiet" onclick={() => { problem = ''; }}>Lukk</button></div>{/if}
{#if locked}
  <h1>Dagens gåte</h1><p>Gåtene dine er lagret av en nyere utgave av Atlas. Oppdater appen for å fortsette.</p><button class="secondary" onclick={onclose}>Tilbake</button>
{:else if !record}
  <p class="muted" aria-busy="true">Finner fram gåten …</p>
{:else if today < 1 || !riddle}
  <h1>Dagens gåte</h1><p>Telefonen sier at det er {clock.toLocaleDateString('nb-NO', {day: 'numeric', month: 'long', year: 'numeric'})}. Den første gåten kom {dateLabel(1)}. Sjekk datoen på telefonen.</p><button class="secondary" onclick={onclose}>Tilbake</button>
{:else}
  <div class="gate" class:session-view={screen === 'play'}>
    <div class="s-top"><button class="s-back" onclick={back} aria-label={screen === 'play' ? 'Pause gåten og gå tilbake' : 'Tilbake'}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m14.5 6-6 6 6 6"/></svg><span>{screen === 'play' ? 'Pause' : archive || chosen && chosen !== today ? 'Dagens gåte' : 'Spill'}</span></button></div>
    {#if archive}
      <Archive {record} {today} {clock} order={ORDER} onopen={visit} />
    {:else if screen === 'play'}
      <p class="eyebrow">{title}{n === today ? ` · ${dateLabel(n, clock)}` : ''}</p>
      <h1 id="gate-question" tabindex="-1">{kind.ask}</h1>
      <p class="is">Svaret er {kind.one}.</p>
      <Clues clues={riddle.clues.slice(0, shown(running))} marks={running.marks} guesses={running.guesses} latest={shown(running)} />
      <GuessField {text} {options} {picked} {message} {busy} last={shown(running) === CLUES} ready={Boolean(lookup)} ontype={type} onpick={pick} onsubmit={submit} onskip={() => step(skip(running))} />
    {:else}
      {#if screen === 'result'}
        <Result {riddle} {result} {title} date={dateLabel(n, clock)} page={pageFor(riddle, data)} sources={sourcesFor(riddle, data)} {onread}>
          {#if result.own && result.clues}{@render reward?.(winKey(n))}{/if}
          {#if rewardNote}<p class="s-meta">{rewardNote}</p>{/if}
        </Result>
        {#if n === today}<p class="s-meta next">Neste gåte kommer ved midnatt.</p>{/if}
      {:else}
        <p class="eyebrow">{n === today ? clock.toLocaleDateString('nb-NO', {weekday: 'long', day: 'numeric', month: 'long'}) : 'Fra arkivet'}</p>
        <h1>{title}</h1>
        {#if lost}<p class="told" role="status">En påbegynt gåte var skadet og kunne ikke åpnes. Resultatene dine er i behold.</p>{/if}
        <p class="lead">{n === today ? 'I dag er svaret' : 'Svaret er'} {kind.one}. Hvor mange ledetråder trenger du?</p>
        <button class="primary" disabled={busy} onclick={begin}>Vis første ledetråd</button>
        {#if n !== today}<p class="s-meta">Gåter fra arkivet teller i statistikken, men gir ingen kiste.</p>{/if}
      {/if}
      {#each unfinished.slice(0, 3) as state (state.n)}<button class="entity-row" onclick={() => visit(state.n)}><span><strong>{state.n === today ? 'Dagens gåte' : `Gåten fra ${dateLabel(state.n, clock)}`}</strong><small>Påbegynt, {shown(state)} av {CLUES} ledetråder</small></span></button>{/each}
      {#if n !== today && !unfinished.some(state => state.n === today)}<button class="entity-row" onclick={() => visit(today)}><span><strong>Til dagens gåte</strong><small>{dateLabel(today, clock)}</small></span></button>{/if}
      <button class="entity-row" onclick={() => { archive = true; scrollTo(0, 0); }}><span><strong>Tidligere gåter</strong><small>Alle siden {dateLabel(1, clock)}</small></span></button>
      <Statistics {record} />
      <details class="rules" open={!Object.keys(record.best).length}><summary>Slik virker gåten</summary><Rules /></details>
    {/if}
  </div>
{/if}

<style>
  h1:focus{outline:none}
  .gate .s-top{margin-bottom:10px}
  .is{margin:4px 0 16px;color:var(--muted);font-size:16px}
  .lead{margin:10px 0 18px;font-size:17px;line-height:1.5}
  .next{margin:14px 0 6px}
  .told{margin:10px 0 0;padding:10px 12px;border-radius:var(--r-m);background:var(--accent-soft);font-size:15px}
  .gate :global(.entity-row strong){font-size:17px}
  .gate :global(.entity-row small){font-size:14px}
  .primary + .s-meta{margin-top:12px}
  .primary + :global(.entity-row),.s-meta + :global(.entity-row){margin-top:14px}
  .rules{margin-top:20px}
  .gate > .entity-row + .rules{margin-top:0;border-top:0}
</style>
