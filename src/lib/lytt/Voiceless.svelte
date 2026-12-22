<script>
  // Said wherever something should have been read and there is no Norwegian voice to do it.
  let {canSpeak = true} = $props();
</script>

<div class="ly-note" role="status">
  {#if canSpeak}<p><strong>Telefonen har ingen norsk stemme Atlas kan bruke.</strong></p><p>Hent en under Innstillinger → Tilgjengelighet, der stemmene for opplest innhold ligger, og velg norsk bokmål. Lukk så Atlas helt og åpne appen igjen.</p>
  {:else}<p><strong>Opplesing virker ikke på denne enheten.</strong></p>{/if}
</div>
