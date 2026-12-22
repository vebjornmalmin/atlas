<script>
  // The small line on I dag while today's riddle is waiting.
  import {setView} from './engine.js';
  import {todayLine} from './status.js';
  let {status, onopen} = $props();
  let line = $derived(todayLine(status));
</script>

{#if line}<button class="gate-line" onclick={() => { setView(sessionStorage, 'today'); onopen(); }}><span class="mark" aria-hidden="true">?</span><span class="words"><strong>{line.title}</strong><small>{line.text}</small></span><svg class="s-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9.500 6 6 6-6 6"/></svg></button>{/if}

<style>
  .gate-line{display:flex;align-items:center;gap:12px;width:100%;min-height:56px;margin:14px 0 20px;padding:9px 12px;border:1px solid var(--line-strong);border-radius:var(--r-m);background:var(--surface);color:var(--ink);text-align:left;font-weight:400}
  .mark{flex:none;display:grid;place-items:center;width:32px;height:32px;border-radius:50%;background:var(--accent-soft);color:var(--accent);font-size:18px;font-weight:750}
  .words{flex:1;min-width:0}
  strong{display:block;font-size:16px;line-height:1.3}
  small{display:block;color:var(--muted);font-size:13.5px;line-height:1.35}
  .s-chev{flex:none;width:18px;height:18px;color:var(--muted)}
  :global([data-look="fun"]) .gate-line{border:2px solid var(--edge)}
  :global([data-look="fun"]) .mark{border:2px solid var(--edge);border-radius:8px;background:var(--hl);color:var(--ink)}
  :global([data-look="boring"]) .mark{border-radius:0;background:var(--surface-2);color:var(--ink);font-weight:400}
</style>
