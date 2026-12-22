<script>
  // The clues that are showing, oldest first, each with what was guessed on it.
  let {clues, marks = '', guesses = [], latest = 0} = $props();
  const guessOn = clue => guesses.find(item => item.clue === clue);
</script>

<ol class="clues">
  {#each clues as clue, i (i)}
    {@const made = guessOn(i + 1)}
    <li class="clue" class:is-latest={i + 1 === latest}>
      <span class="number" aria-hidden="true">{i + 1}</span>
      <div class="body">
        <p class="text"><span class="sr-only">Ledetråd {i + 1}: </span>{clue}</p>
        {#if made}
          <div class="made"><p class="name"><span class="sr-only">Du gjettet </span><s>{made.name}</s><span class="sr-only">. Ikke riktig.</span></p>
            {#if made.near.length}<ul class="near">{#each made.near as item (item.key)}<li data-level={item.level}><span class="dot" aria-hidden="true"></span>{item.text}</li>{/each}</ul>
            {:else}<p class="s-meta">Atlas vet for lite til å si hvor nær du var.</p>{/if}
          </div>
        {/if}
      </div>
    </li>
  {/each}
</ol>

<style>
  .clues{margin:0 0 18px;padding:0;list-style:none}
  .clue{display:flex;gap:12px;padding:12px 0;border-top:1px solid var(--line);scroll-margin-top:calc(env(safe-area-inset-top) + 12px)}
  .clue:first-child{border-top:0;padding-top:0}
  .number{flex:none;width:28px;height:28px;display:grid;place-items:center;border-radius:50%;background:var(--surface-2);color:var(--muted);font-size:14px;font-weight:700;font-variant-numeric:tabular-nums}
  .is-latest .number{background:var(--accent);color:var(--accent-ink)}
  .body{flex:1;min-width:0}
  .text{margin:2px 0 0;font-size:16px;line-height:1.45;color:var(--muted)}
  .is-latest .text{color:var(--ink);font-family:var(--serif);font-size:20px;line-height:1.36}
  .made{margin-top:8px}
  .name{margin:0 0 5px;font-size:15.5px;font-weight:650}
  .name s{text-decoration-thickness:1.5px;text-decoration-color:var(--danger)}
  .near{display:flex;flex-wrap:wrap;gap:6px;margin:0;padding:0;list-style:none}
  .near li{display:flex;align-items:center;gap:7px;padding:4px 10px;border:1px solid var(--line-strong);border-radius:var(--r-s);background:var(--surface);font-size:14px;line-height:1.35}
  /* Filled, half and empty: the difference does not hang on colour alone. */
  .dot{flex:none;width:11px;height:11px;border:2px solid var(--muted);border-radius:50%}
  [data-level="1"] .dot{border-color:var(--warm);background:linear-gradient(90deg,var(--warm) 50%,transparent 50%)}
  [data-level="2"] .dot{border-color:var(--success);background:var(--success)}
  :global([data-look="fun"]) .number{border:2px solid var(--edge);border-radius:8px;color:var(--ink)}
  :global([data-look="fun"]) .is-latest .number{color:var(--accent-ink)}
  :global([data-look="fun"]) .near li{border:1.5px solid var(--edge)}
  :global([data-look="fun"]) .is-latest .text{font-family:inherit;font-weight:650;font-size:19px}
  :global([data-look="boring"]) .number{border-radius:0;font-weight:400}
  @media(prefers-reduced-motion:no-preference){.is-latest{animation:clue-in .35s ease-out}@keyframes clue-in{from{opacity:0;transform:translateY(10px)}}}
  :global([data-look="boring"]) .is-latest{animation:none}
</style>
