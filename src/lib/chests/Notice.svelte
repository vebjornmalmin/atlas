<script>
  // A small row that says a chest is waiting. On I dag it is quiet; after a session it says what the session gave.
  import ChestArt from './ChestArt.svelte';
  import {CHESTS} from './rules.js';
  import {unfinishedChest, waitingChests} from './record.js';
  // `chestId` shows one chest and nothing else, for what a game has just given.
  let {record, sessionId = '', chestId = '', onopen} = $props();
  let unfinished = $derived(chestId ? null : unfinishedChest(record));
  let waiting = $derived(waitingChests(record));
  let mine = $derived(chestId ? waiting.find(chest => chest.id === chestId) : sessionId ? waiting.find(chest => chest.id === `chest:session:${sessionId}`) : null);
  let chest = $derived(unfinished || mine || (chestId ? null : waiting[0]) || null);
  let others = $derived(waiting.filter(item => item !== chest).length);
</script>

{#if chest}
  <section class="cn" class:won={mine && !unfinished}>
    <span class="cn-art"><ChestArt type={chest.type} /></span>
    <span class="cn-text">
      <strong>{unfinished ? `Kortene fra ${CHESTS[chest.type].label.toLowerCase()}n` : mine ? `Du fikk ${CHESTS[chest.type].a}` : `${CHESTS[chest.type].a.replace('en', 'En')} venter`}</strong>
      <small>{unfinished ? 'De ligger i Samlingen' : chest.label}{others && !unfinished ? `\u00a0· ${others} til` : ''}</small>
    </span>
    <button class="secondary sm" onclick={() => onopen(chest.id)}>{unfinished ? 'Se kortene' : 'Åpne'}</button>
  </section>
{/if}

<style>
  .cn{display:flex;align-items:center;gap:12px;margin:0 0 16px;padding:10px 12px;border:1px solid var(--line);border-radius:var(--r-m);background:var(--surface)}
  .cn-art{flex:none;width:50px}
  .cn-text{flex:1;min-width:0;line-height:1.3}
  .cn-text strong{display:block;font-size:15.5px;font-weight:650}
  .cn-text small{display:block;margin-top:2px;color:var(--muted);font-size:12.5px;line-height:1.35}
  .cn button{flex:none}
  .won .cn-art{width:64px}
  :global([data-look="fun"]) .cn{border:2px solid var(--edge)}
  @media(prefers-reduced-motion:no-preference){.won .cn-art{animation:cn-hop .7s .25s both cubic-bezier(.3,1.5,.5,1)}@keyframes cn-hop{from{opacity:0;transform:translateY(-16px) rotate(-8deg) scale(.7)}}}
</style>
