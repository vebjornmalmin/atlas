<script>
  // One thing with its whole rule. As a button when it can be chosen.
  import {itemById} from './items.js';
  import {ITEM_ICONS} from './item-icons.js';
  let {id, chosen = null, side = '', disabled = false, onclick = null, children = null} = $props();
  let item = $derived(itemById(id));
</script>

{#snippet inside()}
  <span class="pic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d={ITEM_ICONS[id]} /></svg></span>
  <span class="words"><strong>{item.name}</strong><span>{item.text}</span></span>
  {#if side}<span class="side">{side}</span>{/if}
{/snippet}
{#if onclick}<button class="item" class:chosen aria-pressed={chosen === null ? undefined : chosen} {disabled} {onclick}>{@render inside()}</button>
{:else}<div class="item still">{@render inside()}{@render children?.()}</div>{/if}

<style>
  .item{display:flex;align-items:center;gap:12px;width:100%;min-height:64px;margin:0;padding:10px 12px;border:1px solid var(--line-strong);border-radius:var(--r-m);background:var(--surface);color:var(--ink);text-align:left;font-weight:400}
  .still{border:0;border-bottom:1px solid var(--line);border-radius:0;background:transparent;padding:10px 0}
  .pic{flex:none;display:grid;place-items:center;width:42px;height:42px;border-radius:11px;background:var(--accent-soft);color:var(--ink)}
  .pic svg{width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
  .words{flex:1;min-width:0}
  .words strong{display:block;font-size:16px;line-height:1.3}
  .words span{display:block;font-size:14px;line-height:1.4;color:var(--muted)}
  .side{flex:none;font-size:14px;font-weight:700;white-space:nowrap}
  .chosen{border-color:var(--accent);background:var(--accent-soft)}
  .chosen .words span{color:var(--ink)}
  .item:disabled{opacity:.6}
  :global([data-look="fun"]) .item:not(.still){border:2px solid var(--edge)}
  :global([data-look="fun"]) .item .pic{border:2px solid var(--edge);background:var(--hl)}
  :global([data-look="fun"]) .item.chosen{background:var(--yellow);color:var(--bar-ink);box-shadow:inset 2px 2px 0 rgb(31 26 43 / .22)}
  :global([data-look="fun"]) .item.chosen .words span{color:var(--bar-ink)}
  :global([data-look="fun"]) .item.chosen .pic{background:#fbf6ec;color:var(--bar-ink)}
  :global([data-look="boring"]) .item.chosen{outline:2px solid var(--ink)}
</style>
