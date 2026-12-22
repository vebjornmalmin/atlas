<script>
  // After a game: the result, whose the points are, and the game move by move with the places where it turned.
  import {onMount, untrack} from 'svelte';
  import Board from './Board.svelte';
  import {BLACK, PASS, nameOf, score} from './rules.js';
  import {statesOf, winKey} from './game.js';
  import {COLOR, countLines, many, points, resultText} from './words.js';
  let {result, fresh = false, reward = null, rewardNote = '', suggested = 1, progress = null, failed = false, busy = false, onretry, onagain, ondone} = $props();
  let states = $derived(statesOf(result)), end = $derived(states.length - 1);
  let at = $state(untrack(() => statesOf(result).length - 1)), area = $state(true);
  let now = $derived(states[at]), counted = $derived(result.how === 'count' ? score(now.stones, result.size, {dead: result.dead, komi: result.komi}) : null), final = $derived(at === end);
  let owner = $derived(final && area && counted ? counted.owner : null);
  let review = $derived(result.review), side = $derived(result.you === BLACK ? 1 : -1);
  let turn = $derived(review?.turns.find(item => item.at === at + 1) || null);
  const who = color => color === result.you ? 'Du' : 'Motspilleren';
  const colorAt = n => states[n - 1].toMove;
  let said = $derived(at === 0 ? 'Før første trekk.' : `Trekk ${at}: ${who(colorAt(at))} ${now.last === PASS ? 'passet' : `spilte ${nameOf(now.last, result.size)}`}${now.taken.length ? ` og fanget ${many(now.taken.length, 'stein', 'steiner')}` : ''}.`);
  // The curve: the expected lead for the learner, cut off where it no longer says anything.
  const WIDE = 340, HIGH = 84;
  let most = $derived(result.size === 9 ? 25 : 40), lead = $derived(review ? review.lead.map(value => value * side) : []);
  const px = n => lead.length > 1 ? n / (lead.length - 1) * WIDE : 0, py = value => HIGH / 2 - Math.max(-1, Math.min(1, value / most)) * (HIGH / 2 - 4);
  let curve = $derived(lead.map((value, n) => `${n ? 'L' : 'M'}${px(n).toFixed(1)} ${py(value).toFixed(1)}`).join(''));
  const leadText = value => Math.abs(value) < 1.5 ? 'Omtrent jevnt' : `${value > 0 ? 'Du' : 'Motspilleren'} leder med rundt ${Math.round(Math.abs(value))}`;
  let heading;
  onMount(() => { window.scrollTo({top: 0, behavior: 'instant'}); heading?.focus({preventScroll: true}); });
  const go = n => { at = Math.max(0, Math.min(end, n)); };
  function jump(n) { go(n); document.querySelector('.after .go-board')?.scrollIntoView({block: 'center', behavior: 'instant'}); }
</script>

