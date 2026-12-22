<script>
  // Text with links to other pages, or with the words a search found.
  let {parts = [], onopen = null} = $props();
</script>

{#each parts as part}{#if part.page && onopen}<a href={`#atlas`} class="lx-link" onclick={event => { event.preventDefault(); onopen(part.page); }}>{part.text}</a>{:else if part.hit}<mark>{part.text}</mark>{:else}{part.text}{/if}{/each}
