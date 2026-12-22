# Erobringen

Et strategispill på verdenskartet for én. Riktige svar gir land. Et spill tar 10–20 minutter og kan legges bort når som helst. Koden ligger i `src/lib/erobringen/`:

| Fil | Ansvar |
|---|---|
| `lands.js` | De 41 landene i ti regioner: hvilke land på kartet de består av, faget de hjelper i, naboene og sjørutene. |
| `countries.js` | Landskodene på kartet og navnene på norsk. |
| `shapes.js`, `Board.svelte` | Brettet, tegnet fra verdenskartet Atlas alt har. |
| `questions.js` | Hvilket spørsmål som hører til et land. |
| `engine.js` | Reglene, rundene, lagringen og resultatet. |
| `rivals.js` | De tre andre: hva de vil, hva de bruker bøkene på og hvor ofte de svarer riktig. |
| `sides.js`, `theme.css` | Formene, fargene og setningene om det som skjer. |
| `Erobringen.svelte` | Selve spillet. De andre Svelte-filene er skjermene i det. |

Reglene er rene funksjoner: `act(spill, handling, kortstokk)` gir et nytt spill. Det som vises, det som lagres og det som testes, er derfor det samme.

## Rammen

Det er ingen hærer her. Fire lag åpner biblioteker rundt om i verden, og den som kan mest om et sted, får ha biblioteket der. Motspillerne er oppdiktede lag (Karavanen, Observatoriet og Trykkeriet), ikke land eller folk. Ordene krig, angrep og fiende brukes ikke; en test passer på det.

Landene på brettet er grupper av land som ligger ved siden av hverandre. Gruppene er laget for spillet og sier ingenting om hvem som styrer hva. Omstridte områder ligger i samme gruppe som området de er omstridt med, så langt kartet tillater det: Israel og Palestina, Serbia og Kosovo, Marokko og Vest-Sahara, Kypros og Nord-Kypros, Somalia og Somaliland. Taiwan ligger med Japan og Korea. Falklandsøyene og de franske områdene i sør er tegnet, men er ikke med i spillet. Fransk Guyana er i kartdataene en del av Frankrike, og ligger her sammen med naboene sine.

Grensene er de som finnes i `public/maps/world.json`, fra Natural Earth. De viser hvordan områdene styres i praksis, også der det er omstridt, som på Krim. Forbeholdet i `docs/map-sources.md` gjelder også her, og det står i reglene i appen.

Kort om massedrap, slavehandel og kriger som fortsatt er åpne sår, brukes ikke i dette spillet (`LEFT_OUT` i `questions.js`). De hører hjemme i Atlas, men ikke som prisen på et land. Emnet Holocaust er ikke med i noe spill.

## Reglene

- **Start.** Du velger ett av tre steder og får et land til ved siden av. De andre begynner et annet sted.
- **Målet** er flest poeng etter 10 runder. Et land gir 1 poeng. En hel region gir 2 poeng til, og 3 hvis den har mer enn fire land. Den som får 21 av de 41 landene, vinner med en gang. Står det likt på topp, vinner du.
- **En runde** har to forsøk. Hvert forsøk er ett spørsmål om et land man kan nå over land eller med en sjørute. To riktige gir ett forsøk til.
- **Bibliotekene** har én til tre bøker, og det trengs like mange riktige svar for å ta dem. Et hardt spørsmål teller dobbelt. Blir det et svar til overs, starter det nye biblioteket med to bøker.
- **Et galt svar** koster forsøket og 1 bok fra sekken. Er den tom, tas boka fra biblioteket man gikk ut fra, hvis det har mer enn én. Forklaringen kommer alltid.
- **Kort du bommer på, kommer igjen:** i det samme landet når minst ett annet spørsmål er besvart, eller et annet sted når det er gått tre. Da teller det dobbelt.
- **Bøker** får man 1 av i hver runde, og flere for hele regioner. De brukes til å styrke et land (1), til et hint (1) eller til ett forsøk til (2, én gang i hver runde). Fem ledige land har en bokkasse med 2 bøker til den som kommer først.
- **Fag.** Hvert land hjelper i ett fag. Har du et slikt land, er det første hintet i faget gratis. Alle 18 fagene har minst to land.
- **De andre** følger de samme reglene: samme inntekt, samme priser, samme antall forsøk. Hvor de vil gå neste gang, vises på kartet. De endrer bare planen hvis veien er blitt stengt.
- **Ingen** kan ta det siste landet fra noen.
- **Trinn 1–5** åpnes ett om gangen. De andre svarer bedre på hvert trinn (60, 63, 66, 69 og 72 % på vanlige spørsmål, 15 prosentpoeng lavere på harde, 5 høyere i fag de har hjelp i). Fra trinn 3 er kortene vanskeligere, på trinn 4 starter de andre med ett land til, og på trinn 5 med to bøker til.

