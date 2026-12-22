<script>
  import {SPEEDS} from './speaker.js';
  let {value, onchange} = $props();
</script>

<div class="ly-choices ly-speed" role="group" aria-label="Fart">{#each SPEEDS as speed}<button aria-pressed={speed.id === value} onclick={() => onchange(speed.id)}>{speed.label}</button>{/each}</div>
