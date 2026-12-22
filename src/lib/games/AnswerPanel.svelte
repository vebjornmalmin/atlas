<script>
  // What is shown after an answer in a game: right or wrong, the answer, the explanation and the sources.
  //   result    {correct, note, approved, answer}      given   the learner's answer as text
  //   children  what the answer led to in the game, between the explanation and the sources
  import {tick, onMount} from 'svelte';
  let {target, result, given = '', eyebrow = '', sources = [], onapprove = null, children = null} = $props();
  let heading;
  onMount(() => { void tick().then(() => { heading?.focus({preventScroll: true}); window.scrollTo({top: 0, behavior: 'instant'}); }); });
</script>

<section class="s-exercise">
  {#if eyebrow}<p class="eyebrow s-eyebrow">{eyebrow}</p>{/if}
  <p class="s-question is-answered">{target.prompt}</p>
  <div class="s-feedback" class:is-right={result.correct} class:is-wrong={!result.correct}>
    <p class="s-verdict">
      {#if result.correct}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>{result.approved ? 'GODKJENT AV DEG' : 'RIKTIG'}
      {:else}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><path d="M6.5 6.5l11 11m0-11-11 11"/></svg>IKKE HELT{/if}
    </p>
    <h1 class="s-answer" class:is-long={String(target.answer).length > 48} tabindex="-1" bind:this={heading}><span class="sr-only">{result.correct ? 'Riktig. ' : 'Ikke helt. Riktig svar: '}</span>{target.answer}{target.numberUnit ? ` ${target.numberUnit}` : ''}</h1>
    {#if result.note}<p class="s-meta s-grade-note">{result.note}</p>{/if}
    {#if !result.correct && given}<div class="s-yours"><p>Du {target.mode === 'recognition' ? 'valgte' : 'skrev'}: <strong>{given}</strong></p>{#if onapprove}<button class="quiet override" onclick={onapprove}>Svaret mitt var riktig</button>{/if}</div>{/if}
    <p class="s-explain">{target.explanation}</p>
  </div>
  {@render children?.()}
  {#if sources.length}<div class="s-more"><details class="s-disclosure"><summary>Kilder</summary>{#each sources as source (source.id)}<a class="source-link" href={source.url} target="_blank" rel="noreferrer">{source.title} ↗</a>{/each}</details></div>{/if}
</section>
