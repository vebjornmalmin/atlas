<script>
  // A quiet row on I dag when it is long since the last copy outside the phone and there is much that only exists here.
  import {onMount} from 'svelte';
  import {saveOutside} from './outside.js';
  import {number, outsideDue} from './wording.js';
  let {safety, db, reviews = []} = $props();
  let shown = $state(false), working = $state(false), ready = $state.raw(null), problem = $state(''), fresh = $state(0);
  onMount(() => { void (async () => {
    const [outside, reminded] = await Promise.all([safety.note('outside'), safety.note('reminded')]);
    fresh = reviews.length - (outside?.reviews || 0);
    shown = outsideDue({outside, reminded, reviews});
  })(); });
  async function later() { shown = false; await safety.setNote('reminded', new Date().toISOString()); }
  async function save() {
    if (working) return;
    working = true; problem = '';
    try { const {outcome, file} = await saveOutside(safety, db, {file: ready, answers: reviews.length}); ready = outcome === 'tap' ? file : null; if (outcome === 'shared' || outcome === 'downloaded') shown = false; }
    catch (error) { problem = error.message; } finally { working = false; }
  }
</script>

{#if shown}
  <section class="rm" aria-label="Kopi utenfor telefonen">
    <p><strong>{number(fresh)} svar finnes bare på denne telefonen</strong><small>{problem || 'En kopi i Filer tar noen sekunder. Du blir ikke minnet på det igjen før om en måned.'}</small></p>
    <div><button class="secondary sm" disabled={working} onclick={save}>{ready ? 'Velg sted' : 'Lagre en kopi'}</button><button class="quiet sm" disabled={working} onclick={later}>Ikke nå</button></div>
  </section>
{/if}

<style>
  .rm{margin:0 0 16px;padding:12px;border:1px solid var(--line);border-radius:var(--r-m);background:var(--surface)}
  .rm p{margin:0 0 8px}
  .rm strong{display:block;font-size:15px;line-height:1.35}
  .rm small{display:block;margin-top:2px;font-size:12.5px;line-height:1.4;color:var(--muted)}
  .rm div{display:flex;gap:8px}
  .rm button{min-height:44px}
  :global([data-look="fun"]) .rm{border:2px solid var(--edge)}
</style>
