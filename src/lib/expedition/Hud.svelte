<script>
  // What the traveller has: provisions, coins and the bag. A change slides past the number, so a loss is seen without being loud.
  import {untrack} from 'svelte';
  import {BAG} from './items.js';
  import {BAG_ICON, COIN, FOOD} from './icons.js';
  import {maxFood} from './engine.js';
  let {run, onbag} = $props();
  let most = $derived(maxFood(run));
  let before = untrack(() => ({food: run.food, coins: run.coins}));
  let changes = $state([]);
  let count = 0;
  $effect(() => {
    const now = {food: run.food, coins: run.coins};
    for (const key of ['food', 'coins']) if (now[key] !== before[key]) { const id = ++count; untrack(() => changes.push({id, key, by: now[key] - before[key]})); setTimeout(() => { changes = changes.filter(change => change.id !== id); }, 1400); }
    before = now;
  });
  const signed = value => value > 0 ? `+${value}` : `−${-value}`;
</script>

{#snippet floating(key)}{#each changes.filter(change => change.key === key) as change (change.id)}<span class="float" class:down={change.by < 0} aria-hidden="true">{signed(change.by)}</span>{/each}{/snippet}
<div class="hud">
  <div class="food" class:low={run.food <= 3} role="meter" aria-label="Proviant" aria-valuemin="0" aria-valuemax={most} aria-valuenow={run.food} aria-valuetext={`${run.food} av ${most}`}>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d={FOOD} /></svg>
    <span class="pips" aria-hidden="true">{#each Array(most) as _, i}<i class:on={i < run.food}></i>{/each}</span>
    <strong aria-hidden="true">{run.food}</strong>{@render floating('food')}
  </div>
  <div class="coins" role="img" aria-label={`${run.coins} mynter`}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={COIN} /></svg><strong aria-hidden="true">{run.coins}</strong>{@render floating('coins')}</div>
  <button class="bag" onclick={onbag} aria-label={`Sekken, ${run.items.length} av ${BAG} gjenstander`}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={BAG_ICON} /></svg><strong aria-hidden="true">{run.items.length}/{BAG}</strong></button>
</div>

<style>
  .hud{display:flex;align-items:center;gap:14px;min-height:48px;margin:0 0 12px}
  .hud svg{flex:none;width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
  .food,.coins{position:relative;display:flex;align-items:center;gap:7px}
  .food{flex:1;min-width:0}
  .hud strong{font-variant-numeric:tabular-nums;font-size:16px;font-weight:700;line-height:1}
  .pips{display:flex;flex:1;gap:2px;min-width:0;max-width:170px}
  .pips i{flex:1;height:12px;border-radius:2px;background:var(--line);transition:background .3s}
  .pips .on{background:var(--accent)}
  .low .pips .on{background:var(--warm)}
  .bag{display:flex;align-items:center;gap:6px;min-width:44px;min-height:44px;padding:4px 10px;border:1px solid var(--line-strong);border-radius:var(--r-m);background:var(--surface);color:var(--ink)}
  .float{position:absolute;right:0;bottom:100%;margin-bottom:-6px;padding:1px 7px;border-radius:8px;background:var(--ink);color:var(--bg);font-size:14px;font-weight:700}
  :global([data-look="fun"]) .hud .pips i{border:1.5px solid var(--edge);border-radius:3px;background:var(--track)}
  :global([data-look="fun"]) .hud .pips .on{background:var(--orange)}
  :global([data-look="fun"]) .hud .low .pips .on{background:var(--red)}
  :global([data-look="fun"]) .hud .bag{border:2px solid var(--edge)}
  @media(prefers-reduced-motion:no-preference){.float{animation:h-float 1.3s ease-out both}@keyframes h-float{0%{opacity:0;transform:translateY(12px)}18%,70%{opacity:1;transform:none}100%{opacity:0;transform:translateY(-10px)}}}
</style>
