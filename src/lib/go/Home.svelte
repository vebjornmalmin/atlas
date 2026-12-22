<script>
  // The front page of Go: a game in progress, a new game, the lessons, the problems and what has been played.
  import {LESSONS} from './lessons.js';
  import {PROBLEMS, TIERS} from './problems.js';
  import {lessonDone, nextLesson, nextProblem, problemRank, solvedIn} from './progress.js';
  import {readResult} from './game.js';
  import {resultText} from './words.js';
  let {record, lost = false, onclose, oncontinue, onnew, onlesson, onproblem, onresult, onshow} = $props();
  let next = $derived(nextLesson(record)), learned = $derived(LESSONS.filter(item => lessonDone(record, item.id)).length);
  let puzzle = $derived(nextProblem(record)), solved = $derived(PROBLEMS.filter(item => problemRank(record, item.id)).length);
  let games = $derived(record.finished.map(readResult).filter(Boolean).slice(-5).reverse());
  const day = at => new Date(at).toLocaleDateString('nb-NO', {day: 'numeric', month: 'long'});
  let beginner = $derived(!record.finished.length && !learned);
</script>

<button class="back-button" onclick={onclose}><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m14.5 6-6 6 6 6"/></svg>Spill</button>
<h1 class="title">Go</h1>
<p class="lead">To spillere, svarte og hvite steiner, og ett mål: å ha størst del av brettet.</p>
{#if lost}<p class="told" role="status">Det påbegynte partiet var skadet og kunne ikke åpnes. Resultatene, leksjonene og oppgavene dine er i behold.</p>{/if}

{#if record.run}
  <section class="box"><p class="eyebrow">Påbegynt</p><h2>{record.run.resume}</h2><button class="primary" onclick={oncontinue}>Fortsett partiet</button><button class="quiet" onclick={onnew}>Nytt parti</button></section>
{:else if beginner}
  <section class="box"><p class="eyebrow">Ny i go?</p><h2>Begynn med innføringen</h2><p>{LESSONS.length} korte leksjoner der du setter steinene selv. Du trenger ikke kunne noe fra før.</p><button class="primary" onclick={() => onlesson(LESSONS[0].id)}>Start innføringen</button><button class="quiet" onclick={onnew}>Rett til et parti</button></section>
{:else}
  <section class="box"><h2>Spill mot telefonen</h2><p>9×9 tar 10–15 minutter, 13×13 omtrent en halvtime.</p><button class="primary" onclick={onnew}>Nytt parti</button></section>
{/if}

<h2 class="s-label">Innføring</h2>
<ol class="rows">
  {#each LESSONS as lesson, i (lesson.id)}{@const done = lessonDone(record, lesson.id)}
    <li><button onclick={() => onlesson(lesson.id)} class:next={next === lesson && !beginner}><span class="num" class:done aria-hidden="true">{done ? '✓' : i + 1}</span><span class="words"><strong>{lesson.title}</strong><small>{lesson.line}</small></span>{#if done}<span class="sr-only">, fullført</span>{/if}</button></li>
  {/each}
</ol>

<h2 class="s-label">Oppgaver</h2>
<p class="s-meta">{solved} av {PROBLEMS.length} løst. Hver oppgave har ett riktig første trekk.</p>
{#if puzzle}<button class="secondary wide" onclick={() => onproblem(puzzle.id)}>{solved ? 'Neste oppgave' : 'Start på den første'}</button>{/if}
{#each TIERS as tier (tier.id)}
  <h3>{tier.title} <small>{solvedIn(record, tier.id)} av {PROBLEMS.filter(item => item.tier === tier.id).length} · {tier.line}</small></h3>
  <div class="grid">{#each PROBLEMS.filter(item => item.tier === tier.id) as item, i (item.id)}{@const rank = problemRank(record, item.id)}<button class="chip" class:solved={rank} onclick={() => onproblem(item.id)} aria-label={`${tier.title}, oppgave ${i + 1}${rank === 2 ? ', løst på første forsøk' : rank ? ', løst' : ''}`}>{i + 1}{#if rank === 2}<i aria-hidden="true"></i>{/if}</button>{/each}</div>
{/each}
<p class="s-meta">En prikk betyr løst på første forsøk uten hint.</p>

{#if games.length}
  <h2 class="s-label">Siste partier</h2>
  <ul class="rows">{#each games as game (game.id)}<li><button onclick={() => onresult(game)}><span class="words"><strong>{resultText(game)}</strong><small>{game.size}×{game.size}, nivå {game.level} · {day(game.at)}</small></span></button></li>{/each}</ul>
{/if}
<h2 class="s-label">Mer om go</h2>
<ul class="rows"><li><button onclick={() => onshow('rules')}><span class="words"><strong>Reglene og motspilleren</strong><small>Tellingen, handikap og hvor sterke nivåene er</small></span></button></li>
  <li><button onclick={() => onshow('history')}><span class="words"><strong>Historien om go</strong><small>Kina, Korea, Japan og AlphaGo i 2016</small></span></button></li></ul>

<style>
  .title{margin:2px 0 4px}
  .lead{margin:0 0 14px;font-size:15.5px}
  .told{margin:0 0 12px;padding:10px 12px;border-radius:var(--r-m);background:var(--accent-soft);font-size:15px}
  .box{margin:0 0 8px;padding:16px 16px 14px;border:1px solid var(--line-strong);border-radius:var(--r-l);background:var(--surface)}
  .box h2{margin:0 0 8px}.box p{font-size:15px}.box .eyebrow{margin-bottom:2px;font-size:12px}
  .box .quiet{display:block;width:100%;margin:6px 0 -6px;font-size:15px}
  .s-label{margin-top:26px}
  .rows{margin:0;padding:0;list-style:none;border-top:1px solid var(--line)}
  .rows li{border-bottom:1px solid var(--line)}
  .rows button{display:flex;align-items:center;gap:13px;width:100%;min-height:58px;padding:9px 2px;border:0;border-radius:0;background:none;box-shadow:none;color:var(--ink);text-align:left}
  .num{flex:none;display:grid;place-items:center;width:32px;height:32px;border:1.5px solid var(--line-strong);border-radius:50%;font-size:15px;font-weight:700;color:var(--muted)}
  .num.done{border-color:var(--ink);background:var(--ink);color:var(--bg)}
  .next .num{border-color:var(--accent);background:var(--accent);color:var(--accent-ink)}
  .words{flex:1;min-width:0}.words strong{display:block;font-size:16px;line-height:1.35}.words small{display:block;color:var(--muted);font-size:13.5px;font-weight:400;line-height:1.4}
  .wide{width:100%;margin:4px 0 2px}
  h3{margin:16px 0 8px;font-size:15.5px}h3 small{display:block;color:var(--muted);font-size:13px;font-weight:400}
  .grid{display:grid;grid-template-columns:repeat(8,1fr);gap:6px}
  .grid .chip{min-width:0;min-height:44px;padding:0;font-size:15px;font-weight:650;color:var(--ink)}
  .grid .chip::after{display:none}
  .grid .solved{background:var(--accent-soft)}
  .grid i{position:absolute;right:5px;top:5px;width:6px;height:6px;border-radius:50%;background:var(--accent)}
  :global([data-look="fun"]) .box{border:2px solid var(--edge);box-shadow:var(--shadow-l)}
  :global([data-look="fun"]) .rows{padding:0 14px;background:var(--surface);border:2px solid var(--edge);border-radius:var(--r-l);box-shadow:var(--shadow-l)}
  :global([data-look="fun"]) .rows li:last-child{border-bottom:0}
</style>
