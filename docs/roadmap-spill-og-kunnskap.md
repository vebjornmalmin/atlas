# Ti store utgaver: spill, kunnskap og trygghet

Planen for 1.12.0 til 1.21.0. Hver utgave bygges, kontrolleres, sendes til `main` og publiseres før den neste.

| Utgave | Navn | Hva den gir |
|---|---|---|
| 1.12.0 | Skattkister og Samlingen | Læring gir kister. Kistene gir samlekort laget av kunnskapen i Atlas. |
| 1.13.0 | Trygg lagring | Automatiske kopier på telefonen, helsesjekk og en redningsskjerm når noe er skadet. |
| 1.14.0 | Spill-fanen og Ekspedisjonen | Et sted for spill, og en reise med veivalg, liv, gjenstander og voktere. |
| 1.15.0 | Nye fagområder | Religion og myter, økonomi, og språk og skrift, med samme krav til kilder som før. |
| 1.16.0 | Søk og leksikon | Ett søk i alt, og emnene som lesbare oppslag. |
| 1.17.0 | Erobringen | Et strategispill på verdenskartet der riktige svar tar land. |
| 1.18.0 | Hukommelsestreneren | Finner det du blander sammen og det du holder på å glemme, og øver på akkurat det. |
| 1.19.0 | Go | Brettspillet på 9×9 og 13×13, med innføring og motspiller på telefonen. |
| 1.20.0 | Dagens gåte | Én gåte om dagen, lik for alle, med ledetråder og et resultat som kan deles. |
| 1.21.0 | Lytt og gå | Opplesning av leksjoner og spørsmål, til bruk uten å se på skjermen. |

## Regler som gjelder alle ti

- **Læringen kommer først.** Spill bruker kort fra kunnskapskjernen og retter med Atlas' vanlige rettekode. Et spill avslører ikke svaret før det er gitt, og viser forklaringen etterpå.
- **Belønninger fortjenes, de kan ikke kjøpes.** Ingen penger, ingen nedtelling som presser, ingenting som tapes ved en fridag. Sjansene i en kiste står i appen.
- **Alt personlig blir på telefonen** og følger med i sikkerhetskopien. Ny personlig data legges som egne poster i `settings`, så gamle kopier og databaser virker som før.
- **Repetisjonsplanen er hellig.** Svar i spill endrer den bare når det står uttrykkelig i utgaven.
- **Hver ny del er sin egen modul** i `src/lib/<navn>/`, med ren logikk i `.js` med tester, og skjermer som lastes når de åpnes.
- **Tre stiler, lyst og mørkt, redusert bevegelse og VoiceOver** gjelder fra første utgave av hver del.
- **Et påbegynt spill finnes igjen** på samme sted når appen lukkes og åpnes.
- **Quiz-off beholder sin egen fane.** Spill du spiller alene, får en egen fane ved siden av.