Reglene og tallene står i appen, hentet fra `RULES`, `STEPS` og `chanceOf`.

### De tre andre

| | Går helst til | Bruker bøkene på |
|---|---|---|
| Karavanen | ledige land med mange veier videre | ett forsøk til |
| Observatoriet | land som fyller en region | å styrke det den har, mest i hele regioner |
| Trykkeriet | land hos den som leder, og i andres hele regioner | ett forsøk til. Tar harde spørsmål mot sterke biblioteker |

## Spørsmålene

Kortene er de samme som i de andre spillene (`docs/spill.md`). For hvert land finnes fire slags, og de trekkes i forholdet 6 : 2 : 3 : 2 når det er nok av dem:

1. **Om stedet:** spørsmålet nevner landet, en by, et folk eller en hendelse der.
2. **Hovedsteder** i landene der, med fire svar fra samme del av verden. Kortet beholder ID-en sin, så historikken teller, og «øv videre» åpner det vanlige kortet.
3. **Denne delen av verden:** emner som hører til, for eksempel Vest-Afrikas historie. Nevner kortet et sted i en annen region, regnes det ikke med.
4. **Faget** landet hjelper i.

Er det færre enn fem kort av et slag, trekkes det sjeldnere, så det samme ikke kommer i hvert spill. Navnet på landet står over spørsmålet. Et kort der svaret er stedet selv, brukes derfor ikke der. Kort fra de siste spillene venter til det ikke er andre.

Noen steder har Atlas få kort om selve stedet, for eksempel Afrikas horn, Øst-Afrika, New Zealand og Karibia. Der kommer de fleste spørsmålene fra emnene om verdensdelen og fra faget. Nye kort om disse stedene blir med av seg selv.

## Kilder

- **Brettet:** landene og grensene fra verdenskartet. Naboene over land er nøyaktig grensene i kunnskapspakken (`borders`), som er regnet ut fra det samme kartet, og en test sammenligner dem. De 19 sjørutene er valgt for spillet.
- **Setningen om hvert land** har en kilde som vises i appen: et kort i Atlas med kildene det har, eller Store norske leksikon for åtte av landene. De åtte er lest 22. desember 2026.
- Kartet er tegnet i Millers projeksjon. Den gir små land i nord plass nok til å trykkes på, uten å gjøre Grønland like stort som Mercator gjør.

## Balansen

Målet er at den som svarer riktig på 70 %, vinner mellom halvparten og to tredeler av spillene på trinn 1, at 90 % vinner ni av ti, og at trinn 5 er en virkelig prøve. Tallene er fra `scripts/simulate-erobringen.mjs`, med spillere som tar vanlig fornuftige valg. På harde spørsmål svarer de riktig 15 prosentpoeng sjeldnere, og et kort som kommer igjen, huskes i halvparten av tilfellene der det ellers ville vært feil.

