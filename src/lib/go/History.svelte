<script>
  // Where the game comes from, with the sources beside each part.
  import {HISTORY, sourcesFor} from './history.js';
</script>

<h1 class="go-title">Historien om go</h1>
{#each HISTORY as part (part.title)}
  <section><h2>{part.title}</h2>{#each part.text as text}<p>{text}</p>{/each}
    <p class="s-meta">Kilder: {#each sourcesFor(part.sources) as source, i (source.url)}{i ? ', ' : ''}<a href={source.url} target="_blank" rel="noreferrer">{source.title} ↗</a>{/each}</p></section>
{/each}
<p class="s-meta">Kildene er lest 22. desember 2026.</p>

<style>
  .go-title{margin:2px 0 14px}
  h2{margin:20px 0 6px}
  section p{margin:0 0 10px;font-size:16px;line-height:1.55}
  section .s-meta{font-size:13px}
</style>
