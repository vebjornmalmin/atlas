<script>
  // The one line about listening on I dag. It says what is waiting, if anything is.
  import {placeOf} from './record.js';
  import {loadRecord} from './store.js';
  let {db, away = false, onopen} = $props();
  let record = $state.raw(null);
  // Read again each time the listening screen has been closed. The line itself stays, so the page does not move.
  $effect(() => { if (!away) void loadRecord(db).then(value => { record = value; }, () => {}); });
  let round = $derived(record?.round), current = $derived(record?.current), place = $derived(current ? placeOf(record, current.ids.join('+')) : null);
</script>

<div class="t-practice t-listen"><div><h2>Lytt og gå</h2>
  {#if round}<p>{round.title}: spørsmål {round.index + 1} av {round.ids.length} venter.</p>
  {:else if current}<p>{current.title}{place?.lines ? `: ${Math.min(99, Math.round(100 * place.line / place.lines))} % hørt.` : '.'}</p>
  {:else}<p>Få dagens emner lest opp, eller spørsmål på øret mens du går.</p>{/if}</div>
  <button class="secondary" onclick={() => onopen(round ? {mode: 'round', ids: []} : current ? {mode: 'read', ids: current.ids} : {mode: 'home', ids: []})}>{round || current ? 'Fortsett' : 'Lytt'}</button></div>
