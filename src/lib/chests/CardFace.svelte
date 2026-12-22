<script>
  // One card, front. Everything scales with its width, so the same card works in the album grid and on the stage.
  // The paper keeps its own colours in dark mode: it is a thing, not a surface of the app.
  import {cardArt} from './motifs.js';
  import {KINDS, RARITY_RANK, rarityLabel} from './catalogue.js';
  import {pathBounds, unionBox} from '../map-view.js';
  import {flagSrc} from '../flags.js';
  let {card, maps = [], setTitle = '', still = false} = $props();
  /** The main land and the parts close to it: all of Japan, but not French Guiana with France. */
  function frame(path) {
    const main = pathBounds(path, true), reach = Math.max(main[2], main[3]) * .35;
    const near = path.split(/(?=M)/).map(piece => pathBounds(piece)).filter(box => box && box[2] * box[3] > main[2] * main[3] * .04
      && box[0] < main[0] + main[2] + reach && box[0] + box[2] > main[0] - reach && box[1] < main[1] + main[3] + reach && box[1] + box[3] > main[1] - reach);
    return unionBox([main, ...near]);
  }
  let rank = $derived(RARITY_RANK[card.rarity]);
  let outline = $derived.by(() => {
    if (card.kind !== 'land') return null;
    const path = maps.find(map => map.id === 'world')?.regions.find(region => region.id === card.iso3)?.path;
    return path ? {path, box: frame(path)} : null;
  });
  let art = $derived(card.art ? '' : cardArt(card, outline));
  let flag = $state('');
  $effect(() => { let live = true; flag = ''; if (card.kind === 'land') flagSrc(card.iso2).then(src => { if (live) flag = src; }); return () => { live = false; }; });
  // Long titles get smaller type instead of being cut off.
  let size = $derived(card.title.length > 34 ? 'xs' : card.title.length > 22 || card.title.split(/[\s-]/).some(word => word.length > 13) ? 's' : 'm');
</script>

