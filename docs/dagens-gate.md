# Dagens gåte

Én gåte om dagen, lik for alle. Et svar er skjult, og seks ledetråder kommer én om gangen, fra vag til tydelig. Den tar to–tre minutter, og resultatet kan deles uten å røpe svaret. Koden ligger i `src/lib/gate/` og bygger på delene i `src/lib/games/` (se `docs/spill.md`).

| Fil | Ansvar |
|---|---|
| `schedule.js` | Hvilken gåte som hører til hvilken dag. Liten, for I dag trenger den ved oppstart. |
| `riddles/<fag>.js` | Gåtene, én fil per fag, og andre kjente navn som kan gjettes. |
| `riddles/order.js` | Den faste rekkefølgen. |
| `check.js` | Reglene en gåte må følge. Testene kjører dem på alle. |
| `guesses.js` | Alt som kan gjettes, forslag mens man skriver, og hva et skrevet svar betyr. |
| `near.js` | Hvor nær et galt svar er: fag, tid og sted. |
| `engine.js` | Reglene for spillet, resultatene, statistikken og teksten som deles. |
| `facts.js` | Siden og kildene som vises etter svaret. |
| `status.js`, `TodayLine.svelte` | Linjen på I dag, og hvilke gåter leksikonet skal si fra om. |
| `Gate.svelte` og de andre | Skjermene. De lastes når spillet åpnes. |

## Dagen

- Gåte nummer 1 hører til 1. desember 2026. Nummeret er antall dager siden da, regnet fra datoen på telefonen. Klokkeslett og sommertid betyr ingenting. Ny gåte kommer ved midnatt der telefonen er.
- `order.js` er en liste med ID-er. Den ligger i appen, ikke i kunnskapspakken, så en ny pakke flytter aldri en dag. **En plass i listen endres ikke etter at dagen har vært.** Nye gåter legges bare til slutt. En test holder fingeravtrykket av de første 410.
- De 410 gåtene rekker til 14. januar 2028. Så begynner listen forfra med nye numre. Legg til flere før det. Legges de til etterpå, får dagene etter en annen gåte enn i eldre utgaver, men ferdige resultater beholder sin, for resultatet lagrer ID-en.
- Teksten i en gåte kan rettes når som helst. ID-en endres ikke.
- **Et oppslag som forsvinner fra pakken** ødelegger ikke gåten. Svaret, ledetrådene og forklaringen står i sin helhet i appen. «Les mer» går da til det første emnet gåten bygger på som fortsatt finnes, og faller bort hvis ingen gjør det. Kilder som mangler, vises ikke.
- Noen gåter er lagt til dagen de hører hjemme på, som Olav den hellige 29. juli og Berlinmuren 9. november. Ellers er rekkefølgen valgt slik at fag, slag og sted veksler, og slik at gåter som ligner eller røper hverandre, ligger langt fra hverandre.

## Gåtene

410 gåter fra alle 18 fag: personer, steder, verk, hendelser, begreper og ting, organisasjoner, og skikkelser fra myter og diktning. Svaret skal være noe en vanlig opplyst voksen har hørt om. Nålevende personer, Holocaust, terror og profeter er ikke svar.

Feltene i en gåte: `id`, `name`, `kind`, `page` (oppslaget eller emnet i pakken), `fields` (fag, hovedfaget først), `from` (sidene i pakken faktaene er hentet fra), `years` og `place` (til å si hvor nær et galt svar er), `accept` (andre navn), `clues` (seks) og `after` (forklaringen).

**Slik skrives en ledetråd:**

1. Svaret snakker selv, i jeg-form. Den skal være god å lese høyt. En gåte som leses som en rad i en database, er ikke god nok.
2. Den første er en gåte i seg selv: vag, sann og morsom når man vet svaret. Den andre sier hva slags verden vi er i. Den tredje og fjerde gir noe konkret og overraskende. Den femte gir navn, år eller sted. Den sjette skal være nok for de fleste.
3. Hver opplysning står i pakken. Ingenting legges til fra andre steder. Trosinnhold skrives som tro.
4. Ingen navn og årstall i de to første, unntatt svært vide navn og eventuelt et land i den andre. Navnet på svaret står aldri i en ledetråd. Et annet navn for det kan stå i de to siste.

`check.js` finner feil lengde, navn og årstall som kommer for tidlig, ledetråder som røper navnet, tall og navn som ikke står på sidene i `from`, og gåter der de siste ledetrådene ikke er smalere enn de første. At en ledetråd er sann om svaret og verdt å lese, må et menneske vurdere. Les gåten én gang uten å se på svaret før den legges inn.

