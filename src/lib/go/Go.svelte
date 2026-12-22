<script>
  // Go: the front page, the game against the phone, the lessons and the problems. game.js decides what happens, the
  // worker finds the opponent's moves, and every step is saved before it is shown. So the app can be closed at any
  // moment; a move the opponent was thinking about is simply thought out again.
  import {onMount, untrack} from 'svelte';
  import {finishRun, loadRecord, saveRecord} from '../games/record.js';
  import {gameChests, readWins} from '../games/rewards.js';
  import {createGameSounds} from '../games/sound.js';
  import GoWorker from './worker.js?worker';
  import History from './History.svelte';
  import Home from './Home.svelte';
  import Lesson from './Lesson.svelte';
  import Play from './Play.svelte';
  import Problem from './Problem.svelte';
  import Rules from './Rules.svelte';
  import Setup from './Setup.svelte';
  import Summary from './Summary.svelte';
  import {Stopped, createClient} from './client.js';
  import {act, bestKey, newGame, noChest, question, rankOf, readResult, readRun, stateOf, suggestLevel, summarise, winKey, winLabel, yourTurn} from './game.js';
  import {LESSONS, lessonById} from './lessons.js';
  import {problemById, PROBLEMS} from './problems.js';
  import {colorFor, finishLesson, finishProblem, nextProblem, problemRank, readChoices, readPlace, saveChoices, savePlace} from './progress.js';
  let {db, sound = true, reward = null, chestsOn = true, onsound, onwin, onfail, onstate = () => {}, onclose} = $props();

  const GAME = 'go', LEAST_WAIT = 450;
  const sounds = createGameSounds({enabled: () => sound}), engine = createClient(() => new GoWorker());
  let record = $state.raw(null), run = $state.raw(null), result = $state.raw(null), screen = $state.raw({name: 'home'}), hint = $state.raw(null);
  let locked = $state(false), lost = $state(false), problem = $state(''), busy = $state(false), thinking = $state(false), asking = $state(false), stuck = $state(false), rewardNote = $state(''), looking = $state.raw(null), lookFailed = $state(false);
  let choices = $derived(record ? readChoices(record) : readChoices({best: {}}));
  let gone = false, queue = Promise.resolve();

  $effect(() => {
    const name = screen.name, playing = ['play', 'setup', 'summary', 'lesson', 'problem'].includes(name);
    onstate({game: GAME, playing, screen: name, ...(name === 'play' && run ? {size: run.size, level: run.level, handicap: run.handicap, you: run.you, moves: run.moves, phase: run.phase, dead: run.count?.dead || [], thinking} : {}), ...(screen.id ? {id: screen.id, step: screen.step || 0} : {}), ...(name === 'summary' && result ? {result: {size: result.size, level: result.level, status: result.status, how: result.how, moves: result.moves}} : {}), card: null});
  });
  onMount(() => { void open(); return () => { gone = true; engine.close(); sounds.dispose(); onstate(null); }; });

  async function open() {
    try {
      const loaded = await loadRecord(db, GAME, readRun);
      if (gone) return;
      ({record, locked, lost} = loaded);
      const last = readResult(record.finished.at(-1)), place = readPlace(localStorage);
      if (last?.unseen) show(last, true);
      else if (place) screen = {name: place.screen, id: place.id, step: place.step};
      else if (record.run) { run = record.run; screen = {name: 'play'}; think(); }
    } catch (failure) { fail(failure); }
  }
  function fail(failure) { problem = 'Det siste ble ikke lagret, så ingenting er endret. Prøv en gang til.'; onfail?.(failure); }
  /** One change at a time, in the order they came. */
  const inTurn = work => queue = queue.then(work, work);
  const goTo = next => { screen = next; hint = null; savePlace(localStorage, ['lesson', 'problem'].includes(next.name) ? {screen: next.name, id: next.id, step: next.step || 0} : null); window.scrollTo(0, 0); };
  function home() { engine.stop(); thinking = asking = stuck = false; goTo({name: 'home'}); }

  // ---------- The game ----------
  function begin(wanted) {
    if (busy) return;
    busy = true; problem = ''; lost = false; engine.stop(); sounds.wake();
    void inTurn(async () => {
      try {
        const now = new Date().toISOString(), {level, ...rest} = wanted;
        const started = newGame({size: rest.size, handicap: rest.handicap, level, you: colorFor(rest, record), seed: crypto.randomUUID(), now});
        record = await saveRecord(db, {...saveChoices(record, {...rest, level: level === suggestLevel(record, rest.size) ? 0 : level}), run: started});
        run = started; stuck = false; goTo({name: 'play'});
      } catch (failure) { fail(failure); }
      busy = false; think();
    });
  }
  const change = action => inTurn(async () => {
    if (!run || gone) return;
    const before = run, next = act(before, action, new Date().toISOString());
    if (next === before) return;
    busy = true; problem = '';
    if (['undo', 'weaker'].includes(action.type) || action.type === 'play') { engine.stop(); hint = null; asking = false; stuck = false; }
    try { record = await saveRecord(db, {...record, run: next}); run = next; if (['play', 'reply'].includes(action.type) && action.point >= 0) sounds.play(stateOf(next).taken.length ? 'capture' : 'stone'); }
    catch (failure) { fail(failure); }
    busy = false;
    think();
  });
  const ask = (type, options) => engine.ask(question(run, type), options);
  /** Starts the opponent when it is its turn, or the count when both have passed. */
  function think() {
    if (!run || gone || screen.name !== 'play' || thinking) return;
    const at = run.moves.length, counting = run.phase === 'count';
    if (counting ? run.count : yourTurn(run)) return;
    thinking = true; stuck = false;
    const started = performance.now(), game = run;
    ask(counting ? 'count' : 'move').then(async answer => {
      const left = LEAST_WAIT - (performance.now() - started);
      if (left > 0) await new Promise(done => setTimeout(done, left));
      thinking = false;
      if (gone || run?.id !== game.id || run.moves.length !== at || screen.name !== 'play') { think(); return; }
      if (counting) return change({type: 'proposal', dead: answer.dead, unsure: answer.unsure});
      if (answer.resign) return end('opponent');
      return change({type: 'reply', point: answer.point, moves: at});
    }).catch(failure => { thinking = false; if (gone) return; if (failure instanceof Stopped) return; stuck = true; onfail?.(failure); });
  }
  function getHint() {
    if (!yourTurn(run) || asking) return;
    asking = true; hint = null; sounds.wake();
    const at = run.moves.length, id = run.id;
    ask('hint').then(answer => inTurn(async () => {
      asking = false;
      if (gone || run?.id !== id || run.moves.length !== at) return;
      const next = act(run, {type: 'hint'}, new Date().toISOString());
      try { record = await saveRecord(db, {...record, run: next}); run = next; hint = {point: answer.point}; sounds.play('find'); } catch (failure) { fail(failure); }
    })).catch(failure => { asking = false; if (!gone && !(failure instanceof Stopped)) { problem = 'Forslaget kom ikke. Prøv en gang til.'; onfail?.(failure); } });
  }
  function end(how) {
    return inTurn(async () => {
      if (!run || gone || (how === 'count' && !run.count)) return;
      busy = true; engine.stop();
      try {
        const now = new Date().toISOString(), over = summarise(run, how, now), won = over.status === 'won', chest = !noChest(over);
        const summary = {...over, unseen: true};
        record = await saveRecord(db, finishRun(record, {summary, bestKey: bestKey(over), rank: rankOf(over), best: {step: over.lowest, won: won && over.agreed, at: now}, win: chest ? {key: winKey(over), at: now, label: winLabel(over)} : null}));
        run = null; hint = null; thinking = asking = stuck = false; sounds.play(won ? 'arrive' : 'end');
        show(summary, true);
        if (chest) onwin?.();
      } catch (failure) { fail(failure); }
      busy = false;
    });
  }

  // ---------- Afterwards ----------
  function show(finished, fresh) {
    result = finished; goTo({name: 'summary', fresh}); rewardNote = '';
    if (fresh) void explain(finished);
    look();
  }
  /** What the learner is told about the chest: that it was given before, that it waits, or why there is none. */
  async function explain(over) {
    if (!chestsOn || over.status !== 'won') return;
    const why = noChest(over), key = winKey(over);
    if (why === 'hint') rewardNote = 'Partier med forslag gir ikke kiste.';
    else if (why === 'handicap') rewardNote = 'Partier med handikap til deg gir ikke kiste.';
    else if (why) rewardNote = '';
    else {
      const win = record.wins.find(item => item.key === key);
      if (win && win.at !== over.at) rewardNote = `Kisten for nivå ${over.lowest} på dette brettet fikk du første gang du vant der.`;
      else try { if (!gameChests(await readWins(db)).some(event => event.key === key)) rewardNote = 'Du får en trekiste for dette. Spill gir høyst én kiste om dagen, så den kommer en av de neste dagene.'; } catch { /* The chest itself does not depend on this line. */ }
    }
  }
  /** Goes through the game in the worker, and keeps what it found with the result. */
  function look() {
    if (!result || result.review) return;
    const {id, size, handicap, komi, moves} = result;
    looking = null; lookFailed = false;
    engine.ask({type: 'review', game: {size, handicap, komi, moves}, seed: 1}, {onprogress: ({done, total}) => { looking = total ? {done, total} : null; }}).then(({lead, turns}) => inTurn(async () => {
      if (gone) return;
      const review = {lead, turns};
      if (result?.id === id) result = {...result, review};
      try { record = await saveRecord(db, {...record, finished: record.finished.map(item => item.id === id ? {...item, review} : item)}); } catch (failure) { onfail?.(failure); }
    })).catch(failure => { if (!gone && !(failure instanceof Stopped)) { lookFailed = true; onfail?.(failure); } });
  }
  function leave(then) {
    const seen = result;
    void inTurn(async () => {
      if (seen?.unseen) try { record = await saveRecord(db, {...record, finished: record.finished.map(item => { if (item.id !== seen.id) return item; const {unseen, ...rest} = item; return rest; })}); } catch (failure) { onfail?.(failure); }
      engine.stop(); result = null; then();
    });
  }

  // ---------- Lessons, problems and choices ----------
  const keep = next => inTurn(async () => { const changed = next(record); if (changed === record) return; try { record = await saveRecord(db, changed); } catch (failure) { fail(failure); } });
  const play = name => { sounds.wake(); sounds.play(name); };
  function lessonOver(id) {
    void keep(now => finishLesson(now, id)); play('find');
    const next = LESSONS[LESSONS.findIndex(item => item.id === id) + 1];
    if (next) goTo({name: 'lesson', id: next.id, step: 0}); else goTo({name: 'learned'});
  }
  const problemOver = id => { const next = nextProblem(record, id) || PROBLEMS[(PROBLEMS.findIndex(item => item.id === id) + 1) % PROBLEMS.length]; goTo({name: 'problem', id: next.id}); };
  const resume = () => { run = record.run; goTo({name: 'play'}); think(); };