<div class="cf-wrap" class:still data-rarity={card.rarity}>
  <div class="cf">
    <div class="cf-paper">
      <div class="cf-top"><span>{KINDS[card.kind].label}</span><span class="cf-pips" aria-hidden="true">{#each {length: rank + 1} as _}<i></i>{/each}</span></div>
      <div class="cf-art">{#if card.art}<img src={card.art} alt="" draggable="false">{:else}<svg viewBox="0 0 200 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">{@html art}</svg>{/if}{#if flag}<img class="cf-flag" src={flag} alt="" draggable="false">{/if}</div>
      <div class="cf-name" data-size={size}><strong>{card.title}</strong>{#if card.period}<small>{card.period}</small>{/if}</div>
      <div class="cf-foot"><span>{setTitle}</span><b>{rarityLabel(card.rarity)}</b></div>
    </div>
    {#if rank >= 2}<span class="cf-sheen" aria-hidden="true"></span>{/if}
  </div>
</div>

<style>
  .cf-wrap{container-type:inline-size;width:100%;aspect-ratio:5/7}
  .cf{--frame:#d9cdb4;--deep:#7d7058;position:relative;display:block;width:100%;height:100%;padding:3.6cqw;border-radius:6cqw;background:var(--frame);box-shadow:0 0 0 1px #0000002e,0 1.2cqw 3cqw #00000030;overflow:hidden;color:#241f2b;text-align:left}
  [data-rarity="sjelden"] .cf{--frame:#3f86b5;--deep:#1d5479;background:repeating-linear-gradient(45deg,#3f86b5 0 2.4cqw,#5b9cc6 2.4cqw 4.8cqw)}
  [data-rarity="epos"] .cf{--frame:#7d4fb0;--deep:#542c85;background:radial-gradient(circle at 0 0,#e3a3dc 0 7cqw,transparent 7.4cqw),radial-gradient(circle at 100% 0,#e3a3dc 0 7cqw,transparent 7.4cqw),radial-gradient(circle at 0 100%,#e3a3dc 0 7cqw,transparent 7.4cqw),radial-gradient(circle at 100% 100%,#e3a3dc 0 7cqw,transparent 7.4cqw),linear-gradient(135deg,#6a3ea0,#9a63c9 45%,#5c3192)}
  [data-rarity="legende"] .cf{--frame:#d9a02c;--deep:#7c4f06;padding:4.6cqw;background:linear-gradient(135deg,#f8dc85,#d3922a 28%,#fbe9a9 48%,#c67f1c 70%,#f5cf6b)}
  .cf-paper{display:flex;flex-direction:column;height:100%;border-radius:3.4cqw;background:#fdf6e6;overflow:hidden;box-shadow:0 0 0 .7cqw #241f2b}
  .cf-top,.cf-foot{display:flex;align-items:center;justify-content:space-between;gap:2cqw;flex:none;padding:2.2cqw 4cqw;font-size:max(4.6cqw,7px);line-height:1.2;font-weight:700;color:var(--deep)}
  .cf-top{padding-top:2.6cqw}
  .cf-pips{display:flex;gap:1.3cqw}
  .cf-pips i{width:3.2cqw;height:3.2cqw;background:var(--deep);transform:rotate(45deg)}
  .cf-art{position:relative;flex:none;height:52%;border-block:.8cqw solid #241f2b;background:#ddd;overflow:hidden}
  .cf-art svg{width:100%;height:100%}
  .cf-art img{display:block;width:100%;height:100%;object-fit:cover;object-position:50% 22%;border-radius:0}
  .cf-art .cf-flag{position:absolute;left:3cqw;bottom:3cqw;width:16cqw;height:12cqw;object-fit:cover;border:.8cqw solid #241f2b;border-radius:1.4cqw;background:#fff}
  .cf-name{flex:1;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:1.4cqw;min-height:0;padding:1cqw 3.4cqw;text-align:center;text-wrap:balance}
  .cf-name strong{font-family:var(--serif);font-size:9.6cqw;font-weight:700;line-height:1.08;letter-spacing:-.01em;overflow-wrap:break-word;hyphens:auto}
  .cf-name[data-size="s"] strong{font-size:7.7cqw}
  .cf-name[data-size="xs"] strong{font-size:6.5cqw}
  .cf-name small{font-size:5.2cqw;line-height:1.2;color:#6a5f55;font-weight:600}
  .cf-foot{border-top:.6cqw solid #241f2b22;padding-bottom:2.6cqw}
  .cf-foot span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}
  .cf-foot b{flex:none}
  .cf-sheen{position:absolute;inset:0;pointer-events:none;background:linear-gradient(105deg,transparent 38%,#ffffff8c 48%,#ffffff12 55%,transparent 64%);transform:translateX(-110%)}
  @container (max-width:130px){.cf-foot span{display:none}.cf-foot{justify-content:center}.cf-top,.cf-foot{font-size:6.4cqw}.cf-name strong{font-size:10.4cqw}.cf-name[data-size="s"] strong{font-size:8.6cqw}.cf-name[data-size="xs"] strong{font-size:7.4cqw}.cf-name small{font-size:6.6cqw}}
  @media(prefers-reduced-motion:no-preference){
    :not(.still)>.cf>.cf-sheen{animation:cf-sheen 5.5s 1s ease-in-out 3}
    @keyframes cf-sheen{0%{transform:translateX(-110%)}22%,100%{transform:translateX(110%)}}
  }
  :global([data-look="fun"]) .cf{box-shadow:0 0 0 max(1.5px,.9cqw) #1f1a2b,1.6cqw 1.6cqw 0 max(1.5px,.9cqw) #1f1a2b}
  :global([data-look="boring"]) .cf{padding:2.4cqw;background:#cfcfcf;box-shadow:none!important;outline:1px solid #777;outline-offset:-1px;filter:grayscale(1)}
  :global([data-look="boring"]) [data-rarity="sjelden"] .cf{background:#a8a8a8}
  :global([data-look="boring"]) [data-rarity="epos"] .cf{background:#777}
  :global([data-look="boring"]) [data-rarity="legende"] .cf{background:#333}
  :global([data-look="boring"]) .cf-paper{background:#fff;box-shadow:none!important;border:1px solid #555}
  :global([data-look="boring"]) .cf-sheen{display:none}
</style>
