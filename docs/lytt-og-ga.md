# Lytt og gå

Atlas kan brukes uten å se på skjermen: artikler og dagens emner leses opp, og en runde stiller spørsmål, gir tid til å tenke og sier svaret. Alt skjer på telefonen, med stemmen den alt har. Ingen nettjeneste, ingen lydfiler og ingen nye avhengigheter. Koden ligger i `src/lib/lytt/` og lastes først når skjermen åpnes.

| Fil | Ansvar |
|---|---|
| `numbers.js` | Norske tallord: tall, årstall, ordenstall, desimaler, tiår og romertall. |
| `spoken.js` | Gjør skrevet tekst om til ord som skal høres. |
| `sentences.js` | Deler en tekst i setninger. |
| `parts.js`, `script.js` | Hva som leses opp fra en artikkel, og i hvilken rekkefølge. |
| `today.js` | Hvilke emner som er dagens. |
| `questions.js` | Hvilke kort som kan høres, og hvilke en runde stiller. |
| `round.js` | Gangen i en runde, og hva som ble kunnet. |
| `speaker.js` | Sier én setning, og tåler feilene i Safari. |
| `player.js` | Går fra setning til setning, med pause, hopp og fart. |
| `voices.js`, `awake.js` | Valg av stemme, og å holde skjermen på. |
| `record.js`, `store.js` | Det som lagres. |
| `Lytt.svelte` og de andre | Skjermene. |

Musikkquizen, der du kjenner igjen et verk eller et tema, er noe annet. Den ligger i `src/lib/listening/` og `ListeningQuiz.svelte`, og heter «Ekte innspillinger» og «Kjenn igjen temaet» i «Lag en quiz». Der lytter du til musikk for å svare. For at de to ikke skal blandes, heter merkelappen over musikkspørsmålene nå «Hør musikken», og bare opplesingen heter Lytt.

## Hva iPhone kan og ikke kan

Dette er det løsningen bygger på. «Kilde» er dokumentasjon eller kildekode, «målt» er prøvd i simulatoren, og «antatt» er verken det ene eller det andre.