| Svarer riktig på | 50 % | 60 % | 70 % | 80 % | 90 % |
|---|---|---|---|---|---|
| Trinn 1 | 40 % | 53 % | 66 % | 76 % | 88 % |
| Trinn 2 | 34 % | 48 % | 60 % | 71 % | 84 % |
| Trinn 3 | 26 % | 41 % | 51 % | 63 % | 80 % |
| Trinn 4 | 21 % | 32 % | 39 % | 52 % | 67 % |
| Trinn 5 | 15 % | 23 % | 32 % | 44 % | 56 % |
| Trinn 1 med tilfeldige valg | 6 % | 10 % | 15 % | 25 % | 34 % |
| Trinn 1 uten harde spørsmål | 37 % | 45 % | 60 % | 68 % | 82 % |
| Trinn 1 uten å styrke | 26 % | 37 % | 47 % | 55 % | 75 % |
| Trinn 1 uten å kjøpe forsøk | 44 % | 55 % | 66 % | 79 % | 90 % |
| Trinn 1, kjøper bare forsøk i siste runde | 46 % | 60 % | 70 % | 83 % | 92 % |
| Trinn 1, husker ikke forklaringene | 21 % | 35 % | 56 % | 72 % | 88 % |

Hvert tall er fra 700 spill, så det kan være et par prosentpoeng feil. Valgene betyr mye: Med tilfeldige valg vinner den som svarer riktig på 70 %, bare 15 % av spillene. Å styrke land og å ta harde spørsmål er verdt noe for alle. Et kjøpt forsøk lønner seg best i siste runde. Den som alltid kjøper når det er råd, vinner ikke oftere enn den som lar være.

Et spill ved 70 % har i snitt 29 spørsmål, og sju av dem er kort som kommer igjen. Man mister rundt åtte land underveis, og hvert femte spill er over før runde 10. Poengene på trinn 1 blir i snitt 20 til deg, 14 til Observatoriet, 9 til Karavanen og 8 til Trykkeriet. Alle tre vinner noen ganger, Observatoriet oftest.

En test spiller 500 spill per svarprosent på trinn 1 og feiler hvis 50 % vinner mer enn 45 %, 70 % havner utenfor 48–70 %, eller 90 % vinner mindre enn 80 %. En annen krever at fornuftige valg vinner klart oftere enn tilfeldige, og at 90 % vinner mellom 35 og 80 % på trinn 5.

Simuleringen vet ikke hvor vanskelig et kort er, bruker ikke hint og velger ikke land etter hva den kan. Balansen er ikke prøvd med ekte spillere.

## Lagring

Spillet er `run` i posten `game:erobringen` (se `docs/spill.md`), med brettet, sekkene, planene, kortene som venter og skjermen det står på. Runden til de andre lagres ferdig før den vises. Lukkes appen midt i avspillingen, ligger resultatet klart som tekst. Et skadet spill åpnes ikke halvveis; det fjernes, og appen sier at resultatene er i behold. Er et kort borte fra Atlas, stilles et annet om det samme landet.

En seier gir én trekiste for hvert trinn, etter den vanlige regelen.

## Beslutninger som skal holde

- Spillet handler om å spre kunnskap, ikke om land som tar hverandre. Nye ord og figurer må passe i den rammen.
- De andre får ingen skjulte fordeler. Sjansen deres, planene, bøkene og reglene de følger, står i appen.
- Det finnes alltid en annen vei enn å treffe en liten form på kartet: listen over land, eller et trykk i nærheten av merket.
- Farge er aldri det eneste skillet mellom lagene. Hvert lag har sin egen form.
- Et kort man bommer på, kommer igjen og er verdt mer da. Det skal alltid lønne seg å ha lest forklaringen.
- Endres et tall i `RULES`, `CHANCE` eller valgene til de andre, kjøres simuleringen på nytt.
- Svar i spillet lagres ikke i historikken. «Øv i en vanlig quiz» gjør det.
