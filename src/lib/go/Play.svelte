<script>
  // A game in progress: the board, what happened last, and the few things that can be done. Nothing is decided here;
  // every choice goes out as an action and comes back as a new game that has already been saved.
  import {untrack} from 'svelte';
  import Sheet from '../games/Sheet.svelte';
  import Board from './Board.svelte';
  import Rules from './Rules.svelte';
  import {BLACK, PASS, groupAt, isLegal, nameOf, other, pointOf} from './rules.js';
  import {countOf, lastChoice, stateOf, yourTurn} from './game.js';
  import {levelById} from './player.js';
  import {COLOR, countLines, groupText, hintText, inAtari, many, moveText, points, previewText} from './words.js';
  let {run, choices, thinking = false, stuck = false, busy = false, hint = null, asking = false, sound = true, chestsOn = true, onact, onhint, onretry, onaccept, onresign, onchoices, onsound, onback} = $props();
  let preview = $state(null), inspect = $state(null), sheet = $state(''), typed = $state(''), typedNote = $state(''), sure = $state(false), aimed = $state(null);
  let now = $derived(stateOf(run)), mine = $derived(yourTurn(run) && !busy), foe = $derived(other(run.you)), counting = $derived(run.phase === 'count');
  let sum = $derived(counting && run.count ? countOf(run) : null);
  // A new move, or going back, clears what was chosen.
  $effect(() => { run.moves; run.phase; untrack(() => { preview = null; inspect = null; }); });
  let shown = $derived(aimed ?? preview), wrong = $derived(shown !== null && shown >= 0 && !now.stones[shown] && !isLegal(now, shown));
  let group = $derived(inspect !== null && now.stones[inspect] ? groupAt(now.stones, run.size, inspect) : null);
  let atari = $derived(choices.help && !counting ? inAtari(now.stones, run.size).flatMap(item => item.stones) : []);
  let last = $derived(now.last !== null && now.last >= 0 ? now.last : null);
  const who = color => color === run.you ? 'Du' : 'Motspilleren';
  let story = $derived(now.last === null ? (run.handicap ? 'Handikapsteinene står på brettet.' : '') : moveText(now, who(other(now.toMove))));
  let message = $derived.by(() => {
    if (shown === PASS) return now.last === PASS ? 'Motspilleren har passet. Passer du også, skal partiet telles.' : 'Passer motspilleren også, er partiet slutt. Det koster ingenting å passe.';
    if (shown !== null && now.stones[shown]) return groupText(now.stones, run.size, shown);
    if (shown !== null) return wrong || choices.help ? previewText(now, shown) : `${nameOf(shown, run.size)} er valgt.`;
    if (group) return groupText(now.stones, run.size, inspect);
    if (hint) return hintText(now, hint.point);
    if (asking) return 'Ser etter et godt trekk …';
    if (stuck) return 'Motspilleren svarer ikke.';
    if (!mine) return `${story} Motspilleren tenker …`;
    if (now.last === PASS) return `${story} Er du enig i at alt er avgjort, kan du også passe. Ellers er det din tur.`;
    return `${story} Din tur.`;
  });

  function pick(p) {
    if (counting) { if (run.count && now.stones[p] && !busy) onact({type: 'toggle', point: p}); return; }
    if (now.stones[p]) { inspect = inspect === p ? null : p; preview = null; return; }
    inspect = null;
    if (!mine) return;
    if ((choices.direct || preview === p) && isLegal(now, p)) put(p); else preview = p;
  }
  const put = p => { preview = null; onact({type: 'play', point: p}); };
  function type() {
    const p = pointOf(typed, run.size);
    typedNote = p === null ? `Skriv et punkt som D4. Brettet går fra A1 til ${nameOf(run.size - 1, run.size)}.` : isLegal(now, p) ? '' : previewText(now, p);
    if (typedNote || !mine) return;
    typed = ''; sheet = ''; put(p);
  }
  function resign() { if (!sure) { sure = true; return; } sheet = ''; onresign(); }
  const open = name => { sheet = name; sure = false; typedNote = ''; };
</script>

