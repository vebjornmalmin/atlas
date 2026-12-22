<script>
  // Before a game: what it is about, who the others are, the step, and the start.
  import Mark from './Mark.svelte';
  import Rules from './Rules.svelte';
  import {MAX_STEP, RULES, STEPS} from './engine.js';
  import {LANDS} from './lands.js';
  import {RIVALS, chanceOf} from './rivals.js';
  let {record, busy = false, lost = false, onstart, onclose} = $props();
  let best = $derived(record.best.verden), cleared = $derived(best?.cleared || 0), open = $derived(Math.min(MAX_STEP, cleared + 1));
  let wanted = $state(0), step = $derived(wanted && wanted <= open ? wanted : open);
  const percent = value => `${Math.round(value * 100)}\u00a0%`;
</script>

<button class="back-button" onclick={onclose}><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m14.5 6-6 6 6 6"/></svg>Spill</button>
<h1 class="title">Erobringen</h1>
{#if lost}<p class="told" role="status">Det påbegynte spillet var skadet og kunne ikke åpnes. Resultatene og kistene dine er i behold.</p>{/if}
<p class="about">Åpne biblioteker rundt om i verden. Den som kan mest om et sted, får ha biblioteket der. Du spiller mot tre andre på et kart med {LANDS.length} land. Flest poeng etter {RULES.rounds} runder vinner.</p>
<h2 class="s-label">Trinn</h2>
<div class="steps" role="group" aria-label="Velg trinn">{#each STEPS as _, i}<button class="chip" aria-pressed={step === i + 1} disabled={i + 1 > open} aria-label={i + 1 > open ? `Trinn ${i + 1}, åpnes når du har vunnet på trinn ${i}` : `Trinn ${i + 1}`} onclick={() => { wanted = i + 1; }}>{i + 1}</button>{/each}</div>
<p class="s-meta step">{STEPS[step - 1].text} {step > 1 ? 'De' : 'De andre'} svarer riktig på {percent(chanceOf({step}))} av de vanlige spørsmålene.{open < MAX_STEP && step === open ? ` Trinn ${open + 1} åpnes når du vinner her.` : ''}</p>
<button class="primary" disabled={busy} onclick={() => onstart(step)}>Nytt spill</button>
<p class="s-meta">{cleared ? `Du har vunnet på trinn ${cleared}. ` : ''}Et spill tar 10–20 minutter, og du kan ta pause når du vil.</p>
<h2 class="s-label">De andre</h2>
<ul class="rivals">{#each RIVALS as rival (rival.id)}<li><Mark side={rival.id} size={30} /><span><strong>{rival.name}</strong>{rival.style}</span></li>{/each}</ul>
<details><summary>Slik virker spillet</summary><Rules {step} /></details>

<style>
  .title{margin:2px 0 10px}
  .about{margin:0 0 8px;font-size:16px;line-height:1.5}
  .rivals{margin:0;padding:0;list-style:none;border-top:1px solid var(--line)}
  .rivals li{display:flex;align-items:center;gap:14px;padding:10px 0;border-bottom:1px solid var(--line);font-size:15px;line-height:1.4}
  .rivals strong{display:block;font-size:16.5px}
  .steps{display:flex;gap:9px}
  .steps .chip{flex:1;min-height:46px;font-size:17px;font-weight:700}
  .step{min-height:58px;margin:9px 0 12px;font-size:14px}
  .told{margin:0 0 12px;padding:10px 12px;border-radius:var(--r-m);background:var(--accent-soft);font-size:15px}
</style>
