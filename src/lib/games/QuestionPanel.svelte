<script>
  // One question in a game, before it is answered: choices, or a field that fits the answer. The same look and the
  // same classes as in a session. The game decides what an answer costs and what else can help.
  //   question  from deck.question(id)      eyebrow, note   what this question is, and what is at stake
  //   hints     the hints taken so far      more            whether there is another one
  //   removed   options that are gone       extras          a snippet with the game's own help buttons
  import {readDraft, saveDraft} from './draft.js';
  import {untrack} from 'svelte';
  let {question, eyebrow = '', note = '', hints = [], more = false, hintNote = '', removed = [], runId = '', busy = false, extras = null, onanswer, onhint, onpass = null} = $props();
  const draftId = untrack(() => `${runId}:${question.id}`);
  let text = $state(untrack(() => question.options ? '' : readDraft(localStorage, draftId)));
  $effect(() => { if (!question.options) saveDraft(localStorage, draftId, text); });
  function send(event) {
    event.preventDefault();
    if (text.trim() && !busy) onanswer(text.trim());
  }
</script>

<section class="s-exercise s-asking">
  {#if eyebrow}<p class="eyebrow s-eyebrow">{eyebrow}</p>{/if}
  <h1 class="s-question" id="game-question" tabindex="-1">{question.prompt}</h1>
  {#if question.options}
    <div class="s-choices" role="group" aria-label="Svaralternativer">
      {#each question.options as option, i (option.id)}
        {@const gone = removed.includes(option.id)}
        <button class="s-choice" class:is-removed={gone} disabled={gone || busy} aria-label={gone ? `${option.label}, fjernet` : undefined} onclick={() => onanswer(option.id)}><span class="s-choice-key" aria-hidden="true">{'ABCD'[i]}</span><span class="s-choice-label">{option.label}</span></button>
      {/each}
    </div>
  {:else}
    <form class="s-form" onsubmit={send}>
      <label class="s-field-label" for="game-answer">{question.input.label}</label>
      <input id="game-answer" class="input s-input" class:recall-year={question.input.inputMode !== 'text'} bind:value={text} inputmode={question.input.inputMode} maxlength={question.input.max} placeholder={question.input.placeholder} autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" />
      <button class="primary" disabled={!text.trim() || busy}>Svar</button>
    </form>
  {/if}
  {#if hints.length}<div class="s-hint" role="status">{#each hints as hint, i}<p><span class="s-hint-step">Hint {i + 1}</span> {hint}</p>{/each}</div>{/if}
  <div class="s-help">
    {#if more}<button class="quiet" disabled={busy} onclick={onhint}>{hints.length ? 'Mer hjelp' : 'Hint'}{#if hintNote}<small class="g-hint-note">{hintNote}</small>{/if}</button>{/if}
    {@render extras?.()}
    {#if onpass}<button class="quiet" disabled={busy} onclick={onpass}>Vet ikke</button>{/if}
  </div>
  {#if note}<p class="s-next-note">{note}</p>{/if}
</section>

<style>
  .g-hint-note{margin-left:6px;color:var(--muted);font-weight:500}
  .s-help{margin-top:10px;gap:0 20px}
  .s-question:focus{outline:none}
</style>
