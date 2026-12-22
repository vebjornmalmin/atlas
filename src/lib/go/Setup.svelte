<script>
  // Choosing the next game: the board, the level, the colour and the handicap.
  import {untrack} from 'svelte';
  import {LEVELS, levelById} from './player.js';
  import {maxHandicap} from './rules.js';
  import {suggestLevel} from './game.js';
  import {readChoices} from './progress.js';
  let {record, busy = false, chestsOn = true, onstart, onback} = $props();
  let choices = $state(untrack(() => readChoices(record))), sure = $state(false);
  let suggested = $derived(suggestLevel(record, choices.size)), level = $derived(choices.level || suggested);
  let helped = $derived(choices.handicap >= 2 && choices.you === 'svart');
  const won = (size, id) => record.wins.some(win => win.key === `game:go:${size}:${id}`);
  const size = value => { choices.size = value; choices.level = 0; choices.handicap = Math.min(choices.handicap, maxHandicap(value)); };
  const start = () => { if (record.run && !sure) { sure = true; return; } onstart({...$state.snapshot(choices), level}); };
</script>

<div class="session-view">
<div class="s-top"><button class="s-back" onclick={onback} aria-label="Tilbake til Go"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m14.5 6-6 6 6 6"/></svg><span>Go</span></button></div>
<h1 class="title">Nytt parti</h1>
<h2 class="s-label">Brett</h2>
<div class="pair" role="group" aria-label="Brett"><button class="chip" aria-pressed={choices.size === 9} onclick={() => size(9)}>9×9<small>kort og tett</small></button><button class="chip" aria-pressed={choices.size === 13} onclick={() => size(13)}>13×13<small>mer plass, lengre</small></button></div>
<h2 class="s-label">Motspiller</h2>
<div class="levels" role="group" aria-label="Nivå">{#each LEVELS as item (item.id)}<button class="chip" aria-pressed={level === item.id} aria-label={`Nivå ${item.id}, ${item.name}${won(choices.size, item.id) ? ', slått' : ''}`} onclick={() => { choices.level = item.id; }}>{item.id}{#if won(choices.size, item.id)}<i aria-hidden="true"></i>{/if}</button>{/each}</div>
<p class="note"><strong>{levelById(level).name}.</strong> {levelById(level).line}{level === suggested ? ' Dette foreslår Atlas nå.' : ''}</p>
<h2 class="s-label">Du spiller</h2>
<div class="pair three" role="group" aria-label="Farge">{#each [['svart', 'Svart'], ['hvit', 'Hvit'], ['bytt', 'Annenhver']] as [id, name]}<button class="chip" aria-pressed={choices.you === id} onclick={() => { choices.you = id; }}>{name}</button>{/each}</div>
<h2 class="s-label">Handikap til Svart</h2>
<div class="pair {choices.size === 9 ? 'five' : 'many'}" role="group" aria-label="Handikap">{#each [0, ...Array.from({length: maxHandicap(choices.size) - 1}, (_, i) => i + 2)] as n (n)}<button class="chip" aria-pressed={choices.handicap === n} aria-label={n ? `${n} steiner` : 'Ingen'} onclick={() => { choices.handicap = n; }}>{n || 'Ingen'}</button>{/each}</div>
<p class="note">{choices.handicap ? `Svart har ${choices.handicap} steiner på brettet fra start, og Hvit begynner. Komi er 0,5.` : 'Svart begynner, og Hvit får 7,5 poeng i komi.'}{chestsOn && helped ? ' En seier med handikap til deg gir ikke kiste.' : ''}</p>
{#if sure}<p class="note warn" role="alert">Partiet du er i gang med, blir borte uten resultat.</p>{/if}
<button class="primary" disabled={busy} onclick={start}>{sure ? 'Start nytt likevel' : 'Start partiet'}</button>
</div>

<style>
  .title{margin:0}
  .s-label{margin:15px 0 7px}
  .pair{display:grid;grid-template-columns:1fr 1fr;gap:9px}.three{grid-template-columns:repeat(3,1fr)}.five{grid-template-columns:repeat(5,1fr)}.many{grid-template-columns:repeat(5,1fr)}
  .chip{min-height:46px;padding:7px 4px;font-size:16px;font-weight:650}
  .chip:not([aria-pressed="true"]){color:var(--ink)}
  .chip small{display:block;margin-top:2px;font-size:12.5px;font-weight:400}
  .levels{display:grid;grid-template-columns:repeat(7,1fr);gap:7px}
  .levels i{position:absolute;right:5px;top:5px;width:6px;height:6px;border-radius:50%;background:currentColor}
  .note{min-height:40px;margin:8px 0 0;font-size:14.5px;line-height:1.45;color:var(--muted)}
  .note strong{color:var(--ink)}.warn{min-height:0;color:var(--danger)}
  .primary{margin-top:8px}
</style>
