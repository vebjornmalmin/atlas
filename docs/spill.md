# Spill-fanen

Spill er stedet for spill man spiller alene. Quiz-off er et spill mot andre og har sin egen fane. Fanene er I dag, Atlas, Spill, Quiz-off og Deg, i den rekkefølgen.

Delene som er felles for spillene, ligger i `src/lib/games/`:

| Fil | Ansvar |
|---|---|
| `registry.js` | Spillene som finnes: navn, én linje, tegning, varighet, komponenten og linjen om et påbegynt spill. |
| `ids.js` | Bare ID-ene, så kistene kan lese dem uten å laste spillene. |
| `questions.js` | Kortstokken: hvilke kort et spill kan bruke, hvilket som trekkes, hint og retting. |
| `QuestionPanel.svelte`, `AnswerPanel.svelte` | Spørsmålet før svaret, og svaret med forklaring og kilder. |
| `record.js` | Lagringsposten, lik for alle spill, med kontroll og sammenslåing. |
| `rewards.js` | Kister fra spill, høyst én om dagen. |
| `draft.js` | Et skrevet svar som ikke er sendt, til appen åpnes igjen. |
| `sound.js` | Lydene. Bygger på lydene til kistene. |
| `Sheet.svelte` | Et ark over spillet, til regler og lister. |
| `Spill.svelte`, `Motif.svelte` | Startsiden og tegningene på den. |

## Legge til et spill

1. Lag `src/lib/<spill>/` med reglene i `.js` og skjermene i Svelte.
2. Legg ID-en i `ids.js`. Den er en del av lagringsposten og kistenes protokoll, så den endres aldri.
3. Legg spillet i `registry.js`, og tegn et motiv i `Motif.svelte`.
4. Komponenten får egenskapene under. Startsiden, «Fortsett», kopier, sammenslåing og tilbakemelding virker da av seg selv.
5. Et spill trenger ikke spørsmål. Go bruker bare posten, kistene, lydene, arket og startsiden.
6. Et spill vises først når det kan spilles. Det finnes ingen «kommer snart».

| Egenskap | Innhold |
|---|---|
| `db` | Databasen. Den kan bli byttet ut hvis telefonen lukker forbindelsen, så les den hver gang. |
| `data`, `maps`, `reviews`, `knownNames`, `index` | Kunnskapspakken, kartene, svarhistorikken og det rettingen trenger. |
| `look`, `sound`, `onsound(på)` | Stilen, og om lyd er på (Deg → Innstillinger → Lyd i spill). |
| `reward(nøkkel)` | Snippet som viser kisten når den er gitt. |
| `chestsOn` | Om kister er slått på. |
| `onwin()` | Kalles etter at en seier er lagret, så kisten regnes ut. |
| `onpractise(kort, tittel)` | Starter en vanlig quiz med kortene. |
| `onunit(emne)` | Åpner emnet i Atlas. |
| `onread(side)` | Åpner et hvilket som helst oppslag i Atlas, også et emne som `unit:<emne>`. |
| `onfail(feil)` | Lagring gikk ikke. Forbindelsen åpnes igjen, og feilen logges. |
| `onstate({playing, card, …})` | Hva som vises. `playing` skjuler fanelinjen; resten følger med tilbakemeldingen. |
| `onclose()` | Tilbake til startsiden. |

## Spørsmålene

`createDeck({targets, reviews, recent, knownNames, index})` lages én gang når spillet åpnes. Et spill som trenger andre kort enn kjernekortene, gir dem med som `extra`. De må ha fire faste svar eller et kort skrevet svar.

- **Kortene** er kjernekort med fire faste alternativer eller et kort skrevet svar, de samme som quiz-off bruker. Forklaringskort er ikke med. Emnet Holocaust er ikke med i spill.
- **`pick`** trekker ett kort. Ønskene er fag, emne, trinn, svarform, tema, kort som er brukt, og tekst som alt er lest. Finnes det ikke noe som passer, slippes ønskene i denne rekkefølgen: svarform, trinn, tekst som avslører svaret, fag, og til sist at kortet ikke skal komme to ganger.
- **`among`** begrenser trekningen til et sett med kort-ID-er, for eksempel kortene om et sted i Erobringen. Det ønsket slippes aldri, så svaret kan bli `null`.
- **Kort man har møtt** trekkes i sju av ti tilfeller når det finnes både kjente og nye. Blant de kjente teller et kort man bommet på sist fire ganger, og et kort som er lenge siden, opptil tre. Et kort fra i dag teller en femtedel.
- **Kort fra de siste spillene** (`recent`, 120 stykker) teller en tolvdel, så to spill på rad ikke blir like.
- **Avsløringer.** `shown` er all tekst spilleren kan ha lest i spillet. Et kort som får svaret sitt derfra, blir ikke stilt.
- **Retting** er den vanlige (`gradeAnswer`), med skrivefeil og avrundede årstall godtatt og forklart. Et skrevet svar retteren ikke kjente igjen, kan godkjennes av spilleren. Da skal det ikke koste noe, og ikke gi noe.
- **`question`** sier aldri hvilket alternativ som er riktig. Forklaring og kilder kommer etter svaret.

**Spill endrer aldri repetisjonsplanen eller svarhistorikken.** De leser historikken for å velge kort. Vil spilleren øve videre, starter spillet en vanlig quiz, og den lagres som andre quizer.

## Lagringsposten

Én post per spill i `settings`: `{id: 'game:<spill>', version, run, wins, best, recent, finished, updatedAt}`.

- `run` er det påbegynte spillet, eller `null`. Formen er spillets egen, men den har `id`, `updatedAt` og `resume`, som er linjen startsiden viser.
- `wins` er seire som kan gi kiste: `{key, at, label}`. Nøkkelen er fast, for eksempel `game:ekspedisjonen:silkeveien:1`.
- `best` er det beste per bane. `rank` avgjør hva som er best, og `cleared` er høyeste fullførte trinn.
- `finished` er de siste 30 resultatene.

Hvert steg lagres før noe beveger seg på skjermen. Posten leses felt for felt; en skadet del droppes, og resten beholdes. Et påbegynt spill kontrolleres av spillet selv (`readRun`). Kan det ikke brukes, sier spillet fra. En post fra en nyere utgave røres ikke.

**Sammenslåing** av to telefoner: alle seire og resultater beholdes, det beste er det beste av begge, og spillet som ble spilt sist, fortsetter. Et spill som er ferdig på den ene, kommer ikke tilbake fra den andre. Et spill som har flere ting i gang samtidig, legger dem i `run.open` som `{n, updatedAt, …}`. Da beholdes delene fra begge telefonene, unntatt dem som står som ferdige i `best`. Regelen gjelder alle poster som begynner med `game:`, også for spill som kommer senere.

## Kister

En seier gir en trekiste første gang, gjennom den samme protokollen som ellers. Spill gir høyst én kiste om dagen til sammen. Vinner man to ganger samme dag, kommer den andre kisten dagen etter, og så videre. En vanlig økt gir en sølvkiste eller gullkiste, så læring lønner seg alltid bedre.

## Beslutninger som skal holde

- Quiz-off beholder sin egen fane. Spill er for det man spiller alene.
- Bare spill som finnes, vises.
- Spill rører ikke repetisjonsplanen, svarene eller fremgangen.
- Høyst én kiste om dagen fra spill til sammen, og ingenting fortjent går tapt.
- Et galt svar viser alltid forklaringen.