<div class="session-view after">
  <header><p class="eyebrow">Go · {result.size}×{result.size} · nivå {result.level}</p><h1 tabindex="-1" bind:this={heading}>{resultText(result).replace(/\.$/, '')}</h1>{#if !result.agreed}<p class="sub">Motspilleren var ikke enig i tellingen, så partiet regnes ikke som seier.</p>{/if}</header>
  {#if fresh}{#if !rewardNote && result.status === 'won'}{@render reward?.(winKey(result))}{/if}{#if rewardNote}<p class="s-meta waits">{rewardNote}</p>{/if}{/if}
  <Board size={result.size} stones={now.stones} last={now.last !== null && now.last >= 0 ? now.last : null} dead={owner ? result.dead : []} {owner} ring={turn && turn.better >= 0 ? turn.better : null} label="Brettet i det viste trekket" />
  <div class="steps"><button class="secondary" aria-label="Forrige trekk" disabled={at === 0} onclick={() => go(at - 1)}>‹</button><input type="range" min="0" max={end} bind:value={at} aria-label="Trekk" aria-valuetext={said} /><button class="secondary" aria-label="Neste trekk" disabled={final} onclick={() => go(at + 1)}>›</button></div>
  <p class="said" aria-live="polite">{said}{turn ? ` I neste trekk ble det spilt ${nameOf(result.moves[at], result.size)}. ${turn.better >= 0 ? `Ringen viser ${nameOf(turn.better, result.size)}, som så bedre ut.` : 'Å passe så bedre ut.'}` : ''}</p>
  {#if final && counted}
    <table><thead><tr><th scope="col"><span class="sr-only">Farge</span></th><th scope="col">Steiner</th><th scope="col">Område</th><th scope="col">Komi</th><th scope="col">Sum</th></tr></thead><tbody>{#each countLines(counted) as line (line.color)}<tr><th scope="row">{COLOR[line.color]}</th><td>{line.stones}</td><td>{line.area}</td><td>{line.komi ? String(line.komi).replace('.', ',') : '–'}</td><td><strong>{String(line.total).replace('.', ',')}</strong></td></tr>{/each}</tbody></table>
    <button class="quiet" aria-pressed={area} onclick={() => { area = !area; }}>{area ? 'Skjul områdene' : 'Vis områdene'}</button>
  {/if}

  <h2 class="s-label">Slik gikk partiet</h2>
  {#if review}
    <button class="curve" aria-label="Kurve over ledelsen. Trykk for å gå til et trekk." onclick={event => { const box = event.currentTarget.getBoundingClientRect(); if (event.detail) go(Math.round((event.clientX - box.left) / box.width * end)); }}>
      <svg viewBox="0 0 {WIDE} {HIGH}" preserveAspectRatio="none" aria-hidden="true"><path class="zero" d="M0 {HIGH / 2}H{WIDE}" /><path class="line" d={curve} /><path class="here" d="M{px(at)} 0V{HIGH}" /></svg><span class="top" aria-hidden="true">du leder</span><span class="low" aria-hidden="true">motspilleren leder</span></button>
    <p class="s-meta">{leadText(lead[at])}{Math.abs(lead[at]) < 1.5 ? '' : ' poeng'} etter trekk {at}. Det er et anslag og kan ta feil.</p>
    {#if review.turns.length}<h3>Her snudde det</h3><ul class="turns">{#each review.turns as item (item.at)}{@const color = colorAt(item.at)}<li><button onclick={() => jump(item.at - 1)}><strong>Trekk {item.at}: {color === result.you ? 'du' : 'motspilleren'} {result.moves[item.at - 1] === PASS ? 'passet' : `spilte ${nameOf(result.moves[item.at - 1], result.size)}`}</strong><small>Kostet rundt {item.points} poeng. {item.better >= 0 ? `${nameOf(item.better, result.size)} så bedre ut.` : 'Å passe så bedre ut.'}</small></button></li>{/each}</ul>
    {:else}<p>Ingen enkelttrekk skilte seg ut som avgjørende.</p>{/if}
  {:else if failed}<p>Gjennomgangen kunne ikke lages.</p><button class="secondary" onclick={onretry}>Prøv igjen</button>
  {:else}<p class="s-meta" aria-busy="true">Ser gjennom partiet … {progress ? `${Math.round(progress.done / progress.total * 100)} %` : ''}</p>{/if}

  <div class="s-end-actions">
    {#if fresh}<button class="primary" disabled={busy} onclick={onagain}>Nytt parti</button><p class="s-meta mid">Atlas foreslår nivå {suggested} neste gang.</p>{/if}
    <button class={fresh ? 'quiet' : 'secondary'} disabled={busy} onclick={ondone}>{fresh ? 'Ferdig for nå' : 'Tilbake'}</button>
  </div>
</div>

<style>
  header{margin:0 0 12px;padding:10px 46px 0 0}header h1:focus{outline:none}
  .sub{margin:6px 0 0;font-size:16px}
  .waits{margin:0 0 14px;font-size:14px}
  .steps{display:grid;grid-template-columns:52px 1fr 52px;gap:12px;align-items:center;margin:12px 0 0}
  .steps button{min-width:0;padding:0;font-size:24px;line-height:1}
  .said{min-height:46px;margin:8px 0;font-size:15px;line-height:1.45}
  table{width:100%;margin:4px 0 2px;border-collapse:collapse;font-size:15px;font-variant-numeric:tabular-nums}
  th,td{padding:8px 6px;border-bottom:1px solid var(--line);text-align:right}th:first-child{text-align:left}thead th{color:var(--muted);font-size:13px;font-weight:500}
  .s-label{margin-top:24px}
  .curve{position:relative;display:block;width:100%;height:96px;padding:0;border:1px solid var(--line-strong);background:var(--surface);overflow:hidden}
  .curve svg{width:100%;height:100%}
  .curve path{fill:none;vector-effect:non-scaling-stroke}.zero{stroke:var(--line-strong);stroke-width:1}.line{stroke:var(--accent);stroke-width:2.2;stroke-linejoin:round}.here{stroke:var(--ink);stroke-width:1.2}
  .curve span{position:absolute;left:8px;color:var(--muted);font-size:12px;font-weight:500}.top{top:3px}.low{bottom:3px}
  h3{margin:14px 0 4px;font-size:15.5px}
  .turns{margin:0;padding:0;list-style:none;border-top:1px solid var(--line)}
  .turns button{display:block;width:100%;min-height:56px;padding:9px 2px;border:0;border-bottom:1px solid var(--line);border-radius:0;background:none;box-shadow:none;color:var(--ink);text-align:left}
  .turns strong{display:block;font-size:15.5px}.turns small{display:block;color:var(--muted);font-size:14px;font-weight:400}
  .s-end-actions{display:grid;gap:8px;margin-top:22px}.mid{margin:0;text-align:center}
</style>