<div class="play session-view">
  <div class="s-top"><button class="s-back" onclick={onback} aria-label="Pause partiet og gå tilbake"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m14.5 6-6 6 6 6"/></svg><span>Pause</span></button></div>
  <h1 class="sr-only">Go på {run.size}×{run.size} mot nivå {run.level}</h1>
  <div class="sides">
    {#each [run.you, foe] as color (color)}
      <div class="side" class:turn={!counting && now.toMove === color}><i class={color === BLACK ? 'black' : 'white'} aria-hidden="true"></i><span><strong>{color === run.you ? 'Du' : `Nivå ${run.level}`}</strong><small>{COLOR[color]}{sum ? ` · ${points(color === BLACK ? sum.black : sum.white)}` : ` · fanget ${now.captured[color]}`}</small></span></div>
    {/each}
  </div>
  <Board size={run.size} stones={now.stones} {last} preview={preview !== null && preview >= 0 ? preview : null} color={run.you} {wrong} {atari} free={group ? group.liberties : []} ring={!counting && hint && shown === null ? hint.point : null} dead={sum ? run.count.dead : []} owner={sum?.owner || null} loupe={run.size > 9} label={`Brett ${run.size} ganger ${run.size}`} onpick={pick} onaim={p => { aimed = counting ? null : p; }} />

  {#if counting}
    <div class="words">
      {#if !run.count}
        {#if stuck}<p>Tellingen kom ikke i gang.</p><button class="primary" onclick={onretry}>Prøv igjen</button>{:else}<p aria-busy="true">Ser etter døde steiner …</p>{/if}
      {:else}
        <p class="sum"><strong>{sum.yours > 0 ? 'Du' : 'Motspilleren'} leder med {points(Math.abs(sum.margin))}.</strong> {#each countLines(sum) as line, i (line.color)}{i ? ' ' : ''}{COLOR[line.color]}: {many(line.stones, 'stein', 'steiner')} + {line.area} tomme punkter{line.komi ? ` + ${String(line.komi).replace('.', ',')} i komi` : ''}.{/each}</p>
        {#if run.count.unsure.length}<p class="note">Det er ikke avgjort hvem som får gruppen på {nameOf(run.count.unsure[0], run.size)}. Spill gjerne videre til det er klart.</p>
        {:else if !sum.agreed}<p class="note">Motspilleren er ikke enig i endringen. Teller du slik, blir partiet ikke regnet som seier. Spill videre for å vise det på brettet.</p>
        {:else}<p class="note">Steiner med kryss er døde. Er noe feil, trykker du på gruppen eller spiller videre.</p>{/if}
        <button class="primary" disabled={busy} onclick={onaccept}>Godta tellingen</button>
        <button class="secondary wide" disabled={busy} onclick={() => onact({type: 'goOn'})}>Spill videre</button>
      {/if}
    </div>
  {:else}
    <p class="message" class:bad={wrong}>{message}</p>
    {#if stuck}<button class="primary" onclick={onretry}>Prøv igjen</button>
    {:else}<button class="primary" disabled={!mine || preview === null || wrong && preview >= 0} onclick={() => put(preview)}>{preview === PASS ? 'Si pass' : preview !== null ? `Sett steinen på ${nameOf(preview, run.size)}` : mine ? 'Velg et punkt på brettet' : 'Vent litt'}</button>{/if}
    <div class="tools">
      <button class="secondary" disabled={!mine} aria-pressed={preview === PASS} onclick={() => { inspect = null; preview = preview === PASS ? null : PASS; }}>Pass</button>
      <button class="secondary" disabled={busy || lastChoice(run) < 0} onclick={() => onact({type: 'undo'})}>Angre</button>
      <button class="secondary" disabled={!mine || asking} onclick={() => { if (run.hints || !chestsOn) { preview = null; inspect = null; onhint(); } else open('hint'); }}>Forslag</button>
      <button class="secondary" onclick={() => open('menu')}>Meny</button>
    </div>
  {/if}
  <p class="sr-only" aria-live="polite">{thinking ? '' : counting ? 'Begge har passet. Partiet telles.' : `${story}${mine ? ' Din tur.' : ''}`}</p>
</div>

{#if sheet === 'hint'}
  <Sheet title="Forslag" onclose={() => { sheet = ''; }}><p>Atlas viser et trekk den ville valgt på et av de høyeste nivåene. Det er ikke alltid det beste.</p><p>Et parti med forslag gir ikke kiste, men teller ellers som vanlig.</p><button class="primary" onclick={() => { sheet = ''; preview = null; inspect = null; onhint(); }}>Vis forslag</button></Sheet>
{:else if sheet === 'rules'}
  <Sheet title="Regler og motspiller" onclose={() => { sheet = ''; }}><Rules {chestsOn} /></Sheet>
{:else if sheet === 'menu'}
  <Sheet title="Meny" onclose={() => { sheet = ''; }}>
    <div class="menu">
      <label class="switch"><span><strong>Vis atari og friheter</strong><small>Grupper med én frihet får en ring, og du ser hva et trekk gir før du setter det.</small></span><input type="checkbox" checked={choices.help} onchange={event => onchoices({help: event.currentTarget.checked})} /></label>
      <label class="switch"><span><strong>Sett med ett trykk</strong><small>Steinen settes med en gang, uten å bekrefte. Passer best på 9×9.</small></span><input type="checkbox" checked={choices.direct} onchange={event => onchoices({direct: event.currentTarget.checked})} /></label>
      {#if onsound}<label class="switch"><span><strong>Lyd</strong></span><input type="checkbox" checked={sound} onchange={event => onsound(event.currentTarget.checked)} /></label>{/if}
      <form onsubmit={event => { event.preventDefault(); type(); }}><label for="go-point">Skriv et punkt</label><div class="row"><input id="go-point" bind:value={typed} placeholder="D4" maxlength="4" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="go" /><button class="secondary" disabled={!mine || !typed.trim()}>Sett</button></div>{#if typedNote}<p class="note" role="alert">{typedNote}</p>{/if}</form>
      <button class="secondary wide" disabled={run.level === 1 || busy} onclick={() => onact({type: 'weaker'})}>{run.level === 1 ? 'Motspilleren er på det letteste nivået' : `Gjør motspilleren lettere (nivå ${run.level - 1})`}</button>
      <p class="note">Nå: nivå {run.level}, {levelById(run.level).name.toLowerCase()}. {levelById(run.level).line}</p>
      <button class="secondary wide" onclick={() => { sheet = 'rules'; }}>Regler og motspiller</button>
      <button class="quiet danger wide" onclick={resign}>{sure ? 'Ja, gi opp partiet' : 'Gi opp'}</button>
    </div>
  </Sheet>
{/if}

<style>
  .sides{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin:4px 0 10px}
  .side{display:flex;align-items:center;gap:10px;min-width:0;padding:7px 11px 5px;border:1px solid var(--line);border-bottom-width:3px;border-radius:var(--r-m);background:var(--surface)}
  .side.turn{border-color:var(--accent)}
  .side i{flex:none;width:24px;height:24px;border-radius:50%!important;border:1.5px solid light-dark(#5b5040,#8f86a0)}
  .side .black{background:#1d1a22}.side .white{background:#fbf8f0}
  .side strong{display:block;font-size:15px;line-height:1.25}.side small{display:block;color:var(--muted);font-size:13px;line-height:1.3;font-variant-numeric:tabular-nums}
  .message{display:flex;align-items:center;min-height:52px;margin:10px 0 8px;font-size:15.5px;line-height:1.4}
  .message.bad{color:var(--danger)}
  .tools{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:9px}
  .tools button{min-width:0;padding:8px 2px;font-size:14.5px}
  .tools button[aria-pressed="true"]{background:var(--accent-soft)}
  .words{margin-top:12px}.words p{margin:0 0 9px;font-size:15.5px;line-height:1.45}
  .note{margin:6px 0;color:var(--muted);font-size:14px!important;line-height:1.45}
  .wide{width:100%;margin-top:9px}
  .menu{display:grid;gap:4px}
  .switch{display:flex;align-items:center;justify-content:space-between;gap:14px;min-height:56px;margin:0;padding:9px 0;border-bottom:1px solid var(--line);color:var(--ink);font-size:16px;letter-spacing:0}
  .switch strong{display:block;font-weight:600}.switch small{display:block;color:var(--muted);font-size:13px;font-weight:400;line-height:1.4}
  .switch input{width:26px;height:26px}
  .menu .danger{font-size:16px}
  form{margin:12px 0 4px}form label{font-size:14px}
  form .row{margin:0}form input{flex:1}
</style>
