<script>
  // A round by ear. The lower half of the screen is one or two areas that can be hit without looking.
  import Speed from './Speed.svelte';
  import Voiceless from './Voiceless.svelte';
  import {isOpen, tally} from './round.js';
  let {round, over = null, play, byId, dark = false, notice = '', voice, voicesReady, speed, onplay, onshow, onagain, onanswer, onnext, onspeed, onpractise, onhome} = $props();
  let id = $derived(round.ids[round.index]), card = $derived(byId.get(id)), open = $derived(isOpen(round.phase)), going = $derived(play.status === 'playing');
  let knew = $derived(round.results[id]);
  let result = $derived(over ? tally(over) : null);
  const answerOf = target => target.numberUnit && !String(target.answer).includes(target.numberUnit) ? `${target.answer} ${target.numberUnit}` : String(target.answer);
  const capital = text => text.charAt(0).toUpperCase() + text.slice(1);
  let state = $derived(play.status !== 'playing' ? 'Pause' : round.phase === 'question' ? 'Spørsmål' : round.phase === 'think' ? 'Tenk' : 'Svar');
</script>

{#snippet rows(title, list)}{#if list.length}<section class="ly-part"><h2>{title}</h2><ul class="ly-list">{#each list as item}{@const target = byId.get(item)}{#if target}<li><span>{target.prompt}</span><strong>{capital(answerOf(target))}</strong></li>{/if}{/each}</ul></section>{/if}{/snippet}

{#if voicesReady && !voice}<Voiceless />{/if}
{#if over}
  <div class="ly-home">
    <p class="ly-lead">{#if result.knew.length + result.missed.length}Du kunne {result.knew.length} av {result.knew.length + result.missed.length} du svarte på.{#if result.silent.length}{' '}{result.silent.length} hørte du uten å svare.{/if}{:else if result.silent.length}Du hørte {result.silent.length} spørsmål uten å svare.{:else}Du hoppet over alle spørsmålene.{/if}</p>
    <div class="ly-end">{#if result.missed.length}<button class="primary" onclick={() => onpractise(result.missed, over.title)}>Øv på {result.missed.length === 1 ? 'det du ikke kunne' : `de ${result.missed.length} du ikke kunne`}</button>{/if}<button class={result.missed.length ? 'secondary' : 'primary'} onclick={onhome}>Hør noe mer</button></div>
    <p class="ly-small">Runden endrer ikke når kortene kommer tilbake. Øver du på dem i en vanlig quiz, teller svarene som vanlig.</p>
    {@render rows('Kunne ikke', result.missed)}{@render rows('Kunne', result.knew)}{@render rows('Ikke svart', result.silent)}
  </div>
{:else}
  <div class="ly-ask" lang="nb">
    <p class="ly-now"><strong>{state}</strong><span>{round.index + 1} av {round.ids.length}</span></p>
    <div class="ly-track" aria-hidden="true">{#if play.waiting && round.phase === 'think'}{#key play.waiting.until}<i class="ly-count" style:animation-duration={`${play.waiting.length}ms`}></i>{/key}{:else}<i style:transform={`scaleX(${round.index / round.ids.length})`}></i>{/if}</div>
    {#if !dark}<div class="ly-card-text"><p class="ly-prompt">{card?.prompt}</p>{#if !open}<p class="ly-answer">{capital(answerOf(card))}</p><p class="ly-why">{card.explanation}</p>{/if}</div>{/if}
  </div>
  <div class="ly-deck ly-hands">
    {#if notice}<p class="ly-notice" role="status">{notice}</p>{/if}
    <div class="ly-areas">
      {#if open}<button class="ly-area" disabled={!voice} onclick={onshow}><strong>Hør svaret</strong><small>eller vent</small></button>
      {:else}<button class="ly-area ly-no" aria-pressed={knew === false} onclick={() => onanswer(false)}><strong>Kunne ikke</strong></button><button class="ly-area ly-yes" aria-pressed={knew === true} onclick={() => onanswer(true)}><strong>Kunne det</strong></button>{/if}
    </div>
    <div class="ly-keys ly-three">
      <button aria-label="Hør spørsmålet igjen" disabled={!voice} onclick={onagain}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12a6.500 6.500 0 1 0 2.200-4.900M6 5v3.500h3.500"/></svg><small>Igjen</small></button>
      <button class="ly-play" disabled={!voice} onclick={onplay}><svg viewBox="0 0 24 24" aria-hidden="true">{#if going}<path class="full" d="M7 5h3.500v14H7zM13.500 5H17v14h-3.500z"/>{:else}<path class="full" d="M8 5v14l11-7z"/>{/if}</svg><span>{going ? 'Pause' : 'Fortsett'}</span></button>
      <button aria-label="Neste spørsmål" onclick={onnext}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6v12M6 6.500 14.500 12 6 17.500z"/></svg><small>Neste</small></button>
    </div>
    {#if !dark}<Speed value={speed} onchange={onspeed} />{/if}
  </div>
{/if}
