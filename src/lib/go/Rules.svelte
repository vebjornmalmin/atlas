<script>
  // The rules as they are played here, and an honest word about the opponent.
  import {LEVELS, MOST_TIME} from './player.js';
  import {RULE_SOURCE} from './history.js';
  let {chestsOn = true} = $props();
</script>

<h3>Slik går et parti</h3>
<ul>
  <li>Svart begynner. Dere setter én stein hver på krysningspunktene, eller passer.</li>
  <li>En gruppe uten friheter er <strong>fanget</strong> og tas av brettet.</li>
  <li>Du kan ikke sette en stein der den ikke får noen friheter, hvis den ikke samtidig fanger noe.</li>
  <li><strong>Ko:</strong> Et trekk kan ikke gi en stilling på hele brettet som har vært der før.</li>
  <li>Når begge passer etter hverandre, telles partiet.</li>
</ul>
<h3>Tellingen</h3>
<p>Atlas teller område, som i kinesiske regler: ett poeng for hver stein du har på brettet, og ett for hvert tomt punkt du alene har omringet. Fangede steiner teller ikke for seg.</p>
<p>Denne tellingen er valgt fordi den er enklest å lære. Å spille inne i sitt eget område koster ingenting. Er dere uenige om en gruppe er død, kan dere spille videre og finne ut av det.</p>
<p>Hvit får 7,5 poeng i <strong>komi</strong> fordi Svart begynner. Med handikap får Svart to eller flere steiner på brettet fra start, Hvit begynner, og komi er 0,5. I de fulle kinesiske reglene får Hvit også poeng for handikapsteinene. Det er utelatt her.</p>
<p>Tomme punkter mellom to levende grupper som ingen kan fylle, kalles <strong>seki</strong>. Steinene teller, men punktene hører ikke til noen.</p>
<p class="s-meta">Om forskjellen på reglene: <a href={RULE_SOURCE.url} target="_blank" rel="noreferrer">{RULE_SOURCE.title} ↗</a></p>
<h3>Døde steiner</h3>
<p>Etter to pass foreslår Atlas hvilke steiner som er døde. Forslaget kan være feil. Trykk på en gruppe for å endre den, eller spill videre. Endrer du til din egen fordel, teller ikke partiet som seier, for motspilleren har ikke sagt seg enig.</p>
<h3>Motspilleren</h3>
<p>Den spiller partiet videre mange ganger i hodet og velger trekket som oftest går bra. Alt skjer på telefonen, også uten nett, og et trekk tar høyst omtrent {MOST_TIME / 1000} sekunder.</p>
<ul>{#each LEVELS as level (level.id)}<li><strong>Nivå {level.id}, {level.name.toLowerCase()}.</strong> {level.line}</li>{/each}</ul>
<p>Nivåene er prøvd mot hverandre, og hvert nivå slår det under i de fleste partiene. De er ikke målt mot mennesker, så vi vet ikke hvilken grad de svarer til. På 13×13 er motspilleren svakere i forhold til en god spiller enn på 9×9.</p>
{#if chestsOn}<h3>Kister</h3>
<p>Første gang du vinner på et nivå på et brett, får du en trekiste. Partiet må være uten forslag og uten handikap til deg. Å angre er lov. Senker du nivået underveis, gjelder det laveste. Spill gir høyst én kiste om dagen til sammen, og resten kommer dagene etter.</p>{/if}

<style>
  h3{margin:18px 0 6px;font-size:16px}
  h3:first-child{margin-top:4px}
  ul{margin:0;padding-left:19px}
  li{margin-bottom:6px;font-size:15px;line-height:1.45}
  p{margin:0 0 8px;font-size:15px;line-height:1.5}
</style>
