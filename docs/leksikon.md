# Søk og leksikon

Alt Atlas vet, kan finnes og leses: 145 emner, 18 fag og alle personer, steder, verk, begreper, hendelser og historiesyn i kunnskapspakken. Koden ligger i `src/lib/leksikon/` og lastes når Atlas-fanen åpnes, ikke ved oppstart.

| Fil | Ansvar |
|---|---|
| `normalize.js` | Hvordan ord sammenlignes: én skrivemåte, bøyninger, lydlikhet, årstall. |
| `documents.js`, `aliases.js` | Hva som kan finnes, og andre navn folk søker med. |
| `engine.js` | Indeksen, rangeringen, utdraget og markeringen. |
| `mentions.js` | Hvilke oppslag en tekst nevner. Lenkene i artiklene kommer herfra. |
| `article.js` | Setter sammen artikkelen om et emne, et fag eller et annet oppslag. |
| `today.js` | På denne dagen. |
| `cards.js` | Hvilke svar som kan stå åpne. |
| `guard.js` | Åpne spørsmål i quiz, spill og quiz-off. |
| `record.js`, `store.js`, `shelf.svelte.js` | Leseliste, lesehistorikk og siste søk. |
| `place.js` | Sidene som er åpnet etter hverandre, og veien tilbake. |
| `kit.js` | Alt over samlet for én installert pakke. |
| `Leksikon.svelte` og de andre | Skjermene. Utseendet ligger i `styles/leksikon.css`. |

## Søket

- **Indeksen** bygges av pakken på telefonen, 8 millisekunder om gangen, første gang søkefeltet tas i bruk. Den er ikke med i oppstarten og lagres ikke. 8861 poster og omtrent 21 500 ord. Målt i iPhone 17 Pro-simulatoren: 152 ms fra søket åpnes til indeksen er klar, og 1–5 ms per søk. Simulatoren bruker maskinens prosessor, så en telefon kan være tregere.
- **Skrivemåter:** store bokstaver, aksenter, æ/ae, ø/oe/o og å/aa/a er det samme. Bøyde former møtes i ordstammen. Skrivefeil prøves bare når ordet ikke finnes som det er skrevet, og da sier søket at treffene ligner.
- **Årstall:** «1814» finner det som nevner året først, så emner som dekker det. «400 f.Kr.» skrives på flere måter og blandes aldri med år 400.
- **Rangering:** en side som heter akkurat det som er skrevet, kommer først. Så kommer andre navn, titler som inneholder ordene, hovedpunkter og brødtekst. Sjeldne ord teller mer enn vanlige.
- **Andre navn** som står i pakken (godkjente svar, offisielle navn, originaltitler) brukes av seg selv. `aliases.js` har resten. De hjelper bare søket og vises aldri som fakta.
- `tests/leksikon.test.mjs` har en liste over virkelige søk med siden som skal komme først. Finner du et søk som gir feil side, legg det til der før du endrer vektene.

## Læringen kommer først

1. **Artikkelen er lesestoff.** Innføring, hovedpunkter og alt om personer, steder og verk vises alltid.
2. **Spørsmålskortene er ikke lesestoff.** Svaret er brettet sammen til brukeren ber om det, unntatt når det satt uten hjelp sist og ikke er til repetisjon. Tidslinjen er svaret på et rekkefølgekort, og bildeteksten kan være svaret på et bildekort. De følger samme regel.
3. **Søket røper ikke svar.** Et spørsmål som bare har treff i svaret, vises ikke. Søket sier hvor mange det er. Et spørsmål med treff i selve spørsmålet vises uten svar.
4. **Åpent spørsmål:** er et spørsmål stilt, men ikke besvart, spør Atlas før et søk eller et oppslag vises. Det gjelder også en økt på pause og et spill på pause. Beskjeden er den samme for alle oppslag. Kom den bare på riktig svar, ville den vært det beste hintet. Valget «Slå opp likevel» gjelder ett spørsmål. I quiz-off kan det ikke velges bort.
5. Oppslag påvirker verken repetisjonene eller hvordan svaret lagres.
6. Kort i Samlingen som brukeren ikke har funnet, nevnes ikke i søket.

**Et nytt spill** får beskyttelsen gratis når det melder `card: {id}` og `answered` gjennom `onstate`, slik Ekspedisjonen gjør. `card` må være null når ingen spørsmål er åpne. Dagens gåte kan stå åpen i flere dager, så den leses i tillegg fra den lagrede posten (`riddles` i `openQuestions`).

## Artiklene

- Ingen fakta skrives i leksikonet. Alt er hentet ordrett fra pakken, med kildene. Koden skriver bare korte merkelapper, som «Født» og «Grenser til», og setter registeropplysninger i setninger som «Ligger i Nord-Europa. Hovedstaden er Oslo.»
- «I emnene» på siden om en person eller et sted siterer setningene i emnene som nevner navnet.
- En lenke lages bare når oppslagets eget navn står i teksten, og bare første gang. Navn som ofte betyr noe annet (Sola, Gran, Man, Roman), står i en liste i `mentions.js`.
- «Omtaler det samme» viser emner som nevner de samme personene, verkene eller navnene. Steder teller ikke, og heller ikke navn som er med i mer enn seks emner.
- En type forbindelse koden ikke kjenner, vises med setningen fra kilden, så ny kunnskap ikke forsvinner.
- Personer står på siste ord i navnet i A–Å. Det blir feil for navn der etternavnet står først, som Mo Yan.

**På denne dagen** bygger på det pakken faktisk daterer: 958 fødselsdager i Nobelprisregisteret og hele datoer i emnene. De dekker over 340 av årets dager. Setninger som ikke kan stå alene, er utelatt. En dag uten noe viser ingenting.

## Hvor det er

- Leksikonet ligger i Atlas-fanen: søkefeltet over fanene, og veiene inn (A–Å, Leseliste, Lest, Tilfeldig) under Emner. Ingen ny fane.
- Alle lenker til et emne eller et oppslag, fra I dag, tidslinjen, kartet, Samlingen, spillene og Deg, åpner samme side. «Tilbake» og sveip fra kanten fører til stedet siden ble åpnet fra, med samme rulleposisjon.
- Sidene ligger i `ui-state` og overlever at appen lukkes. Trykkes en annen fane, blir siden stående bak. Et nytt trykk på Atlas går til starten.

## Det som lagres

Én post i `settings`: `{id: 'leksikon', version: 1, saved, read, searches, removed, readCleared, searchesCleared}`. Høyst 500 lagrede, 200 leste og 12 søk. Et slettet søk huskes bare som et tall, aldri som ord, så det ikke kommer tilbake fra en kopi.

Når to telefoner slås sammen:

| Data | Regel |
|---|---|
| Leseliste | Det siste valget for hver artikkel. |
| Lest | Alle fra begge, med det siste stedet. Lest ferdig ett sted er lest ferdig. |
| Søk | Alle fra begge, de nyeste først. |
| Slettet | Det som er slettet ett sted, forblir slettet. |
