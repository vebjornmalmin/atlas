<script>
  // The whole screen of Lytt og gå: choosing what to hear, a text being read, and a round of questions. The logic is in
  // player.js, speaker.js and round.js; this file joins it to the phone and to what is stored.
  import '../styles/leksikon.css';
  import './lytt.css';
  import {onMount, tick, untrack} from 'svelte';
  import Home from './Home.svelte';
  import Reader from './Reader.svelte';
  import Round from './Round.svelte';
  import Guard from '../leksikon/Guard.svelte';
  import {createAwake} from './awake.js';
  import {createPlayer} from './player.js';
  import {createSpeaker, speedOf} from './speaker.js';
  import {chooseVoice, loadVoices, norwegianVoices} from './voices.js';
  import {endRound, emptyRecord, keepRound, notePlace, placeOf, setChoices, setCurrent, startRound} from './record.js';
  import {changeRecord, loadRecord} from './store.js';
  import {findPlace, markOf, scriptFor, topicOf} from './script.js';
  import {pickRound, worksByEar} from './questions.js';
  import {answered, atStep, closingStep, closingWords, isOpen, mendRound, newRound, roundSteps, stepOf} from './round.js';
  import {seeded} from '../seeded.js';
  let {db, data, media = [], targets = [], states = [], reviews = [], units = [], closed = [], question = null, request, onclose, onpractise, onreturn, onpass, onstate = () => {}, onfail = () => {}} = $props();

  const synth = globalThis.speechSynthesis;
  let record = $state.raw(emptyRecord()), ready = $state(false), voices = $state.raw([]), voicesReady = $state(false);
  let mode = $state(''), ids = $state.raw([]), title = $state(''), articles = $state.raw([]);
  let round = $state.raw(null), over = $state.raw(null), problem = $state(''), locked = $state(false), dark = $state(false);
  let night = $derived(dark && Boolean(mode) && mode !== 'home');
  let play = $state.raw({status: 'ready', reason: '', at: 0, waiting: null}), awake = $state('off');
  let root = $state(), heading = $state(), disposed = false;
  const byId = $derived(new Map(targets.map(target => [target.id, target])));
  let voice = $derived(chooseVoice(voices, record.choices.voice)), norwegian = $derived(norwegianVoices(voices));
  let lines = $derived(scriptFor(articles));
  const key = list => list.join('+');

  const screen = createAwake({onchange: next => { awake = next; }});
  const player = createPlayer({speaker: synth && globalThis.SpeechSynthesisUtterance ? createSpeaker({synth, Utterance: globalThis.SpeechSynthesisUtterance}) : {say(_, {onstop}) { onstop('silent'); }, stop() {}, dispose() {}}, onchange: moved});
  function tune() { const speed = speedOf(record.choices.speed); player.tune({voice, rate: speed.rate, pace: speed.pace}); }

  // Changes are written one after another. What the database gives back is used when no newer change is waiting.
  let queue = Promise.resolve(), latest = 0;
  function change(run) {
    // The same moment both here and in the database: a round is known by when it started.
    const now = new Date(), own = ++latest;
    record = run(record, now);
    queue = queue.then(() => changeRecord(db, value => run(value, now))).then(saved => { if (saved && !disposed && own === latest) record = saved; }).catch(onfail);
    return queue;
  }

  /** Every step the player takes. What is stored follows the voice, sentence by sentence. */
  function moved(next) {
    if (disposed) return;
    const before = play; play = next;
    if (next.status === 'playing') screen.on(); else screen.off();
    if (mode === 'read') {
      const line = lines[next.at];
      if (!line || next.status === 'ready' || next.at === before.at && next.status === before.status) return;
      const done = next.status === 'done', own = key(ids), reading = {ids: [...ids], title};
      void change((value, at) => setCurrent(notePlace(value, own, {section: line.section, mark: markOf(line.text), line: next.at, lines: lines.length, done}, at), done ? null : reading, at));
    } else if (mode === 'round' && round) {
      const step = player.steps[next.at], updated = atStep(round, step);
      if (next.status === 'done') { finishRound(); return; }
      if (updated !== round) { round = updated; void change((value, at) => value.round ? keepRound(value, updated, at) : value); }
    }
  }
  function finishRound() {
    const last = round, heard = last.opened.map(id => ({id, knew: last.results[id] ?? null}));
    over = last; round = null; screen.off();
    void change((value, at) => endRound(value, heard, at));
  }

  async function read(list, {fresh = false} = {}) {
    player.pause(); over = null; round = null; problem = '';
    const found = [];
    for (const id of list) {
      if (id.startsWith('unit:')) found.push(topicOf(data, id.slice(5)));
      else {
        const [{kitFor}, {articleFor}] = await Promise.all([import('../leksikon/kit.js'), import('../leksikon/article.js')]);
        found.push(articleFor(kitFor(data, media).library, id));
      }
    }
    articles = found.filter(Boolean);
    if (!articles.length) { mode = 'home'; problem = 'Teksten er ikke med i det innholdet som er installert nå.'; return; }
    ids = articles.map(article => article.id); title = articles.length > 1 ? 'Dagens emner' : articles[0].title; mode = 'read';
    const place = placeOf(record, key(ids));
    player.load(lines, fresh || !place || place.done ? 0 : findPlace(lines, place));
    await focus();
  }
  async function beginRound({source, title: name}) {
    problem = '';
    const {pause, size} = record.choices, found = pickRound({targets, states, reviews, heard: record.heard, source, closed, size, random: seeded(crypto.randomUUID())});
    if (!found.ids.length) { problem = found.resting ? 'Kortene her skal snart repeteres, eller du har nettopp svart på dem. Å høre svarene nå ville gjort repetisjonen for lett. Velg noe annet.' : 'Det er ingen spørsmål her som egner seg å høre. Velg noe annet.'; return; }
    const started = newRound({ids: found.ids, title: name, pause, source, at: new Date().toISOString()});
    // The voice has to begin while the finger is still on the button, so the round is stored right after.
    openRound(started); player.play();
    void change((value, at) => startRound(value, started, at));
    round = {...round, at: record.round.at, startedAt: record.round.startedAt};
    await focus();
  }
  function openRound(value) {
    round = value; over = null; mode = 'round'; title = value.title;
    const steps = roundSteps(value, byId);
    steps.push(closingStep(value, () => closingWords(round || value)));
    player.load(steps, stepOf(steps, value.index, value.phase === 'think' ? 'question' : value.phase));
    tune();
  }
  function answer(knew) {
    const id = round?.ids[round.index];
    if (!id) return;
    round = answered(round, id, knew);
    const updated = round;
    void change((value, at) => value.round ? keepRound(value, updated, at) : value);
    // The one who knew it goes on at once. The one who did not, gets to hear why.
    if (knew || round.phase === 'last') nextCard();
  }
  const nextCard = () => { const at = player.steps.findIndex((step, index) => index > play.at && step.card === round.index + 1); player.jump(at >= 0 ? at : player.steps.length - 1); };
  const showAnswer = () => { player.jump(stepOf(player.steps, round.index, 'answer')); if (play.status === 'paused') player.play(); };
  const askAgain = () => { player.jump(stepOf(player.steps, round.index)); if (play.status === 'paused') player.play(); };
  function toggle() { if (play.status === 'playing') player.pause(); else { tune(); player.play(); } }
  function choose(next) { void change((value, at) => setChoices(value, next, at)); if ('dark' in next) dark = next.dark; tune(); }
  function home() { player.pause(); mode = 'home'; round = null; over = null; articles = []; ids = []; player.load([]); void focus(); }
  function close() { player.pause(); locked = false; onclose(); }
  function dropRound() { const old = record.round; if (old) void change((value, at) => endRound(value, old.opened.map(id => ({id, knew: old.results[id] ?? null})), at)); }
  async function focus() { await tick(); heading?.focus({preventScroll: true}); }
  // A fourth tap in a row must not reach the buttons underneath, so the lock stays on for a moment.
  let taps = [];
  function unlock() { const now = Date.now(); taps = [...taps.filter(at => now - at < 1500), now]; if (taps.length >= 3) { taps = []; setTimeout(() => { locked = false; }, 500); } }

  // The strip behind the clock takes its colour from the page, and would otherwise light up the dark screen. iOS looks at it
  // again when something new is fixed at the top, which is what .ly-strip is for.
  $effect(() => {
    if (!night) return;
    const strips = [...document.querySelectorAll('meta[name="theme-color"]')], before = strips.map(strip => strip.content);
    for (const strip of strips) strip.content = '#000000';
    document.documentElement.classList.add('lytt-dark');
    return () => { strips.forEach((strip, at) => { strip.content = before[at]; }); document.documentElement.classList.remove('lytt-dark'); };
  });

  // A quiz-off that is going on closes every look-up, and a text can hold the answer to a question that is open elsewhere.
  let gate = $derived(Boolean(question && (question.locked || mode === 'read')));
  $effect(() => { if (gate && play.status === 'playing') untrack(() => player.pause()); });
  $effect(() => {
    if (!ready) return;
    const current = mode === 'round' && round ? round : record.round;
    onstate({mode, status: play.status, title, line: mode === 'read' ? lines[play.at]?.text || '' : '', index: round?.index ?? null, phase: round?.phase || '', voice: voice?.voiceURI || '',
      card: current ? {id: current.ids[current.index]} : null, answered: current ? !isOpen(current.phase) : true, ids: mode === 'read' ? ids : []});
  });

  onMount(() => {
    document.documentElement.classList.add('lytt-open');
    // Everything behind the screen is out of reach for touch and VoiceOver; the feedback button is not.
    const behind = [...document.querySelectorAll('.app-header,.bottom-nav,.skip-link'), ...(root.parentElement?.children || [])].filter(node => node !== root && !node.inert);
    for (const node of behind) node.inert = true;
    // Whether the voice goes on behind a locked screen is up to the phone, so it is not stopped here. speaker.js notices if it was.
    const gone = () => player.pause('hidden');
    const report = event => { if (event.target.closest?.('.feedback-trigger')) player.pause(); };
    document.addEventListener('click', report, true);
    window.addEventListener('pagehide', gone);
    void loadVoices(synth).then(list => { voices = list; voicesReady = true; });
    const late = () => { voices = synth.getVoices(); voicesReady = true; };
    synth?.addEventListener?.('voiceschanged', late);
    void (async () => {
      try { record = await loadRecord(db); } catch (failure) { onfail(failure); }
      if (disposed) return;
      dark = record.choices.dark;
      const mended = mendRound(record.round, id => worksByEar(byId.get(id)));
      if (mended !== record.round) await change((value, at) => mended ? keepRound(value, mended, at) : {...value, round: null});
      if (request.mode === 'read' && request.ids?.length) await read(request.ids);
      else if (request.mode === 'round' && record.round) openRound(record.round);
      else mode = 'home';
      ready = true; await focus();
    })();
    return () => { disposed = true; player.dispose(); screen.dispose(); synth?.removeEventListener?.('voiceschanged', late); document.removeEventListener('click', report, true); window.removeEventListener('pagehide', gone);
      document.documentElement.classList.remove('lytt-open'); for (const node of behind) node.inert = false; };
  });
  const REASONS = {hidden: 'Telefonen stoppet opplesingen mens skjermen var låst eller en annen app var åpen. Trykk på Fortsett.', stopped: 'Opplesingen ble avbrutt. Trykk på Fortsett, så begynner setningen på nytt.', silent: 'Stemmen svarte ikke. Prøv én gang til. Hjelper ikke det, lukk Atlas helt og åpne appen igjen.', blocked: 'Trykk på Fortsett for å starte lyden.'};
  let notice = $derived(play.status === 'paused' ? REASONS[play.reason] || '' : play.status === 'playing' && ['none', 'refused'].includes(awake) ? 'Telefonen lar ikke Atlas holde skjermen på. Låser den seg, kan opplesingen stoppe.' : '');
