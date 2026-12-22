<script>
  // The rules, with the numbers the game uses.
  import {LANDS, REGIONS} from './lands.js';
  import {RULES, STEPS} from './engine.js';
  import {books} from './sides.js';
  let {step = 0} = $props();
</script>

<h3>Målet</h3>
<p>Fire lag åpner biblioteker rundt om i verden: du, Karavanen, Observatoriet og Trykkeriet. Den som kan mest om et sted, får ha biblioteket der. Etter {RULES.rounds} runder vinner den som har flest poeng. Har noen {RULES.half} av de {LANDS.length} landene før det, er spillet over med en gang.</p>
<ul>
  <li>Hvert land gir 1 poeng.</li>
  <li>Har du alle landene i en av de {REGIONS.length} regionene, får du 2 poeng til og 1 bok mer i hver runde. De største regionene gir 3 poeng og 2 bøker.</li>
</ul>
<h3>Runden din</h3>
<ul>
  <li>Du har {RULES.tries} forsøk. Hvert forsøk er ett spørsmål om et land ved siden av et du har, eller over en sjørute.</li>
  <li>Svarer du riktig på begge, får du ett forsøk til.</li>
  <li>Et riktig svar tar 1 bok fra biblioteket der. Når det er tomt, er landet ditt. I ledige land holder det med ett riktig svar.</li>
  <li>Et hardt spørsmål teller som to riktige svar.</li>
  <li>Et galt svar koster forsøket og 1 bok. Er sekken tom, tas boka fra biblioteket du gikk ut fra, hvis det har mer enn én.</li>
  <li><strong>Kort du bommer på, kommer igjen</strong>, i det samme landet eller et annet sted senere. Da teller det dobbelt.</li>
</ul>
<h3>Bøkene</h3>
<p>Du starter med {books(RULES.purse)} og får minst 1 i hver runde. Bruk dem, eller spar:</p>
<ul>
  <li>1 bok styrker et av landene dine. Hvert bibliotek har plass til {RULES.most}, og det trengs like mange riktige svar for å ta det.</li>
  <li>1 bok gir et hint. Har du et land som hjelper i faget, er det første hintet gratis.</li>
  <li>{books(RULES.more)} gir ett forsøk til, én gang i hver runde.</li>
  <li>I {RULES.crates} av de ledige landene står en bokkasse med {books(RULES.crate)} til den som kommer først.</li>
</ul>
<h3>De andre</h3>
<p>De spiller etter tur når du er ferdig, etter de samme reglene. De svarer ikke på ekte spørsmål, men har en fast sjanse for å svare riktig. Den står under stillingen. De små merkene på kartet viser hvor de vil gå neste gang. Planen endres bare hvis veien blir stengt. Ingen kan ta det siste landet fra noen.</p>
<h3>Trinn</h3>
<p>Når du vinner, åpnes neste trinn. Hvert trinn beholder reglene fra de forrige.</p>
<ol>{#each STEPS as item, i}<li class:now={step === i + 1}>{item.text}</li>{/each}</ol>
<h3>Hva spillet lagrer</h3>
<p>Spørsmålene er vanlige kort i Atlas, og helst kort du har sett før. Svarene her påvirker ikke repetisjonene dine og teller ikke i fremgangen.</p>
<p>Første gang du vinner på et trinn, får du en trekiste. Spill gir høyst én kiste om dagen. Vinner du mer, kommer neste kiste dagen etter.</p>
<h3>Kartet</h3>
<p>Landene er samlet i grupper som ligger ved siden av hverandre. Gruppene er laget for spillet og sier ingenting om hvem som styrer hva. Grensene er de som finnes i kartdataene fra Natural Earth. De viser hvordan områdene styres i praksis, og tar ikke stilling til omstridte grenser.</p>

<style>
  h3{margin:18px 0 6px;font-size:16px}
  h3:first-child{margin-top:4px}
  ul,ol{margin:0 0 8px;padding-left:20px}
  li{margin-bottom:6px;font-size:15px;line-height:1.45}
  p{margin:0 0 8px;font-size:15px;line-height:1.45}
  .now{font-weight:700}
</style>
