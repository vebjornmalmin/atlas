<script>
  // The back of every card, and the silhouette of one that is missing.
  let {missing = false} = $props();
</script>

<div class="cb-wrap" class:missing>
  <div class="cb">
    <svg viewBox="0 0 100 140" aria-hidden="true">
      <rect x="7" y="7" width="86" height="126" rx="6" fill="none" stroke="var(--cb-line)" stroke-width="1.6"/>
      {#if missing}
        <path d="M37 58q0-15 14-15 13 0 13 12 0 8-8 12-6 3-6 10" fill="none" stroke="var(--cb-line)" stroke-width="5" stroke-linecap="round"/><circle cx="50" cy="90" r="3.6" fill="var(--cb-line)"/>
      {:else}
        <g fill="none" stroke="var(--cb-line)" stroke-width="1" opacity=".55">{#each [16, 24, 32, 40] as r}<circle cx="50" cy="70" {r}/>{/each}<path d="M10 70h80M50 14v112M20 28l60 84M80 28 20 112"/></g>
        <circle cx="50" cy="70" r="19" fill="var(--cb-disc)" stroke="var(--cb-ink)" stroke-width="2.4"/><path d="m50 55 10 27-10-6-10 6Z" fill="none" stroke="var(--cb-ink)" stroke-width="2.6" stroke-linejoin="round"/><path d="M50 55v21" stroke="var(--cb-ink)" stroke-width="2.2"/>
        <g fill="var(--cb-line)">{#each [[17, 17], [83, 17], [17, 123], [83, 123]] as [x, y]}<path d="M{x} {y - 5}l5 5-5 5-5-5Z"/>{/each}</g>
      {/if}
    </svg>
  </div>
</div>

<style>
  .cb-wrap{container-type:inline-size;width:100%;aspect-ratio:5/7;--cb-line:#f4d58a;--cb-disc:#f8ecd0;--cb-ink:#241f2b}
  .cb{width:100%;height:100%;border-radius:6cqw;background:linear-gradient(150deg,#2f5f8a,#24406b 60%,#1c2f55);box-shadow:0 0 0 1px #00000040,0 1.2cqw 3cqw #00000040;overflow:hidden}
  .cb svg{width:100%;height:100%}
  .missing{--cb-line:var(--line-strong)}
  .missing .cb{background:var(--surface-2);box-shadow:none;border:1.5px dashed var(--line-strong)}
  :global([data-look="fun"]) .cb-wrap:not(.missing) .cb{box-shadow:0 0 0 max(1.5px,.9cqw) #1f1a2b,1.6cqw 1.6cqw 0 max(1.5px,.9cqw) #1f1a2b}
  :global([data-look="boring"]) .cb{background:#e4e4e4;border:1px solid #777}
  :global([data-look="boring"]) .cb-wrap{--cb-line:#8c8c8c;--cb-disc:#fff;--cb-ink:#333}
</style>
