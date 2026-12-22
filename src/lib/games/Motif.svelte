<script>
  // The drawing beside a game on the start page. One per game, 96 × 96.
  let {name} = $props();
</script>

<svg class="motif" viewBox="0 0 96 96" aria-hidden="true">
  {#if name === 'path'}
    <rect class="a" width="96" height="96" rx="14" /><path class="b" d="M0 66c22-12 40 2 58-6s26-6 38-2v24c0 8-6 14-14 14H14C6 96 0 90 0 82Z" /><path class="c" d="M52 60 70 28l22 32Zm18-32-7 12 5 3 3-4 5 4 2-3Z" />
    <path class="d" d="M22 84c2-14 26-12 26-26S24 46 26 32" /><circle class="e" cx="22" cy="84" r="6" /><circle class="f" cx="47" cy="59" r="6" /><path class="e" d="M25 34V10h3l16 6-16 7v11Z" />
  {:else if name === 'globe'}
    <rect class="s" width="96" height="96" rx="14" /><circle class="w" cx="48" cy="50" r="34" /><path class="l" d="M30 24c8-4 18-5 24-3l4 7-7 5 2 7-9 3-4 8-9-2-9 3c0-11 3-20 8-28Zm26 26 12-5 11 4c0 12-5 21-13 27l-6-6 1-9-7-4Zm-32 8 9 3 6 9-3 9c-8-4-14-12-16-19Z" />
    <path class="g" d="M14 50h68M48 16c-22 20-22 48 0 68 22-20 22-48 0-68Z" /><path class="e" d="M42 13a13 13 0 0 1 26 0c0 9-13 21-13 21S42 22 42 13Z" /><path class="p" d="M49 9.5c2.4-1 4.200-.8 6 .4 1.800-1.200 3.600-1.400 6-.4v7.500c-2.400-.9-4.200-.7-6 .5-1.800-1.200-3.600-1.400-6-.5Z" />
  {:else if name === 'stones'}
    <rect class="wood" width="96" height="96" rx="14" /><path class="grid" d="M14 0V96M37 0V96M60 0V96M83 0V96M0 14H96M0 37H96M0 60H96M0 83H96" />
    <g class="ink"><circle cx="37" cy="37" r="10.5" /><circle cx="60" cy="60" r="10.5" /><circle cx="37" cy="60" r="10.5" /><circle cx="83" cy="37" r="10.5" /></g><g class="chalk"><circle cx="60" cy="37" r="10.5" /><circle cx="60" cy="14" r="10.5" /><circle cx="37" cy="83" r="10.5" /></g>
  {:else if name === 'riddle'}
    <rect class="a" width="96" height="96" rx="14" /><path class="b" d="M0 70c20-8 34 2 54-3s28-6 42-3v18c0 8-6 14-14 14H14C6 96 0 90 0 82Z" />
    <circle class="f" cx="48" cy="44" r="29" /><path class="q" d="M38.500 38.500c0-6.500 4-10.500 9.800-10.500s9.900 3.700 9.900 9c0 7.600-9.700 7.400-9.700 15" /><circle class="e" cx="48.500" cy="61" r="3.600" />
    <path class="h" d="M13 22h9m-9 9h5m56-9h9m-5 9h5" />
  {/if}
</svg>

<style>
  .motif{display:block;width:96px;height:96px;border-radius:14px}
  .a{fill:light-dark(#f0dcae,#3b3222)}.b{fill:light-dark(#cfd8a2,#2f3a26)}.c{fill:light-dark(#b99c62,#6d5834)}
  .d{fill:none;stroke:light-dark(#7b4a33,#e0c9a0);stroke-width:4;stroke-linecap:round;stroke-dasharray:1 8}.e{fill:light-dark(#d4573f,#e0725a)}.f{fill:light-dark(#fff9ec,#f1e6cd);stroke:light-dark(#7b4a33,#2a2018);stroke-width:3}
  .s{fill:light-dark(#dfe9e4,#1d2a2e)}.w{fill:light-dark(#a9cdd8,#2a4854)}.l{fill:light-dark(#e6cf8f,#7c6a3a)}.g{fill:none;stroke:light-dark(#4b6b73,#8fb0b9);stroke-width:1.4;opacity:.7}.p{fill:light-dark(#fff9ec,#f1e6cd)}
  :global([data-look="boring"]) .motif :is(.s,.w){fill:var(--surface-2)}
  :global([data-look="boring"]) .motif .l{fill:var(--line)}
  :global([data-look="boring"]) .motif .g{stroke:var(--line-strong)}
  .wood{fill:light-dark(#f2c572,#8a6636)}.grid{fill:none;stroke:light-dark(#6b4f28,#2c1f0e);stroke-width:1.6}.ink{fill:#1d1a22}.chalk{fill:#fbf8f0;stroke:light-dark(#6f6450,#2a241c);stroke-width:1.4}
  :global([data-look="boring"]) .motif .wood{fill:var(--surface-2)}
  .q{fill:none;stroke:light-dark(#d4573f,#c4523c);stroke-width:6;stroke-linecap:round;stroke-linejoin:round}.h{fill:none;stroke:light-dark(#b99c62,#8a7146);stroke-width:4;stroke-linecap:round}
  :global([data-look="boring"]) .motif :is(.q,.h){stroke:var(--line-strong)}
  :global([data-look="boring"]) .motif :is(.a,.b){fill:var(--surface-2)}
  :global([data-look="boring"]) .motif :is(.c,.e){fill:var(--line-strong)}
  :global([data-look="boring"]) .motif .d{stroke:var(--line-strong)}
</style>
