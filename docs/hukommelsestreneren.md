# Hukommelsestreneren

Hukommelsestreneren finner det du blander sammen, det du holder på å glemme og det som ikke vil sitte, og gir deg øving på akkurat det. Alt regnes ut på telefonen, av svarene som alt ligger der.

## Hvor den ligger

Under Deg → Fremgang → **Hukommelse**. Fremgang er stedet for det svarene dine viser, så dette er en del av den og ikke en ny fane. På I dag står høyst én linje, nederst på siden, og bare når den er til nytte:

- 5 kort eller flere er under 80 %, og dagens økt er gjort, eller
- 15 kort eller flere er under 80 %, også før økten, eller
- dagens økt er gjort, og to ting er byttet om minst tre ganger uten å være øvd på.

Linjen regnes ut et par sekunder etter at I dag er tegnet, og kommer til sist på siden, så den flytter ingenting.

## Delene

| Fil | Ansvar |
|---|---|
| `rule.js` | Det resten av appen trenger fra start: når et svar teller, hva som lagres om et galt svar, og huskeregelen til et kort. |
| `model.js` | Hva Atlas tror du husker: sjansen for hvert kort, summen, kurven og sjekken mot svarene. |
| `analysis.js` | Forvekslinger, kort som ikke sitter, kort som glipper, og kortene til en redningsrunde. |
| `exercises.js` | Øvingene, bygd av tekster som alt står i kunnskapspakken. |
| `record.js`, `store.js` | Lagringsposten og skrivingen av den. |
| `shelf.svelte.js` | Posten og analysen på skjermen. |
| `wording.js` | Setningene om tallene. |
| `Memory.svelte`, `Curve.svelte`, `Hooks.svelte`, `Training.svelte`, `PlaceMap.svelte` | Siden, kurven, huskereglene, øvingen og kartet. |

Bare `rule.js` lastes ved start. Resten hentes når siden åpnes eller når I dag har ro til å se etter.

## Hva som lagres om et galt svar

Før 1.18.0 sto det bare at svaret var feil. Nå får et galt svar i `reviews` ett av disse feltene i tillegg:

| Felt | Når |
|---|---|
| `given` | Det du skrev eller valgte, høyst 120 tegn. |
| `givenId` | Stedet du trykket på i kartet, eller flagget du valgte. |
| `givenPairs` | Linjene du trakk feil i «Koble sammen»: `[[par, valgt par]]`. |
| `nearAnswer` | Svaret var vist i en øving de siste tolv timene. Settes også på riktige svar. |

Eldre svar mangler feltene og virker som før, og eldre utgaver av Atlas ser bort fra dem. Forklaringer du vurderer selv, rekkefølger, historiske piler og lytteoppgaver lagres ikke slik. Svar i spill og quiz-off er ikke i historikken og er ikke med.

## Hva som blandes sammen

- Det du svarte, må navngi noe Atlas kjenner: svaret på et annet kort, et navn i biblioteket eller et svaralternativ. En skrivefeil i et navn godtas, med de samme reglene som når svar rettes. «Vet ikke» og tilfeldige bokstaver blir aldri et par.
- Årstall og tall gjelder bare innenfor samme emne. At to tall er like i to emner, betyr ingenting.
- Et par er det samme begge veier. Flere forsøk i samme quiz er én hendelse.
- **Én gang er ikke et mønster.** Fra to ganger står paret i listen. Det som har skjedd én gang, ligger for seg selv og sier at det kan være tilfeldig.
- Har bare den ene siden egne kort, er det ikke to ting som blandes, men et galt alternativ som frister. Da står spørsmålet i listen med det du svarte, og ikke det riktige svaret.
- Et par forsvinner når hvert av kortene det skjedde på, er besvart riktig uten hjelp i to senere quizer.

## Hva som ikke vil sitte

Et kort er bommet på minst fire ganger, på minst tre ulike dager, og minst halvparten av de seks siste svarene er feil. Det går ut igjen når de to siste svarene er riktige uten hjelp på to ulike dager. Nye forsøk i samme quiz teller ikke som nye bom.

## Hva du husker

Tallet bygger på modellen som også bestemmer når kortene kommer tilbake (FSRS). For hvert kort er sjansen for å svare riktig uten hjelp

`R = (1 + F · dager siden sist / stabilitet)^(−0,1542)`

der F er valgt slik at sjansen er 90 % når det er gått like mange dager som stabiliteten. Summen av sjansene er tallet på siden.

- **Spennet** er to standardavvik av summen (`Σ R(1−R)`). Er anslaget sjekket mot svarene dine, utvides spennet med det det har bommet.
- **Fra 20 kort** vises et tall. Med færre sier siden hvor mange du har.
- **Kurven** viser inntil 12 uker tilbake og 4 uker fram hvis du ikke repeterer. Den bygger på hvor godt hvert kort satt etter hvert svar, som står i loggen til det neste svaret. Mangler loggen, regnes det ut på nytt av vurderingene. Kurven kommer når det er gått en uke.
- **Sjekken** sammenligner det Atlas trodde rett før hver repetisjon, med hvordan det gikk, fra 50 repetisjoner. Svar med hint teller som ikke husket. Svar samme dag og forklaringer du vurderer selv, er ikke med. En gruppe vises fra 10 svar. Bommer anslaget mindre enn tre prosentpoeng, eller mindre enn tilfeldigheter forklarer, sier siden at det treffer.
- Sjekken endrer ikke repetisjonsplanen.

