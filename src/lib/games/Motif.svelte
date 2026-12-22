<script>
  // The drawing beside a game on the start page. One per game, 96 × 96.
  let {name} = $props();
</script>

<svg class="motif" viewBox="0 0 96 96" aria-hidden="true">
  {#if name === 'path'}
    <rect class="a" width="96" height="96" rx="14" /><path class="b" d="M0 66c22-12 40 2 58-6s26-6 38-2v24c0 8-6 14-14 14H14C6 96 0 90 0 82Z" /><path class="c" d="M52 60 70 28l22 32Zm18-32-7 12 5 3 3-4 5 4 2-3Z" />
    <path class="d" d="M22 84c2-14 26-12 26-26S24 46 26 32" /><circle class="e" cx="22" cy="84" r="6" /><circle class="f" cx="47" cy="59" r="6" /><path class="e" d="M25 34V10h3l16 6-16 7v11Z" />
  {/if}
</svg>

<style>
  .motif{display:block;width:96px;height:96px;border-radius:14px}
  .a{fill:light-dark(#f0dcae,#3b3222)}.b{fill:light-dark(#cfd8a2,#2f3a26)}.c{fill:light-dark(#b99c62,#6d5834)}
  .d{fill:none;stroke:light-dark(#7b4a33,#e0c9a0);stroke-width:4;stroke-linecap:round;stroke-dasharray:1 8}.e{fill:light-dark(#d4573f,#e0725a)}.f{fill:light-dark(#fff9ec,#f1e6cd);stroke:light-dark(#7b4a33,#2a2018);stroke-width:3}
  :global([data-look="boring"]) .motif :is(.a,.b){fill:var(--surface-2)}
  :global([data-look="boring"]) .motif :is(.c,.e){fill:var(--line-strong)}
  :global([data-look="boring"]) .motif .d{stroke:var(--line-strong)}
</style>