</script>

<div class="lytt" class:is-dark={night} bind:this={root} role="dialog" aria-modal="true" aria-labelledby="lytt-title" data-mode={mode}>
  {#key night}<div class="ly-strip" aria-hidden="true"></div>{/key}
  <div class="ly-top">
    {#if mode === 'home' || !mode}<button class="ly-plain" onclick={close}>Lukk</button>
    {:else}<button class="ly-plain" onclick={home} aria-label="Til valgene i Lytt"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m14.5 6-6 6 6 6"/></svg>Lytt</button>
      {#if !gate && !over}<button class="ly-plain ly-dark" aria-pressed={dark} onclick={() => choose({dark: !dark})}>{dark ? 'Lys skjerm' : 'Mørk skjerm'}</button>{/if}
      <button class="ly-plain" onclick={close}>Lukk</button>{/if}
  </div>
  <h1 id="lytt-title" class:sr-only={mode === 'round' && !over} tabindex="-1" bind:this={heading}>{mode === 'read' ? title : mode === 'round' ? over ? 'Runden er ferdig' : 'Spørsmål på øret' : 'Lytt og gå'}</h1>
  {#if !ready}<p class="ly-wait" aria-busy="true">Gjør klar …</p>
  {:else if gate}<Guard {question} {onreturn} {onpass} />
  {:else if mode === 'home'}
    <Home {data} {record} {units} {voice} voices={norwegian} {voicesReady} {problem} canSpeak={Boolean(synth)} met={reviews.length > 0} onread={read} onround={beginRound} onresume={() => { openRound(record.round); void focus(); }} ondrop={dropRound} onchoose={choose} ontry={() => { player.load([{say: 'Slik høres stemmen ut. Grunnloven ble vedtatt på Eidsvoll i atten fjorten.'}]); tune(); player.play(); }} />
  {:else if mode === 'read'}
    <Reader {lines} {play} {dark} {notice} voice={Boolean(voice)} {voicesReady} speed={record.choices.speed} onplay={toggle} onjump={at => player.jump(at)} onspeed={speed => choose({speed})}
      onrestart={() => { player.jump(0); player.play(); }} onquiz={() => beginRound({source: {units: ids.filter(id => id.startsWith('unit:')).map(id => id.slice(5))}, title})} canQuiz={ids.some(id => id.startsWith('unit:'))} {problem} />
  {:else}
    <Round round={over || round} {over} {play} {byId} {dark} {notice} voice={Boolean(voice)} {voicesReady} speed={record.choices.speed} onplay={toggle} onshow={showAnswer} onagain={askAgain} onanswer={answer} onnext={nextCard} onspeed={speed => choose({speed})} {onpractise} onhome={home} />
  {/if}
  {#if dark && mode !== 'home' && !gate && !over}<button class="ly-plain ly-lock" onclick={() => { locked = true; taps = []; }}>Lås mot trykk i lomma</button>{/if}
  {#if locked}<button class="ly-shield" onclick={unlock}><span>Skjermen er låst mot trykk</span><small>Trykk tre ganger raskt for å låse opp</small></button>{/if}
</div>
