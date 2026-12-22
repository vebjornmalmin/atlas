<script>
  // A small picture above a stop: a camp at night, a market, a find, something on the road, a guardian at a gate.
  // `by` is how the route is travelled: the guardian stands at a gate, on a quay or on the Moon.
  let {kind, by = 'camel'} = $props();
  let space = $derived(by === 'rocket');
</script>

<svg class="scene" class:space data-kind={kind} viewBox="0 0 360 130" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <rect class="sky" width="360" height="130" />
  {#if space && kind !== 'rest'}{#each [[30, 20], [84, 38], [128, 14], [206, 26], [262, 12], [330, 34], [300, 58], [58, 62]] as [x, y]}<circle class="light" cx={x} cy={y} r="1.3" />{/each}{/if}
  {#if kind === 'rest'}
    {#each [[40, 24], [92, 44], [150, 18], [214, 38], [268, 20], [322, 46], [186, 58]] as [x, y], i}<circle class="star" style:--d="{i * .4}s" cx={x} cy={y} r="1.8" />{/each}
    <circle class="moon" cx="300" cy="34" r="15" /><path class="far" d="M0 100C60 78 110 96 170 86s120-14 190 6v38H0Z" /><path class="ground" d="M0 112c90-10 240-10 360 0v18H0Z" />
    <path class="cloth" d="M66 112 108 56l42 56Z" /><path class="dark" d="m96 112 12-34 12 34Z" />
    <path class="wood" d="m196 112 34-9 1 5-34 9Zm34 0-34-9-1 5 34 9Z" /><path class="flame" d="M213 106c-13 0-15-13-8-22 2 5 4 5 5 0 1-7 5-10 7-16 3 9 11 14 11 25 0 8-6 13-15 13Z" /><path class="flame2" d="M214 106c-7 0-8-7-4-12 2 3 4 0 5-6 3 5 6 8 6 12 0 4-3 6-7 6Z" />
  {:else if kind === 'market'}
    <path class="far" d="M0 92C70 80 120 92 190 84s110-6 170 2v44H0Z" /><path class="ground" d="M0 110h360v20H0Z" />
    {#each [[34, 'cloth'], [136, 'cloth2'], [238, 'cloth']] as [x, tone], i}
      <path class="wood" d="M{x + 4} 58h4v56h-4Zm76 0h4v56h-4Z" /><path class="wood" d="M{x} 92h88v22h-88Z" /><path class={tone} d="M{x - 4} 58 {x + 8} 34h72l12 24c0 8-12 8-12 0 0 8-12 8-12 0 0 8-12 8-12 0 0 8-12 8-12 0 0 8-12 8-12 0 0 8-12 8-12 0 0 8-12 8-12 0 0 8-12 8-12 0Z" />
      {#each [0, 1, 2, 3] as item}<circle class={(item + i) % 2 ? 'gold' : 'light'} cx={x + 16 + item * 18} cy="86" r="7" />{/each}
    {/each}
  {:else if kind === 'find'}
    <path class="far" d="M0 96C80 70 130 96 200 82s110-4 160 4v44H0Z" /><path class="ground" d="M0 112c120-12 240-12 360 0v18H0Z" />
    <path class="shine" d="M180 84 60 0h60Zm0 0L148 0h64Zm0 0L240 0h60Z" /><path class="wood" d="M138 84h84v32h-84Z" /><path class="cloth" d="M138 84c0-26 14-32 42-32s42 6 42 32Z" /><path class="gold" d="M172 78h16v18h-16Z" />
    {#each [[118, 60], [246, 54], [228, 30], [136, 34]] as [x, y], i}<path class="spark" style:--d="{i * .35}s" d="M{x} {y - 8}l2.4 5.6 5.6 2.4-5.6 2.4-2.4 5.6-2.4-5.6-5.6-2.4 5.6-2.4Z" />{/each}
  {:else if kind === 'guardian' && by === 'boat'}
    <path class="sea" d="M0 84h360v46H0Z" /><path class="far" d="M0 84c30-22 60-16 88-6 20-14 44-10 58 6Z" /><path class="stone" d="M232 130V98h128v32Z" /><path class="light" d="M304 98 310 34h16l6 64Z" /><path class="cloth" d="M307 72 309 52h18l2 20ZM306 34h24l-4-16h-16Z" /><path class="shine" d="M306 26 150 2v44Z" />
    <g class="keeper"><circle class="light" cx="262" cy="52" r="8" /><path class="wood" d="M252 48c2-12 18-12 20 0Z" /><path class="cloth2" d="M248 98c0-24 2-36 14-36s14 12 14 36Z" /></g>
    <path class="wood" d="M40 108h84c-4 14-10 20-22 20H62c-12 0-18-6-22-20Z" /><path class="dark" d="M80 108V56h3v52Z" /><path class="light" d="M86 58c22 10 30 26 32 44H86Z" />
  {:else if kind === 'guardian' && space}
    <circle class="cloth2" cx="70" cy="36" r="22" /><path class="ground" d="M0 104c100-22 260-22 360 0v26H0Z" />
    <g class="keeper"><path class="light" d="M160 118V84c0-10 8-16 20-16s20 6 20 16v34h-14V98h-12v20Z" /><circle class="light" cx="180" cy="54" r="17" /><path class="dark" d="M168 52c0-12 24-12 24 0 0 10-24 10-24 0Z" /></g>
    <path class="wood" d="M236 58h3v56h-3Z" /><path class="cloth" d="M239 58h34v20h-34Z" /><path class="stone" d="M40 114c0-7 34-7 34 0ZM286 116c0-9 44-9 44 0Z" />
  {:else if kind === 'guardian'}
    <path class="far" d="M0 90C70 66 130 88 200 78s110-8 160 2v50H0Z" /><path class="stone" d="M60 130V36h14v-10h16v10h16v-10h16v10h116v-10h16v10h16v-10h16v10h14v94h-86V92c0-36-68-36-68 0v38Z" /><path class="dark" d="M146 130V92c0-36 68-36 68 0v38Z" />
    <g class="keeper"><circle class="light" cx="180" cy="80" r="8" /><path class="cloth" d="M166 130c0-26 2-40 14-40s14 14 14 40Z" /><path class="gold" d="M199 66h3v64h-3Zm-4 0 5.5-13 5.5 13Z" /></g>
    <path class="flame" d="M112 78c-6 0-7-7-4-12 2 3 3 0 4-6 3 5 6 7 6 12 0 4-2 6-6 6Zm136 0c-6 0-7-7-4-12 2 3 3 0 4-6 3 5 6 7 6 12 0 4-2 6-6 6Z" /><path class="wood" d="M110 78h5v16h-5Zm136 0h5v16h-5Z" />
  {:else}
    <path class="far" d="M0 88C70 68 130 90 200 76s110-4 160 6v48H0Z" /><path class="ground" d="M0 108c120-10 240-10 360 0v22H0Z" /><path class="road" d="M150 130c4-20 30-26 26-40s-22-14-14-24l10 0c-6 10 20 12 22 26s-8 24 2 38Z" />
    <path class="wood" d="M250 40h6v76h-6Z" /><path class="cloth2" d="M222 46h52l12 9-12 9h-52Z" /><path class="light" d="M284 72h-52l-12 8 12 8h52Z" />
  {/if}
</svg>

<style>
  .scene{display:block;width:calc(100% + var(--gutter)*2);max-width:none;height:130px;margin:0 calc(var(--gutter)*-1) 16px}
  .sky{fill:light-dark(#f2dfb4,#3a3040)}.far{fill:light-dark(#dcc48c,#4a3d4a)}.ground{fill:light-dark(#c4a66c,#33292f)}.road{fill:light-dark(#ecd9ac,#5d4c4a)}
  .sea{fill:light-dark(#8fc0d0,#24475a)}
  .cloth{fill:light-dark(#cf5a3d,#a5492f)}.cloth2{fill:light-dark(#3d8fb5,#2d6a87)}.wood{fill:light-dark(#8a5a36,#6a452b)}.dark{fill:light-dark(#3c2a22,#17110f)}.stone{fill:light-dark(#b8a88c,#6b6058)}
  .light{fill:light-dark(#fdf3da,#d9ccb0)}.gold{fill:#f0b53a}.moon{fill:#fdf0c4}.star,.spark{fill:#fff2c0}.flame{fill:#f28a33}.flame2{fill:#ffd35c}.shine{fill:#ffe9a6;opacity:.5}
  [data-kind="rest"] .sky{fill:light-dark(#3b4470,#1f2340)}[data-kind="rest"] .far{fill:light-dark(#2f365c,#181b33)}[data-kind="rest"] .ground{fill:light-dark(#232849,#111427)}
  [data-kind="guardian"] .sky{fill:light-dark(#e6c69a,#33283a)}
  /* On the way to the Moon the same things happen on grey ground under a black sky. */
  .space .sky.sky{fill:light-dark(#2a2b4d,#14152a)}.space .far.far{fill:light-dark(#6f6d80,#33323f)}.space .ground.ground{fill:light-dark(#a7a4b1,#4a4856)}.space .road{fill:light-dark(#c9c6d2,#5f5d6d)}
  :global([data-look="fun"]) .scene{border-block:2px solid var(--edge)}
  :global([data-look="boring"]) .scene{display:none}
  @media(prefers-reduced-motion:no-preference){
    .flame,.flame2{transform-box:fill-box;transform-origin:50% 100%;animation:v-flame 1.1s ease-in-out infinite alternate}.flame2{animation-duration:.8s}
    .star,.spark{animation:v-blink 2.6s var(--d) ease-in-out infinite}.shine{transform-origin:180px 84px;animation:v-shine .7s ease-out both}.keeper{animation:v-step .7s .1s ease-out both}
    @keyframes v-flame{from{transform:scale(1,.92) skewX(-3deg)}to{transform:scale(.94,1.1) skewX(4deg)}}
    @keyframes v-blink{50%{opacity:.3}}
    @keyframes v-shine{from{opacity:0;transform:scaleY(.2)}}
    @keyframes v-step{from{opacity:0;transform:translateY(10px)}}
  }
</style>
