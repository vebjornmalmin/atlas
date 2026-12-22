# Go

Brettspillet på 9×9 og 13×13, med innføring, oppgaver og en motspiller som bare bruker telefonen. Koden ligger i `src/lib/go/`:

| Fil | Ansvar |
|---|---|
| `rules.js` | Reglene, tellingen og punktnavnene. Skrevet for å være lett å kontrollere. |
| `fast.js`, `patterns.js`, `ladder.js`, `search.js` | Det raske brettet og søket motspilleren bruker. |
| `player.js` | Nivåene, og når motspilleren passer eller gir opp. |
| `judge.js` | Døde steiner når begge har passet, og gjennomgangen etterpå. |
| `engine.js`, `worker.js`, `client.js` | Spørsmål og svar mellom skjermen og workeren. |
| `solver.js` | Leser en oppgave til bunns. |
| `lessons.js`, `problems.js`, `positions.js` | Innføringen og oppgavene. |
| `game.js` | Et parti: hva som kan skje, lagres og gir kiste. |
| `progress.js`, `words.js`, `history.js` | Fremgang og valg, tekstene, og historien med kilder. |
| `Go.svelte`, `Board.svelte` | Selve spillet og brettet. De andre Svelte-filene er skjermene i det. |

## Reglene

Atlas bruker kinesisk telling, altså områdetelling: ett poeng for hver stein på brettet og ett for hvert tomt punkt bare den ene fargen omringer.

- **Hvorfor områdetelling.** Å spille inne i sitt eget område koster ingenting. En nybegynner kan derfor spille videre når noe er uklart, uten å tape på det, og en uenighet om døde steiner løses på brettet.
- **Selvmord** er ikke lov. Et trekk som fanger, er lov også der steinen ellers ikke ville hatt friheter.
- **Ko** er posisjonell superko: Ingen stilling på hele brettet kan komme igjen, heller ikke etter pass. Det dekker vanlig ko og lengre sykluser med én regel.
- **Seki:** Steinene teller, de felles frihetene tilhører ingen.
- **Komi** er 7,5. Med handikap er den 0,5, og Hvit begynner. Handikapsteinene (2–5 på 9×9, 2–9 på 13×13) står på faste punkter. I de fulle kinesiske reglene får Hvit også poeng for handikapsteinene. Det er utelatt og står i appen.
- **Å gi opp** kan man når som helst. Motspilleren gir opp fra nivå 4 når den ligger langt bak sent i partiet. De tre letteste nivåene spiller ferdig, så en nybegynner får telle.

Reglene er skrevet to ganger, i `rules.js` og `fast.js`. En test spiller tilfeldige partier på begge brettene og sammenligner lovlige trekk, grupper, friheter og fangster etter hvert trekk.

## Slutten

Etter to pass spiller motspilleren stillingen videre i hodet, både med Svart og Hvit først. En gruppe som nesten alltid blir borte, foreslås som død. Er det omtrent like ofte det ene som det andre, blir den stående, og appen sier at det ikke er avgjort.

Spilleren kan godta, trykke på en gruppe for å endre den, eller spille videre. Endres noe til egen fordel, sier appen at motspilleren ikke er enig. Partiet kan telles slik, men regnes ikke som seier. Går man videre, må begge passe på nytt.

Forslaget kan ta feil, særlig om enslige steiner i et stort område. Det står i reglene i appen.

## Motspilleren

Et Monte Carlo-tresøk: Partiet spilles videre mange ganger med raske, fornuftige trekk, og trekkene som går bra, undersøkes mer. Førsteinntrykket av et trekk kommer fra fangster, stiger, 3 × 3-mønstre og avstanden til forrige trekk. Trekk som gikk bra senere i de samme partiene, teller litt (RAVE). En firedel av belønningen er størrelsen på seieren, så den ikke spiller slurvete når den leder.

Alt skjer i en Web Worker. Den tenker i korte støt, så den hører når den ikke trengs lenger. Skjermen får svar med et nummer, og et svar på et gammelt spørsmål kastes. En worker som dør eller ikke gir livstegn på 20 sekunder, byttes ut én gang før spilleren får beskjed. Workeren er en vanlig fil i bygget, så `worker-src 'self'` og mellomlageret dekker den, også uten nett.

Tilfeldighetene kommer fra partiets frø og trekknummeret. Lukkes appen mens motspilleren tenker, regnes trekket ut på nytt. Bare på nivå 7 kan svaret bli et annet, hvis tidsgrensen på fem sekunder nås.

| Nivå | Partier i hodet, 9×9 / 13×13 | Hva som skiller |
|---|---|---|
| 1 Første steg | 20 | Sju av ti trekk settes uten å se fangster |
| 2 Lett | 70 | Tre av ti |
| 3 Rolig | 150 | Ett av sju |
| 4 Middels | 300 | Velger alltid trekket den liker best |
| 5 Krevende | 1200 / 800 | |
| 6 Sterk | 6000 / 4000 | |
| 7 Sterkest | 40 000 | Høyst fem sekunder |

