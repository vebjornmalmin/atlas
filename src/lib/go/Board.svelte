<script>
  // The board. It draws a position and everything that can lie on top of it, and tells where the finger points.
  //   Touching shows a crosshair and, on the large board, an enlarged piece beside the finger. Lifting it chooses the
  //   point: `onpick(point)`. While the finger moves, `onaim(point)` follows it.
  // Over the drawing lies one button per point, so a screen reader can feel its way over the board and choose by touch.
  import {BLACK, WHITE, columnName, starPoints} from './rules.js';
  import {pointLabel} from './words.js';
  let {size = 9, stones, last = null, preview = null, color = BLACK, wrong = false, free = [], atari = [], marked = [], dead = [], owner = null, letters = [], ring = null, label = 'Brettet', disabled = false, loupe = false, onpick = null, onaim = null} = $props();
  const id = $props.id();
  let wrap, aim = $state(null), touched = 0;
  const L = 9.5, R = 6; // room for the coordinates on the left and below
  let W = $derived((size - 1) * 10 + L + R), lines = $derived(Array.from({length: size}, (_, i) => i)), gone = $derived(new Set(dead));
  const x = p => L + p % size * 10, y = p => R + Math.floor(p / size) * 10;
  let grid = $derived(lines.map(i => `M${L} ${R + i * 10}H${L + (size - 1) * 10}M${L + i * 10} ${R}V${R + (size - 1) * 10}`).join(''));
  let cross = $derived(aim ?? (preview !== null && preview >= 0 ? preview : null));
  // The enlarged piece sits in the upper corner away from the finger.
  let side = $derived(aim !== null && aim % size < size / 2 ? 'right' : 'left');

  function pointAt(event) {
    const box = wrap.getBoundingClientRect(), unit = box.width / W;
    const cx = Math.round(((event.clientX - box.left) / unit - L) / 10), cy = Math.round(((event.clientY - box.top) / unit - R) / 10);
    return cx < 0 || cy < 0 || cx >= size || cy >= size ? null : cy * size + cx;
  }
  const show = p => { if (p !== aim) { aim = p; onaim?.(p); } };
  function down(event) { if (disabled || !onpick || !event.isPrimary) return; try { wrap.setPointerCapture(event.pointerId); } catch { /* The finger is followed as long as it stays on the board. */ } show(pointAt(event)); }
  function moving(event) { if (aim !== null || event.buttons) if (!disabled && onpick && event.isPrimary && event.buttons) show(pointAt(event)); }
  function up(event) { if (!event.isPrimary) return; touched = event.timeStamp; const p = aim; aim = null; onaim?.(null); if (!disabled && onpick && p !== null) onpick(p); }
  function cancel() { aim = null; onaim?.(null); }
  // A tap has already chosen the point when the click comes. A screen reader only sends the click.
  function click(event, p) { if (event.timeStamp - touched < 700 || disabled) return; onpick?.(p); }
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="go-board" class:big={size > 9} bind:this={wrap} onpointerdown={down} onpointermove={moving} onpointerup={up} onpointercancel={cancel}>
  <svg viewBox="0 0 {W} {W}" aria-hidden="true">
    <g id="{id}-all">
      <rect class="wood" width={W} height={W} rx="2.5" />
      <path class="lines" d={grid} />
      {#each starPoints(size) as p}<circle class="star" cx={x(p)} cy={y(p)} r=".95" />{/each}
      {#each lines as i}<text class="name" x={L + i * 10} y={W - 1}>{columnName(i)}</text><text class="name" x="2.4" y={R + i * 10 + 1.2}>{size - i}</text>{/each}
      {#if cross !== null}<path class="cross" class:wrong d="M{L} {y(cross)}H{L + (size - 1) * 10}M{x(cross)} {R}V{R + (size - 1) * 10}" />{/if}
      {#each stones as c, p (p)}
        {#if c}<g class="stone" class:black={c === BLACK} class:white={c === WHITE} class:dead={gone.has(p)} class:new={p === last}><circle class="body" cx={x(p)} cy={y(p)} r="4.6" /><path class="light" d="M{x(p) - 2.6} {y(p) - 1.1}a2.9 2.9 0 0 1 2.2-1.9" /></g>{/if}
      {/each}
      {#if owner}{#each owner as c, p (p)}{#if c && !stones[p]}<rect class="area" class:black={c === BLACK} class:white={c === WHITE} x={x(p) - 1.7} y={y(p) - 1.7} width="3.4" height="3.4" rx=".6" />{/if}{/each}{/if}
      {#each dead as p (p)}<path class="gone" class:on-black={stones[p] === BLACK} d="M{x(p) - 2.6} {y(p) - 2.6}l5.2 5.2m0-5.2l-5.2 5.2" />{/each}
      {#each marked as p (p)}<path class="mark" class:on-black={stones[p] === BLACK} d="M{x(p)} {y(p) - 2.4}l2.2 3.8h-4.4Z" />{/each}
      {#each atari as p (p)}<circle class="atari" cx={x(p)} cy={y(p)} r="4.9" />{/each}
      {#each free as p (p)}<circle class="free" cx={x(p)} cy={y(p)} r="1.7" />{/each}
      {#if last !== null && last >= 0 && stones[last] && !gone.has(last)}<circle class="last" class:on-black={stones[last] === BLACK} cx={x(last)} cy={y(last)} r="1.7" />{/if}
      {#each letters as item (item.point)}<circle class="tag" cx={x(item.point)} cy={y(item.point)} r="3.4" /><text class="letter" x={x(item.point)} y={y(item.point) + 1.7}>{item.text}</text>{/each}
      {#if ring !== null && ring >= 0}<circle class="ring" cx={x(ring)} cy={y(ring)} r="4.2" />{/if}
      {#if cross !== null && !stones[cross]}<g class="stone ghost" class:wrong class:black={color === BLACK} class:white={color === WHITE}><circle class="body" cx={x(cross)} cy={y(cross)} r="4.6" /></g>{/if}
    </g>
  </svg>
  {#if loupe && aim !== null}<svg class="loupe {side}" viewBox="{x(aim) - 19} {y(aim) - 19} 38 38" aria-hidden="true"><rect class="wood" x={x(aim) - 19} y={y(aim) - 19} width="38" height="38" /><use href="#{id}-all" /></svg>{/if}
  <div class="points" role="group" aria-label={label} style="--n:{size};--w:{W};--l:{L};--r:{R}">
    {#each stones as _, p (p)}<button type="button" aria-label={pointLabel(stones, size, p, {last, chosen: preview, dead: gone, owner})} tabindex="-1" {disabled} onclick={event => click(event, p)}></button>{/each}
  </div>
</div>

<style>
  .go-board{--wood:light-dark(#e6bf78,#8d6a3a);--ink-line:light-dark(#5b4322,#2a1d0c);--b:#1d1a22;--w:#fbf8f0;--b-edge:light-dark(#000,#000);--w-edge:light-dark(#6f6450,#2a241c);--mark:light-dark(#c2331f,#ff8a70);--soft:light-dark(#1666a5,#8fd0ff);
    position:relative;width:100%;aspect-ratio:1;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
  .go-board>svg:first-child{width:100%;height:100%;border-radius:var(--r-m)}
  .wood{fill:var(--wood)}
  .lines{fill:none;stroke:var(--ink-line);stroke-width:.42;stroke-linecap:square}
  .star{fill:var(--ink-line)}
  .name{fill:var(--ink-line);font:600 3.5px var(--sans);text-anchor:middle}
  .black .body{fill:var(--b);stroke:var(--b-edge);stroke-width:.3}
  .white .body{fill:var(--w);stroke:var(--w-edge);stroke-width:.45}
  .light{fill:none;stroke:#fff;stroke-width:.7;stroke-linecap:round;opacity:.38}.white .light{opacity:0}
  .ghost{opacity:.72}.ghost.wrong{opacity:.35}
  .cross{fill:none;stroke:var(--soft);stroke-width:1}.cross.wrong{stroke:var(--mark)}
  .dead{opacity:.42}
  .area.black{fill:var(--b)}.area.white{fill:var(--w);stroke:var(--w-edge);stroke-width:.4}
  .gone{fill:none;stroke:var(--b);stroke-width:1;stroke-linecap:round}.gone.on-black{stroke:var(--w)}
  .mark{fill:none;stroke:var(--b);stroke-width:.9;stroke-linejoin:round}.mark.on-black{stroke:var(--w)}
  .atari{fill:none;stroke:var(--mark);stroke-width:1.1}
  .free{fill:var(--soft);stroke:var(--w);stroke-width:.4}
  .last{fill:none;stroke:var(--b);stroke-width:.9}.last.on-black{stroke:var(--w)}
  .ring{fill:none;stroke:var(--soft);stroke-width:1.3}
  .tag{fill:var(--wood)}.letter{fill:var(--mark);font:750 5px var(--sans);text-anchor:middle}
  .loupe{position:absolute;z-index:3;top:-34px;width:136px;height:136px;border-radius:50%!important;border:3px solid var(--ink);background:var(--wood);pointer-events:none;overflow:hidden;box-shadow:0 6px 18px #0005}
  .loupe.right{right:-6px}.loupe.left{left:-6px}
  /* One button per point, exactly over it. */
  .points{position:absolute;left:calc((var(--l) - 5) / var(--w) * 100%);top:calc((var(--r) - 5) / var(--w) * 100%);width:calc(var(--n) * 10 / var(--w) * 100%);height:calc(var(--n) * 10 / var(--w) * 100%);display:grid;grid-template-columns:repeat(var(--n),1fr);grid-template-rows:repeat(var(--n),1fr)}
  .points button{min-height:0;padding:0;border:0;border-radius:0;background:none;box-shadow:none;opacity:1;touch-action:none}
  .points button:active:not(:disabled){transform:none}
  :global([data-look="fun"]) .go-board>svg:first-child{border:2px solid var(--edge);box-shadow:var(--shadow)}
  :global([data-look="fun"]) .go-board{--wood:light-dark(#f2c572,#9a7340)}
  :global([data-look="fun"]) .points button{border:0;box-shadow:none;background:none}
  :global([data-look="boring"]) .go-board{--wood:light-dark(#f4f4f4,#3a3a3c);--ink-line:light-dark(#777,#9a9a9e);--w-edge:light-dark(#555,#111)}
  :global([data-look="boring"]) .light{display:none}
  :global([data-look="boring"]) .go-board>svg:first-child{border-radius:0}:global([data-look="boring"]) .wood{rx:0}
  @media(prefers-reduced-motion:no-preference){:global([data-look="fun"]) .new .body,:global([data-look="normal"]) .new .body{animation:down .16s ease-out;transform-box:fill-box;transform-origin:center}@keyframes down{from{transform:scale(1.18);opacity:.5}}}
</style>
