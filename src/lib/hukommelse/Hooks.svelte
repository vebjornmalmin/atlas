<script>
  // The learner's own memory hooks: read, changed and deleted in one place.
  import {liveHooks, setHook, LIMITS} from './record.js';
  let {memory} = $props();
  let editing = $state(''), words = $state(''), asking = $state('');
  let hooks = $derived(liveHooks(memory.record));
  async function save(hook, text) { if (await memory.change(record => setHook(record, {key: hook.key, text}))) { editing = ''; asking = ''; } }
</script>

{#if hooks.length}
  <h2>Huskereglene dine</h2>
  <p class="muted">Vises etter svaret på kortene de hører til. De ligger bare på telefonen og i kopiene dine.</p>
  <ul class="mem-list">
    {#each hooks as hook (hook.key)}
      <li class="mem-hook">
        {#if hook.label}<small>{hook.label}</small>{/if}
        {#if editing === hook.key}
          <label class="sr-only" for="hook-edit">Endre huskeregelen</label><textarea id="hook-edit" class="textarea" rows="3" maxlength={LIMITS.text} bind:value={words}></textarea>
          <div class="mem-acts"><button class="secondary sm" disabled={!words.trim()} onclick={() => save(hook, words)}>Lagre</button><button class="quiet" onclick={() => { editing = ''; }}>Avbryt</button></div>
        {:else}
          <p>{hook.text}</p>
          <div class="mem-acts">{#if asking === hook.key}<span>Slette denne?</span><button class="quiet danger" onclick={() => save(hook, '')}>Slett</button><button class="quiet" onclick={() => { asking = ''; }}>Behold</button>
            {:else}<button class="quiet" onclick={() => { editing = hook.key; words = hook.text; asking = ''; }}>Endre</button><button class="quiet" onclick={() => { asking = hook.key; }}>Slett</button>{/if}</div>
        {/if}
      </li>
    {/each}
  </ul>
{/if}
