<script>
  // Questions as reading: the question is the heading and the answer the text. An answer the learner has not mastered,
  // or that is due for repetition, stays folded until it is asked for.
  import Pieces from './Pieces.svelte';
  let {groups, open, shown = $bindable(new Set()), focus = '', onopen} = $props();
  const visible = id => open(id) || shown.has(id);
  const show = id => { shown = new Set([...shown, id]); };
</script>

{#each groups as group}
  {#if group.title}<h3 class="lx-step">{group.title}</h3>{/if}
  {#each group.cards as card (card.id)}
    <div class="lx-card" class:is-focus={card.id === focus} data-card={card.id}>
      <h4>{card.prompt}</h4>
      {#if visible(card.id)}
        {#if card.pairs}<dl class="lx-pairs">{#each card.pairs as pair}<div><dt>{pair.label}</dt><dd>{pair.answer}</dd></div>{/each}</dl>
        {:else if card.timeline}<ol class="lx-line">{#each card.timeline as item}<li><span>{item.when}</span><b>{item.label}</b></li>{/each}</ol>
        {:else if card.long}<p><Pieces parts={card.answer} {onopen} /></p>
        {:else}<p class="lx-answer">{card.answer}</p>{/if}
        {#if card.explanation.length}<p><Pieces parts={card.explanation} {onopen} /></p>{/if}
      {:else}<button class="lx-show" onclick={() => show(card.id)}>Vis svaret<span class="sr-only"> på: {card.prompt}</span></button>{/if}
    </div>
  {/each}
{/each}
