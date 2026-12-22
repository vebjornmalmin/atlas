<script>
  // One lesson, step by step. The learner puts down the stones; a wrong try says what to look for and can be done again.
  import {tick, untrack} from 'svelte';
  import Board from './Board.svelte';
  import {BLACK, isLegal, move, nameOf, startState} from './rules.js';
  import {REASONS} from './words.js';
  let {lesson, start = 0, last = false, onstep, ondone, onback, play = () => {}} = $props();
  let index = $state(untrack(() => start)), after = $state.raw(null), found = $state.raw([]), preview = $state(null), note = $state(''), missed = $state(null), chosen = $state(-1);
  let step = $derived(lesson.steps[index]), begin = $derived(startState({size: step.size, stones: step.stones, toMove: BLACK}));
  let done = $derived(Boolean(after) || (step.type === 'mark' && found.length === step.answers.length) || chosen === step.right && step.type === 'choose');
  let shown = $derived(after || begin);
  const clear = () => { after = null; found = []; preview = null; note = ''; missed = null; chosen = -1; };
  const fill = text => text.replace('{her}', missed === null ? '' : nameOf(missed, step.size));

  function pick(p) {
    if (done) return;
    if (step.type === 'mark') {
      if (found.includes(p)) return;
      if (step.answers.includes(p)) { found = [...found, p]; note = ''; play(found.length === step.answers.length ? 'right' : 'stone'); } else { missed = p; note = fill(step.miss); play('wrong'); }
      return;
    }
    if (step.type !== 'place') return;
    note = '';
    if (preview === p) put(); else preview = p;
  }
  function put() {
    const p = preview, next = move(begin, p); preview = null; missed = p;
    if (next.error) { note = REASONS[next.error]; play('wrong'); return; }
    if (step.anywhere || step.answers.includes(p)) { after = next; play(next.taken.length ? 'capture' : 'stone'); } else { note = fill(step.miss); play('wrong'); }
  }
  function choose(i) { chosen = i; if (i === step.right) { note = ''; play('right'); } else { note = 'Ikke helt. Prøv igjen.'; play('wrong'); } }
  async function next() {
    if (index + 1 >= lesson.steps.length) { ondone(); return; }
    index++; clear(); onstep(index); await tick(); document.querySelector('.lesson h1')?.focus({preventScroll: true});
  }
</script>

<div class="lesson session-view">
  <div class="s-top"><button class="s-back" onclick={onback} aria-label="Tilbake til Go"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m14.5 6-6 6 6 6"/></svg><span>Go</span></button></div>
  <p class="eyebrow">Steg {index + 1} av {lesson.steps.length}</p>
  <h1 tabindex="-1">{lesson.title}</h1>
  <p class="task">{step.text}</p>
  <Board size={step.size} stones={shown.stones} last={after ? after.last : null} {preview} color={BLACK} wrong={preview !== null && !isLegal(begin, preview)} free={step.type === 'mark' && !step.claim?.dead ? found : []} dead={step.claim?.dead ? found : []} disabled={done || !['mark', 'place'].includes(step.type)} onpick={pick} label={`Brettet i leksjonen ${lesson.title}`} />
  <div class="foot" aria-live="polite">
    {#if done}<p class="good">{step.after}</p>
    {:else if note}<p class="hintline">{note}</p>
    {:else if step.type === 'mark'}<p class="s-meta">{found.length} av {step.answers.length} funnet</p>
    {:else if step.type === 'place'}<p class="s-meta">{preview === null ? 'Trykk på et punkt på brettet.' : `${nameOf(preview, step.size)} er valgt. Dra for å flytte.`}</p>{/if}
  </div>
  {#if !done && step.type === 'choose'}<div class="options">{#each step.options as option, i}<button class="secondary" class:no={chosen === i} onclick={() => choose(i)}>{option}</button>{/each}</div>{/if}
  {#if done}<button class="primary" onclick={next}>{index + 1 < lesson.steps.length ? 'Videre' : last ? 'Fullfør innføringen' : 'Neste leksjon'}</button>
  {:else if step.type === 'place'}<button class="primary" disabled={preview === null} onclick={put}>{preview === null ? 'Velg et punkt' : `Sett steinen på ${nameOf(preview, step.size)}`}</button>
  {:else if step.type === 'pass'}<button class="primary" onclick={() => { after = begin; play('right'); }}>Si pass</button>{/if}
</div>

<style>
  .eyebrow{margin:2px 0;font-size:12.5px}
  h1{margin:0 0 8px}h1:focus{outline:none}
  .task{min-height:6em;margin:0 0 12px;font-size:16.5px;line-height:1.5}
  .foot{min-height:66px;margin:12px 0 10px}.foot p{margin:0;font-size:16px;line-height:1.5}.foot .s-meta{font-size:14.5px}
  .good{padding:10px 13px;border-radius:var(--r-m);background:var(--ok-soft,var(--accent-soft))}
  .hintline{padding:10px 13px;border-radius:var(--r-m);background:var(--surface-2)}
  .options{display:grid;gap:9px}.options button{min-height:50px;font-size:16px}.options .no{opacity:.5}
</style>
