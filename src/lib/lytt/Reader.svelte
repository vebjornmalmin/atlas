<script>
  // A text being read. The sentence that is heard is marked and kept in view; a tap on another one goes there.
  import {untrack} from 'svelte';
  import Speed from './Speed.svelte';
  import Voiceless from './Voiceless.svelte';
  import {minutesFor} from './parts.js';
  import {sectionStart} from './script.js';
  let {lines, play, dark = false, notice = '', voice, voicesReady, speed, problem = '', canQuiz = false, onplay, onjump, onspeed, onrestart, onquiz} = $props();
  let box = $state(), held = 0;
  // Sentences back into paragraphs, with their number, so the text looks as it does in the article.
  let blocks = $derived.by(() => { const found = []; for (const [at, line] of lines.entries()) { const last = found.at(-1), id = `${line.section}|${line.paragraph}|${line.kind}`; if (last?.id === id) last.rows.push({...line, at}); else found.push({id, kind: line.kind, rows: [{...line, at}]}); } return found; });
  let several = $derived(lines.some(item => item.article !== lines[0].article));
  let going = $derived(play.status === 'playing'), done = $derived(play.status === 'done'), line = $derived(lines[play.at]);
  let part = $derived(lines.slice(0, play.at + 1).findLast(item => item.kind !== 'text' && item.section === line?.section)?.text || line?.text || '');
  let left = $derived(minutesFor(lines.slice(play.at).reduce((sum, item) => sum + item.text.split(' ').length, 0)));
  $effect(() => {
    const at = play.at;
    if (!box || dark || Date.now() - untrack(() => held) < 6000) return;
    const row = box.querySelector(`[data-line="${at}"]`);
    if (!row) return;
    const top = row.getBoundingClientRect().top - box.getBoundingClientRect().top;
    if (top < 40 || top > box.clientHeight * .55) box.scrollTo({top: box.scrollTop + top - box.clientHeight * .28, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
  });
  const tapped = event => { const at = event.target.closest?.('[data-line]')?.dataset.line; if (at !== undefined) { held = 0; onjump(Number(at)); } };
  const section = step => { const at = sectionStart(lines, play.at, step); if (at >= 0) onjump(at); };
</script>

{#if voicesReady && !voice}<Voiceless />{/if}
{#if !dark}
  <!-- The text scrolls itself, but stands still for a while after the reader has moved it. Every step here is also a button below. -->
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <div class="ly-text" bind:this={box} lang="nb" onclick={tapped} ontouchmove={() => { held = Date.now(); }}>
    {#each blocks as block (block.id)}
      {#if block.kind === 'text'}<p>{#each block.rows as row}<span data-line={row.at} class:now={row.at === play.at && play.status !== 'ready'} aria-current={row.at === play.at ? 'true' : undefined}>{row.text}</span>{' '}{/each}</p>
      {:else if block.rows[0].at > 0 || several}<h2 class:ly-new={block.kind === 'title'} data-line={block.rows[0].at} class:now={block.rows[0].at === play.at}>{block.rows[0].text}</h2>{/if}
    {/each}
  </div>
{/if}

<div class="ly-deck">
  {#if notice || problem}<p class="ly-notice" role="status">{notice || problem}</p>{/if}
  {#if done}
    <p class="ly-now"><strong>Ferdig</strong></p>
    <div class="ly-end">{#if canQuiz}<button class="primary" disabled={!voice} onclick={onquiz}>Hør spørsmål om dette</button>{/if}<button class="secondary" disabled={!voice} onclick={onrestart}>Les på nytt</button></div>
  {:else}
    <p class="ly-now"><strong>{part}</strong><span>{left === 1 ? 'under 1 min igjen' : `${left} min igjen`}</span></p>
    <div class="ly-track" aria-hidden="true"><i style:transform={`scaleX(${lines.length ? play.at / lines.length : 0})`}></i></div>
    <div class="ly-keys">
      <button aria-label="Forrige del" onclick={() => section(-1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6v12M18 6.500 9.500 12l8.500 5.500z"/></svg><small>Del</small></button>
      <button aria-label="Forrige setning" disabled={play.at === 0} onclick={() => onjump(play.at - 1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 6-6 6 6 6"/></svg><small>Setning</small></button>
      <button class="ly-play" disabled={!voice} aria-label={going ? 'Pause' : play.status === 'ready' ? 'Start opplesingen' : 'Fortsett opplesingen'} onclick={onplay}><svg viewBox="0 0 24 24" aria-hidden="true">{#if going}<path class="full" d="M7 5h3.500v14H7zM13.500 5H17v14h-3.500z"/>{:else}<path class="full" d="M8 5v14l11-7z"/>{/if}</svg><span>{going ? 'Pause' : play.status === 'ready' ? 'Start' : 'Fortsett'}</span></button>
      <button aria-label="Neste setning" onclick={() => onjump(play.at + 1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m10 6 6 6-6 6"/></svg><small>Setning</small></button>
      <button aria-label="Neste del" disabled={sectionStart(lines, play.at, 1) < 0} onclick={() => section(1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6v12M6 6.500 14.500 12 6 17.500z"/></svg><small>Del</small></button>
    </div>
    <Speed value={speed} onchange={onspeed} />
  {/if}
</div>
