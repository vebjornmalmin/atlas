<script>
  // A still map for places that are mixed up. `frame` decides the view, so it is the same whichever place is marked;
  // `alone` shows only the outline of one place.
  import {pathBounds, unionBox} from '../map-view.js';
  let {dataset, frame = [], marked = [], alone = false, label = ''} = $props();
  let regions = $derived(alone ? dataset.regions.filter(region => marked.includes(region.id)) : dataset.regions);
  let box = $derived.by(() => {
    const [, , width, height] = dataset.viewBox.split(/\s+/).map(Number), ratio = 1.5;
    const bounds = unionBox(dataset.regions.filter(region => (alone ? marked : frame).includes(region.id)).map(region => pathBounds(region.path, true)));
    if (!bounds) return dataset.viewBox;
    const w = Math.max(bounds[2] * 1.4 + (alone ? 2 : 10), (bounds[3] * 1.4 + (alone ? 2 : 10)) * ratio, alone ? 0 : width * .1), h = w / ratio, x = bounds[0] + bounds[2] / 2, y = bounds[1] + bounds[3] / 2;
    return w >= width || h >= height ? dataset.viewBox : `${x - w / 2} ${y - h / 2} ${w} ${h}`;
  });
</script>

<div class="mem-map"><svg viewBox={box} role="img" aria-label={label}>{#each regions as region (region.id)}<path d={region.path} class:first={region.id === marked[0]} class:second={region.id === marked[1]} fill-rule="evenodd" />{/each}</svg></div>