Usikkert ved tallet: modellen har verdier for folk flest, ekstraøving og spill er ikke med, og i flervalg kan man gjette riktig. Dette står på siden.

## Kort som glipper

Et kort glipper når det er til repetisjon og sjansen er under 80 %. Et kort som repeteres i tide, kommer aldri så langt ned, så med daglig øving er listen ofte tom. Siden sier også hvor mange som kommer under 80 % de neste sju dagene.

## Øvingene

**Redningsrunden** er en vanlig økt med inntil åtte av kortene som er lavest. Kort som røper svaret på hverandre, er ikke med. Det er heller ikke kort du har svart på eller sett svaret på de siste tolv timene.

**Forskjellen på to ting** har tre deler. Først spør den hva som skiller dem, så du må tenke før du får svaret. Så sorterer du spørsmål, beskrivelser eller steder på kartet til den ene eller den andre. Til slutt står de ved siden av hverandre med forklaringene fra pakken.

**En annen vei** til et kort som ikke sitter, begynner med forklaringen. Så kommer kortet fra en annen kant: svaret er gitt og du skal finne spørsmålet, eller du får én linje av en kobling, to av hendelsene i en rekkefølge eller stedet på kartet. Til slutt kan du skrive en huskeregel.

Alle tekster er spørsmål, forklaringer og innføringer fra pakken, med de samme kildene. Hukommelsestreneren skriver ingen fakta selv. En sortering bruker bare spørsmål der det ene er svaret og det andre blir rettet som galt.

## Når et svar flytter repetisjonsplanen

> Av øvingene her er det bare redningsrunden som kan flytte neste repetisjon, og bare når du svarer uten hjelp på et kort som er til repetisjon.

Regelen er `countsAsReview` i `rule.js`, og den gjelder alle økter:

1. Det første svaret på et kort starter planen, som før.
2. Har svaret vært vist i en øving de siste tolv timene, lagres svaret som øving. Kortet står fortsatt til repetisjon. Er svaret feil, flyttes heller ingenting.
3. Er kortet alt talt de siste tolv timene, lagres det som øving. Slik telles et kort aldri to ganger samme dag, heller ikke når det ligger både i dagens økt og i en redningsrunde.
4. I en redningsrunde må kortet også være til repetisjon, og svaret må være gitt uten hint og uten «Jeg vil lære dette først». Ellers er det øving.
5. Et galt svar uten hjelp på et kort som er til repetisjon, teller som i dagens økt. Da var kortet glemt, og det kommer tilbake dagen etter.

Den korteste ventetiden i planen er ett døgn, så regel 2 og 3 holder aldri igjen et kort som er til repetisjon av andre grunner enn at svaret nettopp er vist.

Sammenligning av to ting og «En annen vei» skriver bare i sin egen post. De lagrer ingen svar, og teller ikke i fremgangen, dager på rad eller kister.

## Lagringsposten

Én post i `settings`: `{id: 'hukommelse', version: 1, hooks, trained, seen, run, runEnded}`. Den følger med i kopien.

- `hooks`: huskereglene, `{key, cards, label, text, at}`. Høyst 300 tegn, vises bare etter svaret. Sletting etterlater nøkkelen uten ord.
- `trained`: når noe sist ble øvd på, og hvordan det gikk.
- `seen`: kort der svaret er vist, i to døgn.
- `run`: øvingen som er i gang. Hvert steg lagres før skjermen endres. Øvingen bygges på nytt av ID-ene, og kan den ikke bygges etter nytt innhold, sier den fra.

Posten leses felt for felt; en skadet del droppes. En post fra en nyere utgave røres ikke. **Sammenslåing**: for hver huskeregel gjelder den siste endringen, også når den er en sletting. En øving som er avsluttet på den ene telefonen, kommer ikke tilbake fra den andre.

## Åpne spørsmål

Øvingen melder fra om spørsmålet på skjermen, også når den er satt på pause, så leksikonet spør før du slår opp noe mens det står åpent.

## Fart

20 000 svar regnes ut på omtrent 0,1 sekund i testene, og på 67 millisekunder i simulatoren. En ekte telefon er tregere. Resultatet beholdes til svarene endrer seg, og høyst i ett minutt.

## Beslutninger som skal holde

- Ingen ny fane, og høyst én linje på I dag.
- Siden sier bare det som kan telles i svarene. Én gang er ikke et mønster, og for få svar gir ikke et tall.
- Et svar flytter planen én gang, og bare når det er hentet fram fra hukommelsen.
- Huskeregler vises aldri før svaret.
- Øvingene skriver ingen egne fakta.
