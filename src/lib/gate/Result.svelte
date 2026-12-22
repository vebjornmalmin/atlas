<script>
  // The answer: what it was, why it is worth knowing, where to read more, and how it went.
  import {CLUES} from './schedule.js';
  import {shareText} from './engine.js';
  import Clues from './Clues.svelte';
  let {riddle, result, title, date, page = '', sources = [], onread, children = null} = $props();
  let told = $state(''), copy = $state('');
  const MEANING = {g: 'galt svar', s: 'hoppet over', r: 'løst'};
  let words = $derived([...result.marks].map((mark, at) => `Ledetråd ${at + 1}: ${MEANING[mark]}`).join('. '));
  async function share() {
    const text = shareText(result);
    told = ''; copy = '';
    try { if (navigator.share) { await navigator.share({text}); return; } } catch (failure) { if (failure?.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(text); told = 'Resultatet er kopiert.'; } catch { copy = text; }
  }
</script>

<section>
  <p class="eyebrow">{title}{title === 'Dagens gåte' ? ` · ${date}` : ''}</p>
  <div class="s-feedback" class:is-right={result.clues} class:is-wrong={!result.clues}>
    <p class="s-verdict">{#if result.clues}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.500 4.500 4.500L19 7.500"/></svg>LØST PÅ LEDETRÅD {result.clues} AV {CLUES}{:else}IKKE LØST{/if}</p>
    <h1 class="s-answer" class:is-long={riddle.name.length > 24} id="gate-answer" tabindex="-1"><span class="sr-only">Svaret er </span>{riddle.name}</h1>
    <p class="s-explain">{riddle.after}</p>
    {#if page}<button class="secondary read" onclick={() => onread(page)}>Les mer i Atlas</button>{/if}
  </div>
  {@render children?.()}
  <div class="share">
    <span class="squares" role="img" aria-label={words}>{#each result.marks as mark, at (at)}<i data-mark={mark}></i>{/each}</span>
    <button class="primary" onclick={share}>Del resultatet</button>
  </div>
  <p class="s-meta">Teksten du deler, røper ikke svaret. Gul er galt svar, svart er hoppet over og grønn er løst.</p>
  {#if told}<p class="s-meta" role="status">{told}</p>{/if}
  {#if copy}<p class="s-meta" role="status">Teksten kan kopieres herfra:</p><textarea class="input" rows="3" readonly value={copy} aria-label="Resultatet som tekst"></textarea>{/if}
  <details><summary>Alle ledetrådene</summary><Clues clues={riddle.clues} marks={result.marks} guesses={result.guesses} /></details>
  {#if sources.length}<details><summary>Kilder</summary>{#each sources as source (source.id)}<a class="source-link" href={source.url} target="_blank" rel="noreferrer">{source.title} ↗</a>{/each}</details>{/if}
</section>

<style>
  .s-answer:focus{outline:none}
  .read{margin-top:4px}
  .share{display:flex;align-items:center;gap:16px;margin:16px 0 8px}
  .share .primary{flex:1;margin:0}
  .squares{display:flex;flex:none;gap:4px}
  .squares i{width:18px;height:18px;border:1.5px solid var(--ink);border-radius:3px;background:var(--ink)}
  .squares [data-mark="g"]{background:light-dark(#f2c14e,#d9a62e)}
  .squares [data-mark="s"]{background:light-dark(#3a3540,#0d0b10)}
  .squares [data-mark="r"]{background:light-dark(#4f9d5d,#6cc07a)}
  details{margin-top:4px}
  textarea{width:100%}
</style>