| Spørsmål | Svar | Grunnlag |
|---|---|---|
| Hvilke stemmer finnes? | 68 i alt i simulatoren, men bare én norsk: Nora i den minste utgaven (`com.apple.voice.super-compact.nb-NO.Nora`). Safari gir nettsider bare systemstemmene. Finere stemmer som er lastet ned, vises ofte ikke. | Målt; [WebKit-feil 290497](https://bugs.webkit.org/show_bug.cgi?id=290497), [Readium](https://github.com/readium/speech/blob/main/docs/WebSpeech.md) |
| Kan standardstemmen leses av? | Nei. Alle stemmer sier at de er standard, så valget gjøres av språket og navnet. | Kilde: [WebKit](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/platform/cocoa/PlatformSpeechSynthesizerCocoa.mm) |
| Må opplesingen startes med et trykk? | Ja, første gang i hvert besøk. Uten trykk skjer det ingenting, og ingen feil meldes. | Kilde: [WebKit](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/Modules/speech/SpeechSynthesis.cpp) |
| Hva skjer når skjermen låses eller en annen app åpnes? | I simulatoren fortsetter stemmen: 82 sekunder med låst skjerm og 17 sekunder bak hjem-skjermen, uten avbrudd, med tidsur som går et par sekunder om gangen. På en ekte telefon kan iOS legge appen i dvale, og det er meldt at stemmen stopper ved låsing selv i vanlige apper. **Uvisst til det er prøvd på telefonen.** | Målt; [Apples forum](https://developer.apple.com/forums/thread/849627) |
| Blir lange tekster kuttet? | Ikke i simulatoren: 1091 tegn ble lest i ett strekk. Atlas leser likevel én setning om gangen, for å kunne markere, hoppe og fortsette. | Målt |
| Virker `pause()` og `resume()`? | Fire sekunders pause virket i simulatoren. Det er meldt feil der stemmen ikke lar seg starte igjen, så de brukes ikke. Pause stopper setningen, og Fortsett begynner den på nytt. | Målt; [WebKit-feil 217599](https://bugs.webkit.org/show_bug.cgi?id=217599) |
| Kommer `onend` alltid? | Nei. Det er meldt at den kan utebli, og at alt etterpå da blir stående i kø til `cancel()`. Hendelser kan også gå tapt rett etter `cancel()`: i simulatoren kom verken `onstart` eller `onboundary` for setningen som ble sagt med en gang etterpå. | Målt; [WebKit-feil 321436](https://bugs.webkit.org/show_bug.cgi?id=321436), [238189](https://bugs.webkit.org/show_bug.cgi?id=238189) |
| Kan skjermen holdes på? | Ja, i en hjem-skjerm-app fra iOS 18.4. Første gang må det bes om rett etter et trykk; ellers svarer telefonen nei. Etterpå virker det også uten. | Målt; [WebKit](https://webkit.org/blog/16574/webkit-features-in-safari-18-4/) |
| Virker knappene på AirPods og låseskjermen? | Nei, trykkene når ikke Atlas. Media Session er laget for lyd- og videoelementer på siden, og stemmen er ingen av delene. Å spille en stille lydfil i bakgrunnen for å få knappene er ikke gjort: det tar lyden fra andre apper, og det er ikke vist at det virker sammen med stemmen. | Antatt ut fra [Media Session](https://www.w3.org/TR/mediasession/). Ikke prøvd på en telefon. |
| Hva gjør lydløsbryteren? | Uvisst. Enkelte melder at den slår av stemmen, men det står ikke i noen dokumentasjon. Appen ber deg slå av lydløs hvis du ikke hører noe. | [Apples forum](https://developer.apple.com/forums/thread/49875) |
| Hva skjer med musikk og podkaster? | De dempes mens stemmen snakker og litt etter, og noe lyd kan stoppe. | [WebKit-feil 278598](https://bugs.webkit.org/show_bug.cgi?id=278598), [218815](https://bugs.webkit.org/show_bug.cgi?id=218815) |

Derfor:

- **Skjermen holdes på** mens noe leses (Wake Lock), og slippes med en gang det er pause. Telefonen tar låsen tilbake når appen forlates, så den bes om på nytt.
- **Bak låst skjerm får stemmen fortsette** hvis telefonen lar den. Atlas stopper den ikke, men merker det når appen har ligget i dvale (et hull på over 8 sekunder mellom to tidsur). Da er det pause på samme setning, eller på spørsmålet hvis du tenkte.
- **Mørk skjerm** er svart, dempet og har knapper som er lette å treffe uten å se. «Lås mot trykk i lomma» krever tre raske trykk for å åpnes, så et trykk gjennom stoffet ikke gjør noe. Stripen bak klokka blir også svart; iOS ser bare på fargen der på nytt når noe nytt legges øverst på siden, og derfor finnes `.ly-strip`.
- **Dvale, en samtale eller en annen avbrytelse** gir pause på samme sted. Opplesingen starter aldri av seg selv igjen.
- **Vaktholdet** i `speaker.js` ser etter at stemmen faktisk snakker. Kommer ikke slutten, går den videre når det er stille. Begynner den aldri, tømmes køen og den prøves én gang til. Slutter den midt i en setning, regnes det som en avbrytelse. Alt dette er spilt gjennom i testene med en oppdiktet telefon som har de samme feilene.

Det som ikke virker, står på norsk under «Godt å vite» på skjermen i appen.

## Fart

Tallet nettleseren tar imot, er ikke et mål på fart. På iPhone gir 1,1 en stemme som er 1,3 ganger så rask, og 1,5 en som er 2,5 ganger så rask. Derfor har farten navn i appen, ikke tall. Målt i simulatoren med én setning på 90 tegn:

| Valg | `rate` | Tid | Fart |
|---|---|---|---|
| Rolig | 0,7 | 6,7 s | 0,83 |
| Vanlig | 1 | 5,5 s | 1 |
| Rask | 1,1 | 4,3 s | 1,3 |
| Raskest | 1,2 | 3,5 s | 1,6 |

## Tekst for øret

Teksten på skjermen er den samme som i artikkelen. Stemmen får en omskrevet utgave av hver setning. Reglene skriver bare ut det teksten alt betyr:

| I teksten | Leses |
|---|---|
| 1814, 1905, 1030, 793, 2026 | atten fjorten, nitten hundre og fem, ti tretti, sju hundre og nittitre, to tusen og tjueseks |
| 1303 meter, 368 208 ja | tusen tre hundre og tre meter, tre hundre og sekstiåtte tusen to hundre og åtte ja |
| 1700–500 f.Kr., 508/507 f.Kr. | sytten hundre til fem hundre før Kristus, fem hundre og åtte eller fem hundre og sju før Kristus |
| 1100- og 1200-tallet, 1960-årene | elleve hundretallet og tolv hundretallet, nitten sekstiårene |
| 17. mai, Oscar 2., Mehmet II, Peter I Øy | syttende mai, Oscar den andre, Mehmet den andre, Peter den førstes øy |
| ca., moh., km/s, −89,2 °C, 66,5° | cirka, meter over havet, kilometer i sekundet, minus åttini komma to grader celsius, sekstiseks komma fem grader |
| CO₂, E = mc², I = U/R | C O to, E er lik m c i andre, I er lik U delt på R |
| (1884), «Vildanden» | en liten pause på hver side; anførselstegn høres ikke |

- **Årstall eller antall?** Et firesifret tall fra 1001 til 1999 er et år, unntatt når det står rett foran noe det teller, som «meter» eller «eksemplarer». En test går gjennom alle emnene og passer på at listen over antall er den den skal være.
- **Årstall skrives med mellomrom,** «atten fjorten». Den norske stemmen på Mac leser «1814» og «atten fjorten» som nøyaktig samme lydfil, mens «attenfjorten» i ett ord gir en litt annen. Samme sammenligning viser at parenteser, anførselstegn, «f.Kr.», grader og desimaler høres slik tabellen sier.
- **Forkortelser** som FN, NATO, DNA og EØS leser stemmen riktig selv. ILO, ATP, UV, RCA, IMF og TCP/IP leser den som ord, så de staves. CRISPR og GULag er omvendt.
- **Navn** står som de er. Utenlandske navn leses med norsk uttale og kan høres rare ut. Å skrive dem om for hånd ville gitt nye feil ingen hadde hørt.
- **Kontroll.** Testene kjører alle setningene i emnene (over 10 000) og alle artikler som kan leses. De ser etter at ingen tall eller tegn blir igjen, at ord som ikke er tall eller tegn er uendret, og at årstall beholder verdien. Hører du noe feil, legg setningen inn i listen `HEARD` i `tests/lytt-tekst.test.mjs` før du endrer regelen.

## Det som leses opp

- **En artikkel:** innledningen, de korte opplysningene, teksten, hovedpunktene, og for andre oppslag det emnene sier om dem. Spørsmål, svar og tidslinjer leses ikke, siden leksikonet holder dem skjult. Bilder, kart, lister og kilder er ikke noe å høre på. Knappen vises bare når det er minst 40 ord å høre.
- **Dagens emner:** det dagens økt lærer bort, ikke det som bare repeteres.
- **Stedet** huskes som setningen selv, ikke som et nummer. Endres teksten, fortsetter opplesingen i samme del.
- Er et spørsmål åpent i en økt eller et spill, spør Atlas før en tekst leses, slik det gjør før et oppslag.

## Runden

Spørsmålet leses, så er det stille, så kommer svaret og forklaringen, og så neste. Tiden til å tenke kan være 3, 6, 10 eller 20 sekunder, og er dobbelt så lang når du skal forklare noe. Du kan trykke «Kunne det» eller «Kunne ikke», eller ingenting. Den som kunne det, går rett videre. Den som ikke kunne det, får høre forklaringen først. Et spørsmål du hopper over før svaret, regnes ikke som hørt.

**Hvilke kort?** Kort fra emnene som er et spørsmål med et svar: flervalg uten valgene, korte svar, årstall, tall og forklaringer. Ikke kart, bilder, tidslinjer, kobling eller lange lister. 1693 av 1845 kort, i alle emner og fag. De fem med bilde er tatt ut, og 141 spørsmål med ord som kan vise til noe på skjermen, er lest gjennom.

**Rekkefølgen:** flest mulig emner, oftere det du ikke kunne sist du hørte det, sjelden det du nettopp hørte, og aldri et kort som svarer på et annet.

### Repetisjonene

**En runde endrer ingenting i repetisjonsplanen, svarene, fremgangen eller kistene.** «Kunne det» sagt etter at svaret er hørt, er svak kunnskap om hukommelsen: det er lett å kjenne igjen et svar og tro at man hadde det. FSRS regner med at svaret er prøvd først. Et for høyt anslag gir for lange pauser, og da glemmes kortet.

Det er vurdert å la «Kunne ikke» flytte et kort nærmere. Det er heller ikke gjort: et trykk uten å se er lett å bomme på, og et kort som er glemt, kommer uansett tilbake til sin tid.

Å høre et svar kan også gjøre skade på en annen måte. Høres det rett før kortet skal repeteres, blir repetisjonen for lett, og neste pause for lang. Derfor er kort som skal tilbake innen to døgn, og kort som er besvart de siste tolv timene, ikke med i en runde. Er det bare slike igjen, sier Atlas det.

Etter runden kan du øve på dem du ikke kunne i en vanlig quiz. Der gjelder de vanlige reglene for fri øving: et kort som alt har en plan, beholder den, og et helt nytt kort kommer igjen dagen etter.

### Åpent spørsmål

Til stemmen begynner på svaret, er spørsmålet åpent. Det gjelder også en runde på pause og en som er lagt bort. Da spør Atlas før et oppslag, på samme måte som for quiz og spill. Kort fra et emne som har et åpent spørsmål et annet sted, brukes ikke i en runde.

## Det som lagres

Én post i `settings`: `{id: 'lytt', version: 1, choices, places, current, round, ended, heard}`. Høyst 60 steder og 400 hørte kort. Hver setning lagres når den begynner, så appen kan lukkes når som helst. Den åpner igjen på samme skjerm, på pause.

| Data | Når to telefoner slås sammen |
|---|---|
| Valg (stemme, fart, tid, mørk skjerm) | De siste som ble gjort. |
| Steder | Det siste i hver tekst. |
| Runden | Den som ble brukt sist, unntatt når den er avsluttet på den andre. En runde kjennes på når den startet. |
| Hørte kort | Det siste for hvert kort. |

## Tester

`tests/lytt-tekst.test.mjs` prøver teksten, og `tests/lytt.test.mjs` prøver stemmen, spilleren, runden, lagringen og sammenslåingen.
