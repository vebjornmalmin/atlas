<script>
  // A sheet over a game: the bag, the rules, a place. Closes with the button, with Escape and by tapping beside it.
  import {onMount} from 'svelte';
  let {title, onclose, children} = $props();
  let dialog, heading;
  onMount(() => { const before = document.activeElement; dialog.showModal(); heading.focus({preventScroll: true}); return () => before?.focus?.({preventScroll: true}); });
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog class="sheet" bind:this={dialog} aria-labelledby="sheet-title" oncancel={event => { event.preventDefault(); onclose(); }} onclick={event => { if (event.target === dialog) onclose(); }}>
  <div class="inner">
    <div class="top"><h2 id="sheet-title" tabindex="-1" bind:this={heading}>{title}</h2><button class="secondary sm" onclick={onclose}>Lukk</button></div>
    {@render children?.()}
  </div>
</dialog>

<style>
  .sheet{width:100%;max-width:480px;max-height:calc(100dvh - env(safe-area-inset-top) - 40px);margin:auto auto 0;padding:0;border-radius:16px 16px 0 0;border-bottom:0;overflow-y:auto;overscroll-behavior:contain}
  .inner{padding:14px 18px calc(22px + env(safe-area-inset-bottom))}
  .top{position:sticky;top:0;z-index:1;display:flex;align-items:center;justify-content:space-between;gap:12px;margin:-14px -18px 8px;padding:12px 18px;background:var(--surface);border-bottom:1px solid var(--line)}
  .top h2{margin:0;outline:none}
  :global([data-look="fun"]) .sheet{border-radius:16px 16px 0 0;box-shadow:none}
  @media(prefers-reduced-motion:no-preference){.sheet{animation:g-up .24s ease-out}@keyframes g-up{from{transform:translateY(40px);opacity:0}}}
</style>
