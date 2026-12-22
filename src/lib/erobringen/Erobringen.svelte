<script>
  // Erobringen: choosing a step, playing on the map and the summary. Every step is worked out by engine.js and saved before
  // anything moves on the screen, so the app can be closed at any moment and the game goes on from the same place.
  import './theme.css';
  import {onMount, tick, untrack} from 'svelte';
  import AnswerPanel from '../games/AnswerPanel.svelte';
  import QuestionPanel from '../games/QuestionPanel.svelte';
  import Sheet from '../games/Sheet.svelte';
  import {finishRun, loadRecord, saveRecord} from '../games/record.js';
  import {gameChests, readWins} from '../games/rewards.js';
  import {createGameSounds} from '../games/sound.js';
  import {saveDraft} from '../games/draft.js';
  import Board from './Board.svelte';
  import Choice from './Choice.svelte';
  import Home from './Home.svelte';
  import Lands from './Lands.svelte';
  import Rules from './Rules.svelte';
  import Score from './Score.svelte';
  import Summary from './Summary.svelte';
  import Table from './Table.svelte';
  import {LANDS, landById, neighbours, shortName} from './lands.js';
  import {createLandDeck} from './questions.js';
  import {ME, RULES, act, booksIn, fromFor, hintPrice, landsOf, mendRun, nameOf, newRun, pointsOf, priceOf, rankOf, reachable, readRun, stateOf, summarise, winKey} from './engine.js';
  import {books, countriesOf, eventText, list, outcomeText, report, stakeText, worthText} from './sides.js';
  let {db, data, maps = [], reviews = [], knownNames = null, index = null, look = 'fun', sound = true, reward = null, chestsOn = true, onsound, onpractise, onwin, onfail, onstate = () => {}, onclose} = $props();

  const GAME = 'erobringen';
  const calm = untrack(() => look === 'boring') || (typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const sounds = createGameSounds({enabled: () => sound});
  let world = $derived(maps.find(map => map.id === 'world'));
  let record = $state.raw(null), run = $state.raw(null), ended = $state.raw(null), deck = $state.raw(null);
  let locked = $state(false), lost = $state(false), problem = $state(''), busy = $state(false), sheet = $state(''), picked = $state(''), rewardNote = $state(''), stopping = $state(false);
  // What the others did, played back one thing at a time. The game itself is already saved with all of it done.
  let replay = $state.raw(null), timer = 0;
  let view = $state(null), map = $state(), start = $state.raw(null);
  let scene = $derived(run?.scene), onMap = $derived(Boolean(run) && scene.type !== 'question');
  let card = $derived(scene?.type === 'question' && deck ? deck.card(scene.card) : null);
  let reach = $derived(!run || scene.type === 'end' ? [] : scene.type === 'start' ? scene.offers : scene.type === 'turn' ? reachable(run) : []);
  let shownReach = $derived(scene?.type === 'turn' && !run.tries ? [] : reach);
  let land = $derived(landById(picked)), told = $derived(scene?.type === 'rivals' ? report(scene.events) : null), now = $derived(replay ? replay.events[replay.at] : null);
  const domainTitle = id => data.curriculum.domains.find(domain => domain.id === id)?.title || '';
  const sourcesOf = target => (target?.sourceIds || []).map(id => data.sources.find(source => source.id === id)).filter(Boolean);
  const cardSource = source => source.card ? sourcesOf(data.targets.find(target => target.id === source.card))[0] : source;
  const TIE = {place: () => 'om stedet', capital: () => 'hovedstad', near: target => domainTitle(target.domainId), subject: target => domainTitle(target.domainId), back: () => 'kommer igjen'};
  let eyebrow = $derived(card ? `${shortName(landById(scene.to))} · ${scene.hard ? 'hardt, ' : ''}${TIE[scene.tie](card)}` : '');
  let stake = $derived(card ? stakeText({hits: scene.hard || scene.tie === 'back' ? RULES.hard : 1, need: booksIn(run, scene.to), price: priceOf(run, ME, scene.from), from: scene.from}) : '');
  let hintCost = $derived(card && !scene.answered ? hintPrice(run, card.domainId) : 0), mayHint = $derived(Boolean(card) && scene.hints < deck.hints(scene.card).length && run.purses[ME] >= hintCost);

  $effect(() => { onstate({game: GAME, ...stateOf(run, deck), onMap, picked, ...(run ? {} : {screen: ended ? 'summary' : 'home'})}); });
  $effect(() => { document.documentElement.classList.toggle('game-board', onMap); if (onMap) window.scrollTo(0, 0); });

  onMount(() => {
    void open();
    return () => { clearTimeout(timer); document.documentElement.classList.remove('game-board'); sounds.dispose(); onstate(null); };
  });
  const makeDeck = () => createLandDeck({targets: data.targets, reviews, recent: record.recent, knownNames, index});
  async function open() {
    try {
      const loaded = await loadRecord(db, GAME, readRun);
      ({record, locked, lost} = loaded);
      deck = makeDeck();
      const last = record.finished.at(-1);
      if (record.run) {
        const mended = mendRun(record.run, deck);
        // Leaving behind an answered card that is gone can end the game.
        if (mended.status !== 'active') await finish(mended); else { run = mended; begins(run); }
      }
      else if (last?.unseen && Array.isArray(last.table)) { ended = last; void explainReward(last); }
    } catch (failure) { fail(failure); }
  }
  /** A land and the neighbours that fit in a close view. Those far away would push the rest together. */
  const around = id => [id, ...neighbours(id).filter(next => map ? map.apart(id, next) < 78 : true)];
  /** Where the map opens: on the lands to choose between, or on the learner's own and what lies around them. */
  function begins(game) {
    const own = landsOf(game, ME);
    start = game.scene.type === 'start' ? LANDS.map(item => item.id) : own.length > 6 ? own : [...new Set([...own, ...own.slice(0, 2).flatMap(around)])];
  }
  function fail(failure) { problem = 'Det siste ble ikke lagret, så ingenting er endret. Prøv en gang til.'; onfail?.(failure); }

  async function begin(step) {
    if (busy) return;
    busy = true; problem = ''; lost = false; sounds.wake();
    try {
      const started = newRun({step, seed: crypto.randomUUID(), now: new Date().toISOString()});
      record = await saveRecord(db, {...record, run: started});
      picked = ''; view = null; begins(started); run = started; window.scrollTo(0, 0);
    } catch (failure) { fail(failure); }
    busy = false;
  }

  async function step(action) {
    if (busy || !run) return;
    const before = run, next = act(before, {...action, now: new Date().toISOString()}, deck);
    if (next === before) return;
    busy = true; problem = ''; sounds.wake();
    try {
      if (next.status === 'active') record = await saveRecord(db, {...record, run: next});
      else await finish(next);
    } catch (failure) { fail(failure); busy = false; return; }
    busy = false;
    if (next.status !== 'active') return;
    run = next;
    if (['answer', 'pass'].includes(action.type)) sounds.play(!next.scene.answered.correct ? 'wrong' : next.won.length > before.won.length ? 'back' : 'right');
    if (action.type === 'start') { picked = ''; sounds.play('find'); await tick(); map?.show(around(action.land)); }
    if (action.type === 'done') { picked = ''; play(before, next); }
    if (action.type === 'next') { picked = ''; if (before.scene.type === 'rivals') { await tick(); const own = landsOf(next, ME); map?.show(own.length > 1 ? own : around(own[0])); } }
    if (next.scene.type !== before.scene.type || next.scene.card !== before.scene.card || Boolean(next.scene.answered) !== Boolean(before.scene.answered)) await top();
  }
  async function top() {
    await tick();
    if (onMap) return;
    window.scrollTo({top: 0, behavior: 'instant'});
    if (!scene?.answered) document.querySelector('.play #game-question')?.focus({preventScroll: true});
  }

  function play(before, after) {
    const events = after.scene.events;
    if (calm || !events.length) return;
    replay = {events, at: 0, board: before.board};
    lookAt(events[0]);
  }
  // First where it goes, then what came of it.
  function lookAt(event) {
    if (event.type === 'try') map?.show([event.from, event.to], {pad: 46, least: 210, duration: 420});
    timer = setTimeout(settleEvent, event.type === 'try' ? 750 : 150);
  }
  function settleEvent() {
    if (!replay) return;
    const {events, at, board} = replay, event = events[at];
    const changed = event.type === 'book' ? [event.side, event.books] : event.right ? [event.took ? event.side : event.before, event.books] : board[event.to];
    replay = {events, at, told: true, board: {...board, [event.to]: changed}};
    timer = setTimeout(nextEvent, event.type === 'try' ? 1000 : 350);
  }
  function nextEvent() {
    if (!replay) return;
    const {events, at, board} = replay;
    if (at + 1 >= events.length) { stopReplay(); return; }
    replay = {events, at: at + 1, board};
    lookAt(events[at + 1]);
  }
  function stopReplay() { clearTimeout(timer); replay = null; }

  async function finish(over) {
    const at = new Date().toISOString(), won = over.status === 'won', summary = {...summarise(over, at), unseen: true}, key = winKey(over);
    record = await saveRecord(db, finishRun(record, {summary, bestKey: 'verden', rank: rankOf(over), best: {step: over.step, won, points: pointsOf(over, ME), at}, asked: summary.asked,
      win: won ? {key, at, label: `Erobringen, trinn ${over.step}`} : null}));
    saveDraft(localStorage, '', '');
    sheet = ''; stopping = false; stopReplay(); run = null; ended = summary; sounds.play(won ? 'arrive' : 'end');
    await explainReward(summary);
    if (won) onwin?.();
  }
  /** What the learner is told about the chest: whether it has come, was given before, or waits until tomorrow. */
  async function explainReward(summary) {
    rewardNote = '';
    if (summary.status !== 'won' || !chestsOn) return;
    const again = record.finished.filter(item => item.status === 'won' && item.step === summary.step).length > 1;
    const given = gameChests(await readWins(db)).some(event => event.key === winKey(summary));
    rewardNote = again ? 'Kisten for dette trinnet fikk du første gang du vant.' : given ? '' : 'Du får en trekiste for dette. Spill gir høyst én kiste om dagen, så den kommer en av de neste dagene.';
  }
  async function leaveSummary(then) {
    const seen = ended;
    try { record = await saveRecord(db, {...record, finished: record.finished.map(item => { if (item.id !== seen.id) return item; const {unseen, ...rest} = item; return rest; })}); } catch (failure) { onfail?.(failure); }
    ended = null;
    window.scrollTo(0, 0);
    deck = makeDeck();
    then?.();
  }
  function pick(id, fly = false) {
    if (replay || scene.type === 'rivals') return;
    picked = scene.type === 'start' && !scene.offers.includes(id) ? '' : id;
    sheet = '';
    if (fly && id) map?.show(around(id));
  }
</script>

{#if problem}<div class="banner error" role="alert"><p>{problem}</p><button class="quiet" onclick={() => { problem = ''; }}>Lukk</button></div>{/if}
{#if locked}
  <h1>Erobringen</h1><p>Spillet ditt er lagret av en nyere utgave av Atlas. Oppdater appen for å fortsette.</p><button class="secondary" onclick={onclose}>Tilbake</button>
{:else if !record || !deck}
  <p class="muted" aria-busy="true">Finner fram kartet …</p>
{:else if ended}
  <div class="e-theme"><Summary summary={ended} {record} {deck} {world} {look} {reward} {rewardNote} {busy} onpractise={(ids, title) => leaveSummary(() => onpractise(ids, title))} onagain={() => leaveSummary()} ondone={() => leaveSummary(onclose)} /></div>
{:else if !run}
  <div class="e-theme"><Home {record} {busy} {lost} onstart={begin} {onclose} /></div>
{:else}
  <div class="play session-view e-theme" class:on-map={onMap}>
    <div class="s-top"><button class="s-back" onclick={onclose} aria-label="Pause spillet og gå tilbake"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m14.5 6-6 6 6 6"/></svg><span>Pause</span></button><span class="round">{run.round ? `Runde ${run.round} av ${RULES.rounds}` : 'Erobringen'}</span><button class="more" onclick={() => { sheet = 'menu'; }}>Mer</button></div>
    {#if run.round}<Score run={replay ? {...run, board: replay.board} : run} ontable={() => { sheet = 'table'; }} />{/if}
    {#if onMap}
      <div class="wide">
        {#if world}<Board bind:this={map} {world} {look} board={replay ? replay.board : run.board} reach={shownReach} {picked} from={scene.type === 'turn' && picked && reach.includes(picked) && run.tries ? fromFor(run, ME, picked) : ''} plans={scene.type === 'turn' ? run.plans : []} crates={run.crates} waiting={run.missed.map(item => item.land)} arrow={now?.type === 'try' ? now : null} offered={scene.type === 'start'} bind:view {start}
          label="Kart over landene. Trykk på et land for å velge det, dra for å flytte og knip for å zoome. Knappen under kartet viser landene som liste." onpick={id => pick(id)} />{/if}
        <div class="panel">
          {#if scene.type === 'start'}
            {#if land}<h2>{land.name}</h2><div class="words"><p>{land.why} Har du landet, får du gratis hint i {domainTitle(land.subject)}.</p><p>{worthText(land.region)}</p></div>
            {:else}<h2>Hvor vil du begynne?</h2><div class="words"><p>Velg ett av de tre stedene. Du får et bibliotek der og ett i nabolandet, og de andre begynner et annet sted i verden.</p></div>{/if}
            <div class="offers" role="group" aria-label="Steder å begynne">{#each scene.offers as id (id)}<button class="chip" aria-pressed={picked === id} onclick={() => pick(id, true)}>{shortName(landById(id))}</button>{/each}</div>
            <button class="primary" disabled={!picked || busy} onclick={() => step({type: 'start', land: picked})}>{picked ? `Begynn i ${land.name}` : 'Velg et sted'}</button>
          {:else if scene.type === 'rivals'}
            <div class="words told" aria-live="polite">
              {#if replay}<p class="now">{replay.told || now.type === 'book' ? eventText(now) : `${nameOf(now.side)} går til ${landById(now.to).name} …`}</p>
              {:else}
                {#if told.mine.length}<ul class="mine">{#each told.mine as line}<li>{line}</li>{/each}</ul>{:else}<p><strong>Ingen prøvde å ta land fra deg.</strong></p>{/if}
                <ul>{#each told.rest as line}<li>{line}</li>{/each}{#if told.missed}<li>{told.missed === 1 ? 'Ett galt svar' : `${told.missed} gale svar`} fra de andre om andre land.</li>{/if}</ul>
              {/if}
            </div>
            {#if replay}<button class="secondary" onclick={stopReplay}>Hopp over</button>
            {:else}<button class="primary" disabled={busy} onclick={() => step({type: 'next'})}>{run.round >= RULES.rounds ? 'Se hvordan det gikk' : `Til runde ${run.round + 1}`}</button>{/if}
          {:else if scene.type === 'turn'}
            <Choice {run} {picked} {reach} {busy} {domainTitle} ongo={hard => step({type: 'go', to: picked, hard})} onstrengthen={() => step({type: 'strengthen', land: picked})} onmore={() => step({type: 'more'})} ondone={() => step({type: 'done'})} onlist={() => { sheet = 'lands'; }} onsheet={() => { sheet = 'land'; }} />
          {/if}
        </div>
      </div>
    {:else if card}
      {#key `${scene.card}:${Boolean(scene.answered)}`}
        {#if !scene.answered}
          {#if scene.tie === 'back'}<p class="s-retry">Du bommet på dette tidligere. Nå teller det dobbelt.</p>{/if}
          <QuestionPanel question={deck.question(scene.card)} {eyebrow} note={stake} hints={deck.hints(scene.card).slice(0, scene.hints)} more={mayHint} hintNote={hintCost ? books(hintCost) : 'gratis'} removed={deck.removed(scene.card, {hints: scene.hints})} runId={run.id} {busy}
            onanswer={answer => step({type: 'answer', answer})} onhint={() => step({type: 'hint'})} onpass={() => step({type: 'pass'})} />
        {:else}
          {@const result = scene.answered}
          <AnswerPanel target={card} {result} given={deck.label(scene.card, result.answer)} {eyebrow} sources={sourcesOf(card)} onapprove={card.mode === 'recall' && result.answer.trim() && !result.correct ? () => step({type: 'approve'}) : null}>
            <p class="outcome" class:won={result.took}>{outcomeText(scene, run.purses[ME])}</p>
          </AnswerPanel>
          <div class="s-bar"><button class="primary" disabled={busy} onclick={() => step({type: 'next'})}>Til kartet</button></div>
        {/if}
      {/key}
    {/if}
  </div>
  {#if sheet}<div class="e-theme">
    {#if sheet === 'table'}<Sheet title="Stillingen" onclose={() => { sheet = ''; }}><Table {run} /></Sheet>
    {:else if sheet === 'lands'}<Sheet title="Velg et land" onclose={() => { sheet = ''; }}><Lands {run} {domainTitle} onpick={id => pick(id, true)} /></Sheet>
    {:else if sheet === 'rules'}<Sheet title="Slik virker spillet" onclose={() => { sheet = ''; }}><Rules step={run.step} /></Sheet>
    {:else if sheet === 'land' && land}{@const source = cardSource(land.source)}
      <Sheet title={land.name} onclose={() => { sheet = ''; }}>
        <p class="fact">{land.why}</p>
        {#if source}<p class="s-meta">Kilde: <a href={source.url} target="_blank" rel="noreferrer">{source.title} ↗</a></p>{/if}
        <p>{land.countries.length > 1 ? `Her ligger ${countriesOf(land.id)}.` : ''} Den som har landet, får gratis hint i {domainTitle(land.subject)}.</p>
        <p>Naboer: {list(neighbours(land.id).map(id => landById(id).name))}.</p>
        <p>{worthText(land.region)}</p>
      </Sheet>
    {:else if sheet === 'menu'}
      <Sheet title="Erobringen" onclose={() => { sheet = ''; stopping = false; }}>
        <div class="menu">
          <button class="secondary" onclick={() => { sheet = 'rules'; }}>Slik virker spillet</button>
          <button class="secondary" onclick={() => onsound?.(!sound)}>Lyd: {sound ? 'på' : 'av'}</button>
          {#if stopping}<p>Avslutte spillet? Det regnes ikke som en seier, men du får se hva du svarte.</p><button class="primary" disabled={busy} onclick={() => step({type: 'stop'})}>Avslutt spillet</button><button class="quiet" onclick={() => { stopping = false; }}>Fortsett å spille</button>
          {:else}<button class="quiet danger" onclick={() => { stopping = true; }}>Avslutt spillet</button>{/if}
        </div>
      </Sheet>{/if}
  </div>{/if}
{/if}

<style>
  .play :global(h1:focus){outline:none}
  .s-top{gap:10px}
  .play:not(.on-map) :global(.score){margin-bottom:18px}
  .round{flex:1;text-align:center;font-size:14.5px;font-weight:650}
  .more{min-width:44px;min-height:44px;margin-right:40px;padding:0 10px;border:0;background:transparent;box-shadow:none;color:inherit;font-size:14.5px;font-weight:650}
  .outcome{margin:0 0 12px;padding:10px 14px;border-radius:var(--r-m);background:var(--surface-2);font-size:16px;font-weight:600;line-height:1.45}
  .outcome.won{background:var(--ok-soft,var(--accent-soft))}
  .fact{margin:12px 0 4px;font-size:17px;line-height:1.5}
  .menu{display:grid;gap:10px;padding:10px 0}
  .menu p{margin:6px 0 0;font-size:15.5px}
  /* The map fills the window, and what the learner chooses is always in reach under it. */
  .on-map{display:flex;flex-direction:column;height:calc(100dvh - env(safe-area-inset-top) - 4px)}
  .wide{display:flex;flex-direction:column;flex:1;min-height:0;margin:0 calc(var(--gutter)*-1);border-top:1px solid var(--line-strong)}
  .panel{flex:none;display:flex;flex-direction:column;justify-content:flex-end;min-height:248px;padding:9px var(--gutter) calc(12px + env(safe-area-inset-bottom));border-top:1px solid var(--line-strong);background:var(--bg)}
  .panel h2{margin:0 0 5px;font-size:19px}
  .words{flex:1}
  .words p{margin:0 0 5px;font-size:15px;line-height:1.42}
  .told{max-height:158px;overflow-y:auto;margin-bottom:8px;overscroll-behavior:contain}
  .told .now{padding-top:14px;font-size:18px;font-weight:650;line-height:1.4;text-align:center}
  .told ul{margin:0;padding:0;list-style:none}
  .told li{padding:3px 0;font-size:14.5px;line-height:1.38}
  .told .mine li{font-weight:700}
  .offers{display:flex;gap:8px;margin:6px 0 10px}
  .offers .chip{flex:1;min-height:46px;padding:4px 6px;font-size:14.5px;font-weight:650;white-space:normal;line-height:1.2}
  :global(html.game-board .app-shell.app-shell){padding-bottom:0}
  :global(html.game-board){overflow:hidden}
  :global([data-look="fun"]) .on-map{height:calc(100dvh - env(safe-area-inset-top) - env(safe-area-inset-bottom) - 24px)}
  :global([data-look="fun"]) .on-map .s-top{margin-bottom:6px}
  :global([data-look="fun"]) .wide{border-top:2px solid var(--edge)}
  :global([data-look="fun"]) .panel{padding-bottom:14px;border-top:2px solid var(--edge);border-radius:0 0 12px 12px}
</style>
