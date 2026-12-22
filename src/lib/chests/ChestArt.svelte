<script>
  // The chest, drawn in layers so the stage can lift the lid and let light out between them.
  // `layer` draws one of them; without it the whole closed chest is drawn, for lists and notices.
  let {type = 'tre', layer = ''} = $props();
  const STYLE = {
    tre: ['#b5763f', '#8a5229', '#8d97a3', '#c8d0d8'], solv: ['#7f97a8', '#566f82', '#e3ebf0', '#ffffff'],
    gull: ['#b8402f', '#842619', '#f1b93b', '#ffe59a'], stjerne: ['#4f3d96', '#33256b', '#f1b93b', '#ffe59a']
  };
  let [wood, dark, metal, shine] = $derived(STYLE[type] || STYLE.tre);
  const show = name => !layer || layer === name;
</script>

<svg viewBox="0 0 240 200" aria-hidden="true" class="chest-art">
  {#if layer === 'inside'}
    <path d="M30 108V62q0-30 34-30h112q34 0 34 30v46Z" fill={dark} stroke="#1f1a2b" stroke-width="5" stroke-linejoin="round"/>
    <path d="M44 106V66q0-20 24-20h104q24 0 24 20v40Z" fill="#1f1a2b" opacity=".55"/><path d="M82 34v72M158 34v72" stroke={metal} stroke-width="12"/><path d="M82 34v72M158 34v72" stroke="#1f1a2b" stroke-width="2" opacity=".4"/>
  {/if}
  {#if layer === 'mouth'}<path d="M26 100h188v18H26Z" fill="#fff3c4"/>{/if}
  {#if show('body')}
    <path d="M26 104h188v76q0 10-10 10H36q-10 0-10-10Z" fill={wood} stroke="#1f1a2b" stroke-width="5" stroke-linejoin="round"/>
    <path d="M28 132h184M28 160h184" stroke={dark} stroke-width="3"/><path d="M28 104h184v9H28Z" fill={dark}/>
    <path d="M70 104h24v86H70ZM146 104h24v86h-24Z" fill={metal} stroke="#1f1a2b" stroke-width="4"/><path d="M76 108v78M152 108v78" stroke={shine} stroke-width="4"/>
    <path d="M26 168v12q0 10 10 10h16ZM214 168v12q0 10-10 10h-16Z" fill={metal} stroke="#1f1a2b" stroke-width="4" stroke-linejoin="round"/>
    {#each [[82, 122], [82, 172], [158, 122], [158, 172]] as [x, y]}<circle cx={x} cy={y} r="3.6" fill="#1f1a2b"/>{/each}
  {/if}
  {#if show('lid')}
    <path d="M22 108V78q0-44 44-44h108q44 0 44 44v30Z" fill={wood} stroke="#1f1a2b" stroke-width="5" stroke-linejoin="round"/>
    <path d="M26 82q4-34 40-34h108q36 0 40 34" fill="none" stroke={dark} stroke-width="3"/><path d="M36 62q10-19 34-19h40" fill="none" stroke={shine} stroke-width="4" stroke-linecap="round" opacity=".55"/>
    <path d="M70 34h24v74H70ZM146 34h24v74h-24Z" fill={metal} stroke="#1f1a2b" stroke-width="4"/><path d="M76 38v66M152 38v66" stroke={shine} stroke-width="4"/><path d="M22 96h196v12H22Z" fill={metal} stroke="#1f1a2b" stroke-width="4" stroke-linejoin="round"/>
    {#each [[82, 52], [82, 84], [158, 52], [158, 84]] as [x, y]}<circle cx={x} cy={y} r="3.6" fill="#1f1a2b"/>{/each}
  {/if}
  {#if show('lock')}
    {#if type === 'stjerne'}<path d="m120 84 8.5 18 19.5 2.5-14.5 13.5 3.7 19.5-17.2-9.5-17.2 9.5 3.7-19.5L92 104.5l19.5-2.5Z" fill={metal} stroke="#1f1a2b" stroke-width="4.5" stroke-linejoin="round"/>
    {:else}<path d="M102 92h36v26q0 16-18 20-18-4-18-20Z" fill={metal} stroke="#1f1a2b" stroke-width="4.5" stroke-linejoin="round"/>{/if}
    <circle cx="120" cy="110" r="5" fill="#1f1a2b"/><path d="M117.5 110h5l2 13h-9Z" fill="#1f1a2b"/>
  {/if}
</svg>

<style>
  .chest-art{width:100%;height:auto;overflow:visible}
  :global([data-look="boring"]) .chest-art{filter:grayscale(1)}
</style>
