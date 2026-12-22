<script>
  // One problem. The first move has one right answer; after it White answers as well as it can, and the learner plays on
  // until the point is made. A wrong move shows White's answer to it. Everything is read by solver.js here on the phone.
  import {onDestroy, untrack} from 'svelte';
  import Board from './Board.svelte';
  import {BLACK, WHITE, isLegal, move, nameOf, startState} from './rules.js';
  import {TIERS, PROBLEMS, taskOf} from './problems.js';
  import {bestMove, outcomes, succeeds} from './solver.js';
  import {REASONS, previewText} from './words.js';
  let {problem, rank = 0, help = true, onsolved, onnext, onback, play = () => {}} = $props();
  let states = $state.raw([]), preview = $state(null), hinted = $state(false), tries = $state(0), phase = $state('ask'), note = $state(''), wait = 0;
  const before = untrack(() => rank);
  let begin = $derived(startState({size: problem.size, stones: problem.stones, toMove: BLACK})), now = $derived(states.at(-1) || begin);
  let tier = $derived(TIERS.find(item => item.id === problem.tier)), number = $derived(PROBLEMS.filter(item => item.tier === problem.tier).indexOf(problem) + 1);
  let marked = $derived(problem.marked.filter(p => now.stones[p] === problem.stones[p])), mine = $derived(Math.ceil(states.length / 2));
  const group = () => problem.goal === 'ta' ? 'de hvite' : 'de svarte';
  const captured = state => problem.targets.some(p => state.stones[p] !== 3 - problem.attacker);
  onDestroy(() => clearTimeout(wait));

  function pick(p) { if (phase !== 'ask') return; note = ''; if (preview === p) put(); else preview = p; }
  function put() {
    const p = preview, next = move(now, p), first = !states.length; preview = null;
    if (next.error) { note = REASONS[next.error]; play('wrong'); return; }
    const right = first ? p === problem.answer : captured(next) || (outcomes(problem, {stones: now.stones, toMove: BLACK}).some(item => item.point === p && succeeds(problem, item.distance)));
    states = [...states, next]; play(next.taken.length ? 'capture' : 'stone');
    if (!right) { tries++; phase = 'answering'; later(() => refute(next, p)); return; }
    if (captured(next) || mine >= problem.moves) { finish(); return; }
    phase = 'answering';
    later(() => {
      const reply = bestMove(problem, {stones: next.stones, toMove: WHITE, real: true}), after = reply && reply.point >= 0 ? move(next, reply.point) : null;
      if (!after || after.error) { finish(); return; }
      states = [...states, after]; play(after.taken.length ? 'capture' : 'stone'); phase = 'ask'; note = `Hvit svarer ${nameOf(reply.point, problem.size)}. Fortsett.`;
    });
  }
  const later = work => { wait = setTimeout(work, 550); };
  function refute(state, p) {
    const reply = bestMove(problem, {stones: state.stones, toMove: WHITE, real: problem.goal === 'redd'}), after = reply && reply.point >= 0 ? move(state, reply.point) : null, name = nameOf(p, problem.size);
    if (after && !after.error) { states = [...states, after]; play(after.taken.length ? 'capture' : 'stone'); }
    note = `${name} holder ikke. ${after && !after.error ? `Hvit svarer ${nameOf(reply.point, problem.size)}, og ` : 'Hvit trenger ikke svare, og '}${problem.goal === 'ta' ? 'gruppen kommer unna.' : 'gruppen kan fanges.'}`;
    phase = 'wrong';
  }
  function finish() { phase = 'done'; note = ''; play('right'); onsolved(problem.id, tries === 0 && !hinted); }
  function again() { states = []; preview = null; note = ''; phase = 'ask'; }
</script>

<div class="problem session-view">
  <div class="s-top"><button class="s-back" onclick={onback} aria-label="Tilbake til Go"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m14.5 6-6 6 6 6"/></svg><span>Go</span></button></div>
  <p class="eyebrow">{tier.title} · oppgave {number}{before ? ' · løst før' : ''}</p>
  <h1>{taskOf(problem)}</h1>
  <Board size={problem.size} stones={now.stones} last={now.last} {preview} color={BLACK} wrong={preview !== null && !isLegal(now, preview)} {marked} disabled={phase !== 'ask'} onpick={pick} label="Brettet i oppgaven" />
  <div class="foot" aria-live="polite">
    {#if phase === 'done'}<p class="good"><strong>Riktig.</strong> {problem.why}</p>
    {:else if phase === 'wrong'}<p class="soft">{note}</p>
    {:else if note}<p class="soft">{note}</p>
    {:else if hinted && !states.length}<p class="soft">{problem.hint}</p>
    {:else if preview !== null}<p class="s-meta">{help ? previewText(now, preview) : `${nameOf(preview, problem.size)} er valgt.`}</p>
    {:else}<p class="s-meta">Trekantene viser hvilke steiner det gjelder.</p>{/if}
  </div>
  {#if phase === 'done'}<button class="primary" onclick={onnext}>Neste oppgave</button><button class="quiet wide" onclick={again}>Se på den en gang til</button>
  {:else if phase === 'wrong'}<button class="primary" onclick={again}>Prøv igjen</button>
  {:else}<button class="primary" disabled={preview === null || phase !== 'ask'} onclick={put}>{preview === null ? 'Velg et punkt' : `Sett steinen på ${nameOf(preview, problem.size)}`}</button>{/if}
  {#if phase !== 'done' && !states.length && !hinted}<button class="quiet wide" onclick={() => { hinted = true; note = ''; }}>Vis et hint</button>{/if}
</div>

<style>
  .eyebrow{margin:2px 0;font-size:12.5px}
  h1{margin:0 0 12px;font-size:21px;line-height:1.3;min-height:2.6em}
  .foot{min-height:76px;margin:12px 0 10px}.foot p{margin:0;font-size:16px;line-height:1.5}.foot .s-meta{font-size:14.5px}
  .good,.soft{padding:10px 13px;border-radius:var(--r-m)}.good{background:var(--ok-soft,var(--accent-soft))}.soft{background:var(--surface-2)}
  .wide{width:100%;margin-top:6px;font-size:15px}
</style>
