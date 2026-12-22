<script>
  // The rules, with the numbers the game uses.
  import {ITEMS} from './items.js';
  import {RULES, STEPS} from './engine.js';
  import {STOP_KINDS} from './icons.js';
  import {STOPS} from './map.js';
  let {step = 0} = $props();
</script>

<h3>Slik går reisen</h3>
<ul>
  <li>Reisen har {STOPS} stopp i tre etapper. Du ser hva de neste stoppene er, og velger veien selv.</li>
  <li><strong>Proviant</strong> holder deg i gang. Du starter med {RULES.food}. Et galt svar koster {RULES.cost.question}, på et hardt spørsmål {RULES.cost.hard}. Er den tom, stanser reisen.</li>
  <li><strong>Kort du bommer på, kommer igjen</strong> senere på reisen. Klarer du dem da, får du tilbake provianten de kostet. Det du ikke har plass til, blir til mynter.</li>
  <li><strong>Mynter</strong> får du for riktige svar, og bruker på et marked. Har du brukt hint, får du ingen.</li>
  <li>En <strong>vokter</strong> stiller flere spørsmål om ett emne. Høyst ett galt svar er lov, ellers må du betale {RULES.guardian.toll} proviant. Er alt riktig, får du {RULES.guardian.food} proviant.</li>
  <li>Du kan legge fra deg spillet når som helst og fortsette senere, eller avslutte reisen og se hva du lærte.</li>
</ul>
<h3>Stoppene</h3>
<ul>{#each Object.entries(STOP_KINDS).filter(([id]) => id !== 'unknown') as [id, kind] (id)}<li><strong>{kind.name}.</strong> {kind.text}</li>{/each}</ul>
<h3>Trinn</h3>
<p>Når du har fullført en reise, åpnes neste trinn på den. Hvert trinn beholder reglene fra de forrige.</p>
<ul>{#each STEPS as item, i}<li class:now={step === i + 1}><strong>{item.name}.</strong> {item.text}</li>{/each}</ul>
<h3>Hva spillet lagrer</h3>
<p>Spørsmålene er vanlige kort i Atlas, og helst kort du har sett før. Svarene her påvirker ikke repetisjonene dine og teller ikke i fremgangen.</p>
<p>Første gang du fullfører et trinn på en reise, får du en trekiste. Spill gir høyst én kiste om dagen. Vinner du mer, kommer neste kiste dagen etter.</p>
<details><summary>Alle gjenstandene</summary><ul>{#each ITEMS as item (item.id)}<li><strong>{item.name}.</strong> {item.text}</li>{/each}</ul></details>

<style>
  h3{margin:18px 0 6px;font-size:16px}
  h3:first-child{margin-top:4px}
  ul{margin:0;padding-left:19px}
  li{margin-bottom:6px;font-size:15px;line-height:1.45}
  p{margin:0 0 8px;font-size:15px;line-height:1.45}
  .now::marker{content:'→ '}
  details{margin-top:14px}
</style>
