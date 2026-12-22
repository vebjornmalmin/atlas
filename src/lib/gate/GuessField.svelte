<script>
  // The field for a guess, with names from Atlas that fit what is typed. Choosing one only fills the field; the guess
  // itself always takes a tap on «Gjett», because it uses up a clue.
  let {text = '', options = [], picked = null, message = '', busy = false, last = false, ready = true, ontype, onpick, onsubmit, onskip} = $props();
  let sure = $state(false);
  $effect(() => { last; sure = false; });
  function send(event) { event.preventDefault(); onsubmit(); }
  // With the keyboard up there is room for the clue, the field and the names below it only when the clue is at the top.
  let typing = $state(false), settle;
  function focused() { typing = true; clearTimeout(settle); settle = setTimeout(() => document.querySelector('.clue.is-latest')?.scrollIntoView({block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'}), 380); }
  function blurred() { clearTimeout(settle); settle = setTimeout(() => { typing = false; }, 200); }
</script>

<form class="guess" onsubmit={send}>
  <label class="s-field-label" for="gate-guess">Hva gjetter du?</label>
  <div class="line">
    <input id="gate-guess" class="input" value={text} oninput={event => ontype(event.currentTarget.value)} onfocus={focused} onblur={blurred} maxlength="80" placeholder="Skriv et navn" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go" aria-describedby="gate-message" />
    <button class="primary" disabled={!text.trim() || busy || !ready}>Gjett</button>
  </div>
  <p id="gate-message" class="message" role="status">{message}</p>
  {#if options.length}<ul class="options" aria-label="Forslag">{#each options as option (option.id)}<li><button type="button" onclick={() => onpick(option)}>{option.name}</button></li>{/each}</ul>{/if}
</form>
{#if last && sure}
  <div class="sure" role="group" aria-label="Vis svaret"><p>Dette er den siste ledetråden. Vil du se svaret?</p><button class="secondary" disabled={busy} onclick={onskip}>Vis svaret</button><button class="quiet" onclick={() => { sure = false; }}>Prøv litt til</button></div>
{:else}
  <button class="quiet skip" disabled={busy} onclick={() => { if (last) sure = true; else onskip(); }}>{last ? 'Vis svaret' : 'Neste ledetråd'}</button>
{/if}
{#if typing}<div class="room" aria-hidden="true"></div>{/if}

<style>
  .guess{margin:0}
  .room{height:52vh}
  .line{display:flex;gap:10px}
  .line .input{flex:1;min-width:0;min-height:48px;margin:0;font-size:17px}
  .line .primary{flex:none;width:auto;min-height:48px;margin:0;padding-inline:20px}
  .message{min-height:0;margin:8px 0 0;font-size:15px;line-height:1.45}
  .message:empty{display:none}
  .options{margin:8px 0 0;padding:0;list-style:none;border:1px solid var(--line-strong);border-radius:var(--r-m);overflow:hidden;background:var(--surface)}
  .options li + li{border-top:1px solid var(--line)}
  .options button{display:block;width:100%;min-height:44px;padding:9px 14px;border:0;border-radius:0;background:transparent;box-shadow:none;color:var(--ink);font-size:16px;font-weight:550;line-height:1.35;text-align:left}
  .options button:active{background:var(--accent-soft)}
  .skip{min-height:44px;margin:10px 0 0;font-size:16px}
  .sure{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;margin-top:12px}
  .sure p{flex:1 0 100%;margin:0;font-size:15.5px}
  .sure .secondary{width:auto}
  :global([data-look="fun"]) .options{border:2px solid var(--edge)}
</style>
