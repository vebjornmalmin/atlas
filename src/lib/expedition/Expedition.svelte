<script>
  // Ekspedisjonen: choosing a journey, travelling and the summary. Every step is worked out by engine.js and saved before
  // anything moves on the screen, so the app can be closed at any moment and the journey goes on from the same place.
  import {onMount, tick, untrack} from 'svelte';
  import AnswerPanel from '../games/AnswerPanel.svelte';
  import QuestionPanel from '../games/QuestionPanel.svelte';
  import Sheet from '../games/Sheet.svelte';
  import {createDeck} from '../games/questions.js';
  import {finishRun, loadRecord, saveRecord} from '../games/record.js';
  import {gameChests, readWins} from '../games/rewards.js';
  import {createGameSounds} from '../games/sound.js';
  import {saveDraft} from '../games/draft.js';
  import Bag from './Bag.svelte';
  import Home from './Home.svelte';
  import Hud from './Hud.svelte';
  import Journey from './Journey.svelte';
  import RouteMap from './RouteMap.svelte';
  import Rules from './Rules.svelte';
  import Stops from './Stops.svelte';
  import Summary from './Summary.svelte';
  import {act, amuletWorks, carries, costOf, mendRun, newRun, rankOf, readRun, summarise, usesLeft, winKey} from './engine.js';
  import {eventById} from './events.js';
  import {stopPoint} from './land.js';
  import {STOPS} from './map.js';
  import {placeAt, routeById} from './routes.js';
  let {db, data, maps = [], reviews = [], knownNames = null, index = null, look = 'fun', sound = true, reward = null, chestsOn = true, onsound, onpractise, onunit, onwin, onfail, onstate = () => {}, onclose} = $props();

  const GAME = 'ekspedisjonen';
  const calm = untrack(() => look === 'boring') || (typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const sounds = createGameSounds({enabled: () => sound});
  let record = $state.raw(null), run = $state.raw(null), ended = $state.raw(null), deck = $state.raw(null);
  let locked = $state(false), lost = $state(false), problem = $state(''), busy = $state(false), moving = $state.raw(null), sheet = $state(''), chosen = $state(''), rewardNote = $state('');
  let route = $derived(run ? routeById(run.route) : null), scene = $derived(run?.scene);
  let place = $derived(run ? placeAt(route, run.path.length) : null);
  let onMap = $derived(Boolean(run) && (Boolean(moving) || scene.type === 'map'));
  let card = $derived(scene?.type === 'question' && deck ? deck.card(scene.card) : null);
  const unitTitle = id => data.curriculum.units.find(unit => unit.id === id)?.title || '';
  const domainTitle = id => data.curriculum.domains.find(domain => domain.id === id)?.title || '';
  const sourcesOf = target => (target?.sourceIds || []).map(id => data.sources.find(source => source.id === id)).filter(Boolean);
  const KIND = {question: 'Spørsmål', hard: 'Hardt spørsmål', returning: 'Kommer igjen', camp: 'Nytt forsøk'};
  let eyebrow = $derived(!card ? '' : scene.kind === 'guardian' ? `${unitTitle(scene.guardian.unitId)} · ${scene.guardian.index + 1} av ${scene.guardian.total}` : scene.kind === 'ask' || scene.retry ? eventById(scene.event.id).title : `${KIND[scene.kind]} · ${domainTitle(card.domainId)}`);
  let price = $derived(card ? costOf(run, scene.kind, card.domainId) : 0);
  let mayWin = $derived(card ? run.missed.find(item => item.id === scene.card)?.cost || 0 : 0);
  let stake = $derived.by(() => {
    if (!card) return '';
    if (scene.kind === 'ask' || scene.retry) { const choice = eventById(scene.event.id).choices[scene.event.choice]; return choice.note; }
    const lose = price ? `Galt svar koster ${price} proviant.` : 'Galt svar koster ingenting.';
    if (scene.kind === 'returning' || scene.kind === 'camp') return mayWin ? `Riktig gir tilbake ${mayWin} proviant. ${lose}` : lose;
    return lose;
  });
  // With a lantern the first hint is free; otherwise a hint costs the coins, and says so.
  let hintNote = $derived(!card || ['ask', 'camp'].includes(scene.kind) || scene.hints > (carries(run, 'lykt') ? 1 : 0) ? '' : carries(run, 'lykt') && scene.hints === 0 ? 'gratis' : scene.kind === 'hard' ? 'ingen mynter eller gjenstand' : 'ingen mynter');
  let empty = $derived(Boolean(scene?.answered) && run.food <= 0 && !amuletWorks(run) && !scene.event);

  $effect(() => { onstate({game: GAME, playing: Boolean(run), onMap, ...(run ? {route: run.route, step: run.step, stop: run.path.length, scene: scene.type, kind: scene.kind || '', food: run.food, coins: run.coins, items: run.items, card: card ? {id: card.id, prompt: card.prompt, mode: card.mode} : null, answered: Boolean(scene.answered)} : {screen: ended ? 'summary' : chosen || 'home'})}); });
  $effect(() => { document.documentElement.classList.toggle('game-map', onMap); if (onMap) window.scrollTo(0, 0); });

  onMount(() => {
    void open();
    return () => { document.documentElement.classList.remove('game-map'); sounds.dispose(); onstate(null); };
  });
  async function open() {
    try {
      const loaded = await loadRecord(db, GAME, readRun);
      ({record, locked, lost} = loaded);
      deck = createDeck({targets: data.targets, reviews, recent: record.recent, knownNames, index});
      const last = record.finished.at(-1);
      if (record.run) run = mendRun(record.run, deck);
      else if (last?.unseen && routeById(last.route)) { ended = last; void explainReward(last); }
    } catch (failure) { fail(failure); }
  }
  function fail(failure) { problem = 'Det siste ble ikke lagret, så ingenting er endret. Prøv en gang til.'; onfail?.(failure); }

  async function begin(routeId, step) {
    if (busy) return;
    busy = true; problem = ''; lost = false; sounds.wake();
    const now = new Date().toISOString();
    try {
      const started = newRun({route: routeId, step, seed: crypto.randomUUID(), now, deck});
      started.resume = `${routeById(routeId).title} · klar til å dra`;
      record = await saveRecord(db, {...record, run: started});
      run = started; window.scrollTo(0, 0);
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
    if (next.status !== 'active') { busy = false; return; }
    run = next;
    hear(action, before, next);
    if (action.type === 'go') { moving = {from: stopPoint(before, before.path.length - 1, before.path.at(-1) ?? 0), to: stopPoint(next, next.path.length - 1, next.path.at(-1))}; return; }
    busy = false;
    if (next.scene.type !== before.scene.type || next.scene.card !== before.scene.card || Boolean(next.scene.done) !== Boolean(before.scene.done)) await top();
  }
  async function moved() {
    moving = null; busy = false;
    if (scene.type === 'guardian') sounds.play('guardian'); else if (scene.type === 'choose') sounds.play('find');
    await top();
  }
  async function top() {
    await tick();
    if (onMap) return;
    window.scrollTo({top: 0, behavior: 'instant'});
    if (!scene?.answered) document.querySelector('.play #game-question, .play h1')?.focus({preventScroll: true});
  }
  function hear(action, before, next) {
    if (action.type === 'go') sounds.play('step');
    else if (['answer', 'pass'].includes(action.type)) sounds.play(!next.scene.answered.correct ? 'wrong' : next.won.length > before.won.length ? 'back' : 'right');
    else if (next.scene.type === 'choose' || next.items.length > before.items.length) sounds.play('find');
  }

  async function finish(over) {
    const now = new Date().toISOString(), won = over.status === 'won', at = routeById(over.route);
    const summary = {...summarise(over, now), unseen: true}, key = winKey(over);
    record = await saveRecord(db, finishRun(record, {summary, bestKey: over.route, rank: rankOf(over), best: {step: over.step, won, stops: over.path.length, at: now}, asked: summary.asked,
      win: won ? {key, at: now, label: `${at.title}, trinn ${over.step}`} : null}));
    saveDraft(localStorage, '', '');
    sheet = ''; run = null; ended = summary; sounds.play(won ? 'arrive' : 'end');
    await explainReward(summary);
    if (won) onwin?.();
  }
  /** What the learner is told about the chest: whether it has come, was given before, or waits until tomorrow. */
  async function explainReward(summary) {
    rewardNote = '';
    if (summary.status !== 'won' || !chestsOn) return;
    const again = record.finished.filter(item => item.status === 'won' && item.route === summary.route && item.step === summary.step).length > 1;
    const given = gameChests(await readWins(db)).some(event => event.key === winKey(summary));
    rewardNote = again ? 'Kisten for dette trinnet fikk du første gang du kom fram.' : given ? '' : 'Du får en trekiste for dette. Spill gir høyst én kiste om dagen, så den kommer en av de neste dagene.';
  }
  async function leaveSummary(then) {
    const seen = ended;
    try { record = await saveRecord(db, {...record, finished: record.finished.map(item => { if (item.id !== seen.id) return item; const {unseen, ...rest} = item; return rest; })}); } catch (failure) { onfail?.(failure); }
    ended = null; chosen = '';
    deck = createDeck({targets: data.targets, reviews, recent: record.recent, knownNames, index});
    then?.();
  }
  const signed = value => `${value > 0 ? '+' : '−'}${Math.abs(value)}`;
  const mynter = count => `${signed(count)} ${Math.abs(count) === 1 ? 'mynt' : 'mynter'}`;
</script>

{#if problem}<div class="banner error" role="alert"><p>{problem}</p><button class="quiet" onclick={() => { problem = ''; }}>Lukk</button></div>{/if}
{#if locked}
  <h1>Ekspedisjonen</h1><p>Reisene dine er lagret av en nyere utgave av Atlas. Oppdater appen for å fortsette.</p><button class="secondary" onclick={onclose}>Tilbake</button>
{:else if !record || !deck}
  <p class="muted" aria-busy="true">Finner fram kartene …</p>
{:else if ended}
  <Summary summary={ended} {record} {deck} {maps} {unitTitle} {reward} {rewardNote} {busy} onpractise={(ids, title) => leaveSummary(() => onpractise(ids, title))} onunit={id => leaveSummary(() => onunit(id))} onagain={() => leaveSummary()} ondone={() => leaveSummary(onclose)} />
{:else if !run}
  <Home {record} {maps} {busy} {lost} bind:chosen onstart={begin} {onclose} />
{:else}
  <div class="play session-view" class:on-map={onMap}>
    <div class="s-top"><button class="s-back" onclick={onclose} aria-label="Pause reisen og gå tilbake"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m14.5 6-6 6 6 6"/></svg><span>Pause</span></button></div>
    <Hud {run} onbag={() => { sheet = 'bag'; }} />
    {#if onMap}
      <Journey {run} {route} {moving} {calm} {busy} {domainTitle} {unitTitle} onpick={to => step({type: 'go', to})} onplace={() => { sheet = 'place'; }} onmoved={moved} />
    {:else if scene.type === 'question' && card}
      {#key `${scene.card}:${Boolean(scene.answered)}`}
        {#if !scene.answered}
          {#if ['returning', 'camp'].includes(scene.kind)}<p class="s-retry">Du bommet på dette tidligere. Nå kan du ta det igjen.</p>{/if}
          <QuestionPanel question={deck.question(scene.card)} {eyebrow} note={stake} hints={deck.hints(scene.card).slice(0, scene.hints)} more={scene.hints < deck.hints(scene.card).length} {hintNote} removed={deck.removed(scene.card, {hints: scene.hints, extra: scene.map})} runId={run.id} {busy}
            onanswer={answer => step({type: 'answer', answer})} onhint={() => step({type: 'hint'})} onpass={() => step({type: 'pass'})}>
            {#snippet extras()}
              {#if usesLeft(run, 'kart') && card.mode === 'recognition' && !scene.map}<button class="quiet" disabled={busy} onclick={() => step({type: 'map'})}>Bruk kartet<small class="left">{usesLeft(run, 'kart')} igjen</small></button>{/if}
              {#if usesLeft(run, 'terning') && !['returning', 'camp'].includes(scene.kind)}<button class="quiet" disabled={busy} onclick={() => step({type: 'swap'})}>Bytt spørsmål</button>{/if}
            {/snippet}
          </QuestionPanel>
        {:else}
          {@const result = scene.answered}
          <AnswerPanel target={card} {result} given={deck.label(scene.card, result.answer)} {eyebrow} sources={sourcesOf(card)} onapprove={card.mode === 'recall' && result.answer.trim() && !result.correct ? () => step({type: 'approve'}) : null}>
            {#if result.cost || result.back || result.food || result.coins}<ul class="effects">{#if result.cost}<li class="minus">−{result.cost} proviant</li>{/if}{#if result.back}<li>{signed(result.back)} proviant tilbake</li>{/if}{#if result.food}<li>{signed(result.food)} proviant</li>{/if}{#if result.coins}<li>{mynter(result.coins)}</li>{/if}</ul>{/if}
            <p class="s-next-note">{#if result.approved}Du mister ingenting, men får heller ingen mynter.{:else if empty}Provianten er tom, så reisen stanser her.{:else if !result.correct}Kortet kommer igjen senere på reisen.{result.cost ? ' Klarer du det da, får du tilbake det du tapte.' : ''}{:else if result.helped}Du brukte hint, så det ble ingen mynter.{/if}</p>
          </AnswerPanel>
          <div class="s-bar"><button class="primary" disabled={busy} onclick={() => step({type: 'next'})}>{empty ? 'Se hvordan det gikk' : 'Videre'}</button></div>
        {/if}
      {/key}
    {:else}
      {#key scene.type}<Stops {run} {route} {place} {unitTitle} {busy} onact={step} />{/key}
    {/if}
  </div>
  {#if sheet === 'bag'}<Sheet title="Sekken" onclose={() => { sheet = ''; }}><Bag {run} {busy} {sound} {onsound} onact={step} onrules={() => { sheet = 'rules'; }} onstop={() => step({type: 'stop'})} /></Sheet>
  {:else if sheet === 'rules'}<Sheet title="Slik virker spillet" onclose={() => { sheet = ''; }}><Rules step={run.step} /></Sheet>
  {:else if sheet === 'place'}<Sheet title={place.name} onclose={() => { sheet = ''; }}><RouteMap {route} {maps} stops={run.path.length} names /><p class="fact">{place.text}</p><p class="s-meta">{run.path.length ? `Stopp ${run.path.length} av ${STOPS}.` : 'Her begynner reisen.'}{route.space ? ' Tegningen er ikke i riktig målestokk.' : ''} Kilde: <a href={place.source.url} target="_blank" rel="noreferrer">{place.source.title} ↗</a></p></Sheet>{/if}
{/if}

<style>
  .play :global(h1:focus){outline:none}
  .left{margin-left:6px;color:var(--muted);font-weight:500}
  .effects{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 10px;padding:0;list-style:none}
  .effects li{padding:5px 12px;border-radius:8px;background:var(--ok-soft,var(--accent-soft));color:var(--ink);font-size:15px;font-weight:650}
  .effects .minus{background:var(--bad-soft,var(--surface-2))}
  .fact{margin:14px 0 6px;font-size:16px;line-height:1.5}
  /* The map fills the window: the strip scrolls inside it, and what the learner chooses is always in reach. */
  .on-map{display:flex;flex-direction:column;height:calc(100dvh - env(safe-area-inset-top) - 4px)}
  .on-map :global(.hud){margin-bottom:6px}
  :global(html.game-map .app-shell.app-shell){padding-bottom:0}
  :global(html.game-map){overflow:hidden}
  :global([data-look="fun"]) .on-map{height:calc(100dvh - env(safe-area-inset-top) - env(safe-area-inset-bottom) - 24px)}
  :global([data-look="fun"]) .on-map .s-top{margin-bottom:6px}
  :global([data-look="fun"]) .on-map :global(.panel){padding-bottom:14px}
  @media(prefers-reduced-motion:no-preference){.effects li{animation:e-in .35s .1s both ease-out}@keyframes e-in{from{opacity:0;transform:translateY(8px)}}}
</style>
