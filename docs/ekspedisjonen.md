# Ekspedisjonen

En reise med veivalg, proviant og gjenstander. En hel reise tar 10–15 minutter og kan legges bort når som helst. Koden ligger i `src/lib/expedition/`:

| Fil | Ansvar |
|---|---|
| `routes.js` | De fire reisene: steder, kilder, fag, voktere. |
| `map.js` | Kartet med stopp og stier, laget fra et frø. |
| `engine.js` | Reglene, trinnene, lagringen og resultatet. |
| `items.js`, `events.js` | Gjenstandene og hendelsene. |
| `land.js`, `Land.svelte` | Landskapet bak stoppene. |
| `RouteMap.svelte` | Ruten på et ekte kart. |
| `Expedition.svelte` | Selve spillet. De andre Svelte-filene er skjermene i det. |

Reglene er rene funksjoner: `act(reise, handling, kortstokk)` gir en ny reise. Det som vises, det som lagres og det som testes, er derfor det samme.

## Reisene

| Reise | Rute | Mest om |
|---|---|---|
| Silkeveien | Chang’an til Antiokia | verden utenfor Europa, verdenshistorie, geografi |
| Langs norskekysten | Oslo til Nordkapp | norgeshistorie, geografi, litteratur |
| Oldtidens Middelhav | Athen til Roma | verdenshistorie, ideer, medisin |
| Til Månen og videre | Florida til heliopausen | romfart, naturvitenskap, teknologi |

Hver reise har 14 stopp på 14 virkelige steder. Setningen om et sted er kontrollert mot kilden som står ved siden av den i `routes.js`: Store norske leksikon, og Wikipedia for fire steder leksikonet ikke dekker. Kontrollert 22. desember 2026. Kildene vises i spillet. Menneskene på veien og det som hender, er oppdiktet, og det står i appen. Ruten på kartet er en av flere mulige, og stedene var ikke like store samtidig; det står også.

## Reglene

- **Kartet** har tre etapper med fem, fem og fire stopp. Det siste på hver etappe er en vokter. Alle stopp kan nås, alle fører videre, og stiene krysser ikke hverandre. Det er aldri mer enn to stopp på rad uten spørsmål. Hver etappe har et marked tidlig og et hvilested rett før vokteren.
- **Man ser** hva de neste stoppene er, med fag, men ikke hva som ligger bak dem. Vokterens emne vises hele veien.
- **Proviant** er livet. Man starter med 8 og har plass til 10. Et galt svar koster 3, på et hardt spørsmål 4. Er den tom, stanser reisen.
- **Kort man bommer på, kommer igjen.** Det skjer på et vanlig spørsmål, når minst ett annet spørsmål er besvart imellom, på et hvilested, og først hos en vokter. Riktig gir tilbake det kortet kostet. Det man ikke har plass til, blir mynter. Galt igjen koster 1, og ingenting på et hvilested.
- **Mynter** fås for riktige svar: 2 på et vanlig, 4 på et hardt og 1 hos en vokter. Med hint blir det ingen.
- **Harde spørsmål** gir også valget mellom to gjenstander, hvis svaret kom uten hjelp.
- **En vokter** stiller tre spørsmål om ett emne, og de blir vanskeligere. Ett galt svar er lov. Flere koster 6 proviant. Er alt riktig, får man 2. Den som passerer, får velge en gjenstand.
- **Sekken** har plass til fem gjenstander. Er den full, må man velge hva som blir igjen.
- **Tilfeldigheter** avgjøres av reisens frø. Å lukke appen og prøve igjen gir det samme.
- **Trinn 1–5** åpnes ett om gangen for hver reise. Trinn 2 gir 2 proviant mindre fra start og litt vanskeligere kort, trinn 3 mindre av å hvile, trinn 4 ett spørsmål til hos vokterne og vanskeligere kort, og trinn 5 dyrere feil på vanlige spørsmål.

Reglene og alle gjenstandene står i appen, med tallene fra `RULES`.

## Balansen

Målet er at den som svarer riktig på 70 %, kommer fram på omtrent halvparten av reisene på trinn 1, og at 90 % nesten alltid holder. Tallene er fra `node scripts/simulate-expedition.mjs 4000`, med spillere som tar vanlig fornuftige valg. Et kort som kommer igjen, huskes i halvparten av tilfellene der det ellers ville vært feil.

| Svarer riktig på | 50 % | 60 % | 70 % | 80 % | 90 % |
|---|---|---|---|---|---|
| Trinn 1 | 17 % | 33 % | 56 % | 77 % | 93 % |
| Trinn 2 | 11 % | 27 % | 49 % | 72 % | 92 % |
| Trinn 3 | 11 % | 24 % | 46 % | 71 % | 92 % |
| Trinn 4 | 4 % | 13 % | 29 % | 56 % | 86 % |
| Trinn 5 | 2 % | 8 % | 26 % | 53 % | 84 % |

De fire reisene ligger innenfor tre prosentpoeng fra hverandre på trinn 1. Med helt tilfeldige valg blir 70 % til 52 %, så valgene betyr noe, men kunnskapen betyr mest. Huskes ingenting av forklaringene, blir 70 % til 53 %. En reise ved 70 % har i snitt 14 spørsmål, og to til tre av dem kommer igjen. Trinn 5 er simulert med 1000 reiser per rute, resten av de fem trinnene med 1000 og enkeltrutene med 4000.

Simuleringen vet ikke hvor vanskelig et kort er. På de høyere trinnene er kortene også vanskeligere, så for et menneske er forskjellen større enn tabellen viser.

En test spiller 4000 reiser per svarprosent og feiler hvis 70 % havner utenfor 45–65 %, 90 % under 92 % eller 50 % over 30 %.

**Gjenstandene** er prøvd én og én som den første i sekken, ved 70 %. Andelen som kommer fram, går fra 51 til 68 %. Amuletten (68 %) og vannsekken (65 %) ligger øverst, resten mellom 51 og 60 %. Noen av de laveste gjør mer for et menneske enn for simuleringen, som ikke bruker det kompasset viser, og ikke velger fag etter hva den kan.

## Lagring

Reisen er `run` i posten `game:ekspedisjonen` (se `docs/spill.md`), med kartet, stedet, sekken og skjermen den står på. Alle skjermer kan åpnes igjen, også et svar som er vist, men ikke lagt bak seg. En skadet reise åpnes ikke halvveis; den fjernes, og appen sier at resultatene er i behold. Er et kort borte fra Atlas, stilles et annet.

Et ferdig resultat blir liggende til det er sett, så det ikke går tapt om appen lukkes i det reisen er over.

## Beslutninger som skal holde

- Å komme tilbake til det man bommet på, er selve spillet. Nye regler må ikke gjøre det mindre viktig.
- Hva et galt svar koster, og hva som er usikkert, står på skjermen før man velger.
- Det finnes ingen klokke. Rolig tempo, ingen nedtelling, ingenting tapt ved å ta pause.
- Ingen gjenstand skal alltid være riktig valg. Endres en gjenstand, kjøres simuleringen på nytt.
- Alt som står som fakta om et sted, har en kilde. Det oppdiktede inneholder ingen påstander om virkeligheten.
- Svar i spillet lagres ikke i historikken. «Øv i en vanlig quiz» gjør det.