</script>

{#snippet back()}<button class="back-button" onclick={home}><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m14.5 6-6 6 6 6"/></svg>Go</button>{/snippet}

{#if problem}<div class="banner error" role="alert"><p>{problem}</p><button class="quiet" onclick={() => { problem = ''; }}>Lukk</button></div>{/if}
{#if locked}
  <h1>Go</h1><p>Partiene dine er lagret av en nyere utgave av Atlas. Oppdater appen for å fortsette.</p><button class="secondary" onclick={onclose}>Tilbake</button>
{:else if !record}
  <p class="muted" aria-busy="true">Finner fram brettet …</p>
{:else if screen.name === 'play' && run}
  <Play {run} {choices} {thinking} {stuck} {busy} {hint} {asking} {sound} {chestsOn} {onsound} onact={action => { sounds.wake(); void change(action); }} onhint={getHint} onretry={think} onaccept={() => end('count')} onresign={() => end('resigned')} onchoices={more => keep(now => saveChoices(now, {...readChoices(now), ...more}))} onback={home} />
{:else if screen.name === 'summary' && result}
  {#key result.id}<Summary {result} fresh={screen.fresh} {reward} {rewardNote} suggested={suggestLevel(record, result.size)} progress={looking} failed={lookFailed} {busy} onretry={look} onagain={() => leave(() => goTo({name: 'setup'}))} ondone={() => leave(home)} />{/key}
{:else if screen.name === 'setup'}
  <Setup {record} {busy} {chestsOn} onstart={begin} onback={home} />
{:else if screen.name === 'lesson'}
  {#key screen.id}<Lesson lesson={lessonById(screen.id)} start={screen.step || 0} last={screen.id === LESSONS.at(-1).id} onstep={step => { screen = {...untrack(() => screen), step}; savePlace(localStorage, {screen: 'lesson', id: screen.id, step}); }} ondone={() => lessonOver(screen.id)} onback={home} {play} />{/key}
{:else if screen.name === 'learned'}
  {@render back()}<h1>Nå kan du reglene</h1><p>Det beste er å spille med en gang. Velg 9×9 og nivå 1, og regn med å tape de første partiene. Du kan angre så mye du vil, og gjøre motspilleren lettere underveis.</p><button class="primary" onclick={() => goTo({name: 'setup'})}>Spill et parti</button><button class="quiet wide" onclick={() => goTo({name: 'problem', id: (nextProblem(record) || PROBLEMS[0]).id})}>Prøv en oppgave først</button>
{:else if screen.name === 'problem'}
  {#key screen.id}<Problem problem={problemById(screen.id)} rank={problemRank(record, screen.id)} help={choices.help} onsolved={(id, clean) => keep(now => finishProblem(now, id, clean))} onnext={() => problemOver(screen.id)} onback={home} {play} />{/key}
{:else if screen.name === 'rules'}
  {@render back()}<h1>Regler og motspiller</h1><Rules {chestsOn} />
{:else if screen.name === 'history'}
  {@render back()}<History />
{:else}
  <Home {record} {lost} {onclose} oncontinue={resume} onnew={() => goTo({name: 'setup'})} onlesson={id => goTo({name: 'lesson', id, step: 0})} onproblem={id => goTo({name: 'problem', id})} onresult={item => show(item, false)} onshow={name => goTo({name})} />
{/if}

<style>
  .wide{width:100%;margin-top:8px}
  h1{margin-bottom:10px}
</style>