## Å gjette

- Man skriver, og får inntil fem navn fra Atlas av samme slag som svaret. Forslagene bruker søkemotoren i `src/lib/leksikon`, men viser bare navn, aldri det pakken sier om dem. Et valgt navn fyller feltet. Det teller ikke før man trykker Gjett.
- Listen er alle personer, steder, verk, begreper og hendelser i pakken, svarene på gåtene og omtrent 500 andre navn fra emnene. Ingen er merket, så listen røper ikke hva som kan være svar.
- **Skrivefeil går bra.** Ligner det skrevne på ett navn, spør appen «Mente du …?» i stedet for å bruke opp et forsøk. Passer flere, må man velge. Alle navn behandles likt, så et slikt spørsmål sier ingenting om svaret er riktig.
- Et navn Atlas ikke kjenner, et navn av et annet slag og et navn man alt har prøvd, koster ingenting.
- **Et galt svar** forteller om faget er det samme, om svaret er tidligere eller senere og omtrent hvor mye, og hvor langt og i hvilken retning det ligger. Avstanden er mellom landene, regnet fra punktene i kartdataene. Finnes det ikke tid eller sted for begge i pakken, vises ikke den delen. Merket er fylt, halvt eller tomt, så forskjellen ikke bare ligger i fargen.
- Et galt svar og «Neste ledetråd» bruker opp en ledetråd hver. Etter den sjette kommer svaret.

## Etterpå

Svaret, en kort forklaring, siden i Atlas, kildene og alle ledetrådene. «Del resultatet» åpner delingsarket på telefonen med denne teksten:

```
Dagens gåte 22 i Atlas (22. desember 2026)
Løst på ledetråd 3 av 6
🟨⬛🟩
```

Rutene er det eneste stedet Atlas bruker emoji. Mottakeren ser med ett blikk hvordan det gikk, og ren tekst har ingen annen måte å vise farge på. Linjen over sier det samme med ord. Gul er galt svar, svart er hoppet over og grønn er løst. Selve appen tegner rutene. Gjettene er ikke med i teksten, for de kan røpe svaret.

Statistikken viser hvor mange som er løst og med hvor mange ledetråder. Det finnes ingen rekke av dager som kan ryke.

## Lagring

Posten er `game:dagens-gate` i `settings`, i den vanlige formen for spill.

- `best[nummer]` er resultatet av en gåte: ID-en, ett tegn for hver brukt ledetråd (`g` galt, `s` hoppet over, `r` riktig), gjettene og tidspunktet. Alle beholdes. En ferdig gåte kan ikke spilles på nytt. Er den samme gåten ferdig på to telefoner som slås sammen, gjelder det beste resultatet.
- `run` er én post med alle gåtene som er påbegynt (`open`). Slås to telefoner sammen, beholdes de påbegynte fra begge, unntatt dem som er ferdige på en av dem.
- `wins` får en seier når en gåte som ble begynt på sin egen dag, blir løst. Den gir en trekiste etter den vanlige regelen: høyst én om dagen fra alle spill til sammen. Gåter fra arkivet teller i statistikken, men gir ingen kiste.

Hvert steg lagres før skjermen endres. Lukkes appen midt i en gåte, er den der igjen, med det som var skrevet i feltet.

**Klokken.** En gåte som er begynt før midnatt, kan gjøres ferdig etterpå og hører fortsatt til sin dag. Stilles klokken fram, kan man spille en gåte før tiden. Da er den spilt når dagen kommer, og kisten følger de vanlige reglene. Stilles den tilbake, går ingenting tapt. Er datoen før den første gåten, sier appen fra.

## Leksikonet

En gåte er åpen fra den første ledetråden vises til svaret er gitt. Da spør Atlas før et søk eller et oppslag vises, som for andre åpne spørsmål, én gang for hver gåte. Det leses fra den lagrede posten, så det gjelder også når et annet spill er spilt etterpå. En påbegynt gåte som ikke er rørt på to dager, spør ikke lenger.

## Beslutninger som skal holde

- Datoen alene bestemmer gåten. Dager som har vært, flyttes aldri.
- Ingen fakta i en gåte som ikke står i kunnskapspakken.
- Å gjette skal lære bort noe: Et galt svar sier alltid noe nyttig når pakken vet nok.
- Ingen rekke av dager, ingen nedtelling, og ingenting som tapes ved en fridag.
- Teksten som deles, røper aldri svaret eller gjettene.
- Svarene påvirker ikke repetisjonene eller svarhistorikken.