**Målt mot hverandre** med `node scripts/measure-go.mjs`, farger delt likt:

| Kamp | 9×9 | 13×13 |
|---|---|---|
| 2 mot 1 | 53 av 60 | 30 av 30 |
| 3 mot 2 | 54 av 60 | 29 av 30 |
| 4 mot 3 | 59 av 60 | 29 av 30 |
| 5 mot 4 | 53 av 60 | 21 av 24 |
| 6 mot 5 | 36 av 40 | 11 av 12 |
| 7 mot 6 | 19 av 24 | ikke målt |

En enkel erstatning for en nybegynner tar det som står i atari, redder sine egne og spiller ellers tilfeldig nær steinene. Den slår nivå 1 i 39 av 60 partier på 9×9. Et menneske som har gått gjennom innføringen, bør altså ha en god sjanse der.

**Det vi ikke vet:** Nivåene er ikke målt mot mennesker eller mot andre go-programmer, så vi kan ikke si hvilken grad de svarer til. Tallene over sier bare hvor langt det er mellom dem. Søk av denne typen er vanligvis bedre på 9×9 enn på 13×13, og svakest i lange kamper der det er ett riktig trekk hver gang, og i ko og seki. På en Mac bruker nivå 7 0,6 sekunder per trekk på 9×9 i snitt, og ett til tre sekunder på 13×13 (grovt målt i WebKit). Tiden og batteribruken på en ekte telefon er ikke målt.

Hint er motspilleren på nivå 6. Begrunnelsen sier bare det som kan ses på brettet: at trekket fanger, redder, setter i atari, kobler eller utvider.

## Innføringen og oppgavene

Ti leksjoner med 28 steg. Hvert steg der man setter en stein, sier hva trekket skal gjøre, for eksempel «setter E5 i atari» eller «gir to øyne». En test kontrollerer at alle svarene gjør det, og at ingen andre lovlige trekk gjør det.

30 oppgaver på fire trinn. Svart begynner alltid, og nøyaktig ett første trekk er riktig. `solver.js` prøver alle trekk i området, og Hvit kan passe. Testene krever at det riktige trekket virker også når Hvit alltid har de beste kotruslene, og at alle andre trekk feiler også når Svart har dem.

For stiger og nett på åpent brett leses bare trekkene i selve kampen, og et mål som får for mange friheter, regnes som sluppet unna. Hver slik oppgave leses både som stige og som nett.

Etter et galt trekk viser Hvit hvorfor det ikke holder. Alle senere trekk som også fører fram, godtas.

## Å sette en stein

Et punkt på 13×13 er omtrent 26 pt bredt, for lite til å treffe trygt. Derfor vises steinen først, med et kors over hele brettet, og kan dras til riktig punkt. På 13×13 kommer en forstørret bit av brettet i hjørnet lengst fra fingeren. Steinen settes med knappen eller ved å trykke på punktet en gang til. «Sett med ett trykk» kan slås på.

For VoiceOver er hvert punkt en knapp med navn, farge og friheter, og trekkene leses opp. Punktet kan også skrives under Meny.

## Lagring og kister

Partiet er `run` i posten `game:go` (se `docs/spill.md`). Alt regnes ut fra listen med trekk. Kan den ikke spilles gjennom med reglene, åpnes ikke partiet, og appen sier fra.

Leksjoner, oppgaver og valg ligger blant `best`, så sammenslåing av to telefoner virker uten egne regler: `leksjon:<id>`, `oppgave:<id>` (2 er løst på første forsøk uten hint) og `valg`, der `rank` er tidspunktet. De siste 30 partiene ligger i `finished` med trekkene og gjennomgangen.

En seier gir trekiste første gang på hvert nivå på hvert brett, altså høyst 14 til sammen, og høyst én om dagen fra alle spill. Nøkkelen er `game:go:<brett>:<nivå>`.

- Partier med forslag eller handikap til spilleren gir ikke kiste. Å angre er lov.
- Senkes nivået underveis, gjelder det laveste.
- En telling motspilleren ikke er enig i, gir ikke kiste.
- Leksjoner og oppgaver gir ikke kister.

## Historien

Kildene står ved hver del i appen og i `history.js`: Store norske leksikon, engelsk Wikipedia og British Go Association for reglene. Lest 22. desember 2026. Kildene er uenige om hvor gammelt spillet er, og teksten sier det.

## Beslutninger som skal holde

- Å spille videre er alltid mulig, og det koster ingenting.
- Appen lover ikke hvor sterk motspilleren er mot mennesker før det er målt.
- En oppgave er ikke ferdig før testen har lest den til bunns og bare finner ett svar.
- Et trekk på et lite brett bekreftes som standard. Ingen skal tape på et feiltrykk.
- Endres noe i søket eller nivåene, måles nivåene på nytt, og tabellene her rettes.
