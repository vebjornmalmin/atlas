<script>
  // A still map with the places marked, framed so that the neighbours are visible too.
  import {pathBounds, unionBox} from '../map-view.js';
  let {dataset, regions = [], label = ''} = $props();
  let marked = $derived(new Set(regions));
  let box = $derived.by(() => {
    const [, , width, height] = dataset.viewBox.split(/\s+/).map(Number);
    const bounds = unionBox(dataset.regions.filter(region => marked.has(region.id)).map(region => pathBounds(region.path, true)).filter(Boolean));
    if (!bounds) return dataset.viewBox;
    const ratio = dataset.id === 'norway' ? 1 : 1.55;
    let w = Math.max(bounds[2] * 1.5 + 10, (bounds[3] * 1.5 + 10) * ratio, width * (dataset.id === 'norway' ? .5 : .16));
    if (w > width) w = width;
    let h = Math.min(w / ratio, height);
    const x = Math.min(Math.max(0, bounds[0] + bounds[2] / 2 - w / 2), width - w), y = Math.min(Math.max(0, bounds[1] + bounds[3] / 2 - h / 2), height - h);
    return `${x} ${y} ${w} ${h}`;
  });
</script>

<div class="lx-map"><svg viewBox={box} role="img" aria-label={label}>{#each dataset.regions as region}<path d={region.path} class:on={marked.has(region.id)} fill-rule="evenodd" />{/each}</svg></div>
