<script>
  import {GUARD_TEXT} from './guard.js';
  let {question, onreturn, onpass} = $props();
  let words = $derived(GUARD_TEXT[question.kind]);
</script>

<section class="lx-guard" aria-labelledby="lx-guard-title">
  <h2 id="lx-guard-title">{words.title}</h2>
  <p>{words.text}</p>
  <div class="lx-actions"><button class="primary" onclick={() => onreturn(question.kind)}>{words.back}</button>{#if !question.locked}<button class="secondary" onclick={onpass}>Slå opp likevel</button>{/if}</div>
</section>
