# Skattkister og Samlingen

Læring gir kister, kistene gir samlekort, og kortene er laget av kunnskapen i Atlas. Koden ligger i `src/lib/chests/`:

| Fil | Ansvar |
|---|---|
| `catalogue.js` | Kortene: hvilke som finnes, tekst, sett, sjeldenhet og hint. Bygges av den installerte kunnskapspakken. |
| `rules.js` | Hva som gir en kiste, sjansene, garantien, støvet og trekningen. |
| `record.js` | Endringene i lagringsposten, som rene funksjoner. |
| `store.js` | Leser, endrer og skriver posten i én databasetransaksjon. |
| `motifs.js` | Tegningene på kortene. |
| `Opening.svelte`, `Album.svelte`, `Notice.svelte` | Åpningen, Samlingen og raden på I dag og etter en økt. |

## Slik får man en kiste

| Hendelse | Kiste | Nøkkel |
|---|---|---|
| Dagens økt fullført, 1–7 ulike spørsmål | Trekiste | `session:<økt>` |
| 8–14 spørsmål | Sølvkiste | |
| 15 eller flere | Gullkiste | |
| Et ekstra kapittel samme dag | Trekiste | |
| Grunnlaget i et emne sitter | Sølvkiste fra faget | `unit:<emne>` |
| Emnet sitter godt | Gullkiste fra faget | `secure:<emne>` |
| Hvert 25. riktige svar uten hjelp | Trekiste | `answers:<antall>` |
| 3, 7, 14, 30, 50, 75 og 100 dager med øving, så hver 50. | Stjernekiste | `days:<antall>` |
| Et trinn i et spill fullført første gang, høyst én kiste om dagen fra spill | Trekiste | `game:<spill>:<bane>:<trinn>` |
| Første gang, for det som er lært før kistene kom | 1–5 kister | `welcome:<nummer>` |

- **Hendelsene regnes ut av historikken** (økter, svar og emnestatus), og protokollen (`ledger`) i posten bestemmer hva som er nytt. Derfor spiller det ingen rolle når utregningen kjører, hvor ofte, eller om telefonen hadde nett. Lukkes appen rett etter siste svar, kommer kisten ved neste oppstart.
- **Dagene trenger ikke komme på rad.** En fridag koster ingenting, og en brutt rekke nullstiller ikke noe.
- **Riktig uten hjelp** betyr rettet av Atlas, uten hint, uten «Jeg vil lære dette først», uten egen godkjenning og ikke et nytt forsøk i samme økt. Svar i quiz-off lagres ikke og teller ikke.
- **Velkomstgaven** er én gullkiste, pluss én sølvkiste per 100 riktige svar og per 4 emner der grunnlaget sitter, høyst fem til sammen. Alt som var fortjent før, skrives av i protokollen samtidig. Uten historikk er det ingen velkomstgave.
- **Spill** lagrer seirene i sin egen post, og `lib/games/rewards.js` regner ut hvilke som har fått dagen sin. Vinner man to ganger samme dag, kommer den andre kisten dagen etter.
- **Slått av** kjører ingenting. Slås kistene på igjen, finnes det som er fortjent i mellomtiden i historikken og gis da.
- Ingen kjøp, ingen frist, ingenting som tapes.

## Kortene

636 kort i kunnskapspakke 2.3.0, i 21 sett: de 15 fagområdene, Historiesyn og fem sett med land. Et kort har samme ID som emnet eller enheten det viser.

| Kort | Kravet |
|---|---|
| Emne | Alle 120. |
| Person | Beskrevet bidrag til en nobelpris, forfatter av et verk i Atlas, kunstner, mannskapet på Apollo 11 eller tenker. Presidenter bare når de har mer enn embetet: en pris, en rolle i en hendelse eller et historiesyn. |
| Verk, kunstverk | Skjønnlitterære verk, fagbøker med norsk tittel og de fem maleriene i `public/artworks`. |
| Begrep, historiesyn, terskel, hendelse | Sammendrag på minst 40 tegn som kan leses alene. |
| Land | Hovedstad, region og minst én forbindelse til, for eksempel en grense eller en prisvinner. |

Utelatt: kommuner, fylker, byer, pristildelinger, institusjoner, nyheter, litterære figurer, og enkeltdelene av Whites teori om historiefortelling, som ikke gir mening alene. Registersetninger som bare forstås ved siden av en pris, gir ikke kort. Teksten på personer og land settes sammen av kildebelagte forbindelser i pakken; ingen tekst er skrevet for ett kort. Kort lages av den installerte pakken, ikke av innhold hentet senere, så alle med samme pakke har de samme kortene.

**Tegningene** er SVG laget av data: et motiv per sett, egne motiver for emner der settets motiv ville sagt noe feil (samisk historie har lavvo, ikke vikingskip), landets omriss fra det åpne kartet, initialer for personer og én prikk per forbindelse for begreper. Holocaust har en dempet tegning og vises uten lys, lyd og gnister, uansett sjeldenhet.

**Kort som forsvinner** i en innholdsoppdatering blir liggende i posten med tittelen sin og vises under «Ikke lenger i Atlas», men teller ikke med. Ligger et slikt kort i en uåpnet kiste, trekkes et nytt når den åpnes.

## Sjeldenhet

Sjeldenheten følger av hvor mange forbindelser kortet har i Atlas, sammenlignet med kort av samme slag: emner, personer, verk, begreper og historiesyn, land, og hendelser og terskler. For et emne telles emnene det bygger på og alle som bygger videre på det, også indirekte. For resten telles ulike naboer i kunnskapsnettverket; forbindelser som er utledet av registeret eller kommer fra nyheter, teller ikke.

De 4 % med flest er **Legende**, de neste 11 % **Epos**, de neste 25 % **Sjelden** og resten **Vanlig**. Likt antall avgjøres av antall spørsmål, så antall kilder. De fem maleriene er minst Epos. Sjeldenheten regnes ut på nytt for hver pakke og lagres ikke.

## Innhold og sjanser

| Kiste | Kort | Vanlig | Sjelden | Epos | Legende |
|---|---|---|---|---|---|
| Trekiste | 3 | 70 % | 24 % | 5 % | 1 % |
| Sølvkiste | 4 | 56 % | 31 % | 10 % | 3 % |
| Gullkiste | 5 | 42 % | 36 % | 16 % | 6 % |
| Stjernekiste | 5, minst ett Epos | 42 % | 36 % | 16 % | 6 % |

- **Garanti:** senest det 12. kortet etter forrige Epos er minst Epos, og senest det 60. etter forrige Legende er Legende. Tabellen gjelder uten garantien, som bare gjør de sjeldne vanligere. Appen viser tallene fra de samme tabellene som trekningen bruker.
- **Trekningen** velger først sjeldenhet, så sett, så kort. Alle sett teller likt uansett størrelse; sett fra fag man har øvd på de siste 14 dagene teller fire ganger så mye, og kort man mangler fire ganger så mye som kort man har. En kiste fra et emne vekter faget med 16 og har emnets eget kort først hvis det mangler. Er alt i en sjeldenhet brukt opp i kisten, trekkes nærmeste vanligere.
- **Innholdet bestemmes når kisten gis**, med kistens ID som frø. Kort som venter i andre uåpnede kister, regnes som kort man har.
- **Støv:** et kort man har fra før gir 10, 25, 60 eller 150 støv. Et valgt kort koster fem ganger så mye: 50, 125, 300 eller 750.

## Lagring

Én post i `settings`: `{id: 'chests', version: 1, ledger, chests, owned, dust, dry, showing}`. Den følger med i sikkerhetskopien uten endring i formatet, og databaseversjonen er fortsatt 1.

- Hver endring leser, endrer og skriver i samme transaksjon. To kall samtidig kan ikke gi samme kiste to ganger.
- Kortene er lagret som brukerens før noe beveger seg på skjermen. `showing` husker en kiste som er åpnet, men ikke sett ferdig; etter en omstart ligger den på I dag som «Kortene fra sølvkisten».
- Posten leses felt for felt. En skadet del droppes, resten beholdes. Mangler protokollen, skrives det som alt er fortjent av uten nye kister. En post fra en nyere utgave røres ikke.
- De 30 sist åpnede kistene beholdes; protokollen husker resten.
- Et kort som er byttet til seg med støv, har prisen i `paid`. Når to historikker slås sammen, trekkes støv brukt på den andre siden fra (`mergeRecords` i `record.js`, reglene i `docs/trygg-lagring.md`).
- Gjenopprettes en kopi fra før 1.12.0, finnes ingen post, og velkomstgaven gis på nytt ut fra historikken i kopien.

## Åpningen

Trykk, tre rykk med lys under lokket, lokket opp, kortene ut i vifte, og så ett og ett kort snudd i midten med teksten under. Epos og Legende dirrer litt i sitt eget lys før de snus. «Snu alle» og «Hopp over» går rett til oversikten. Alt beveger seg med `transform` og `opacity`. Lysglimtet kommer én gang per kiste, så ingenting blinker.

Med redusert bevegelse på telefonen, og alltid i Kjedelig, ligger kortene med baksiden opp og snus der de ligger, uten rykk, vifte og gnister.

Lyden lages med Web Audio og har kategorien `ambient`, så lydbryteren på telefonen gjelder og musikk spiller videre. Den slås av i åpningen eller under Deg → Innstillinger. iPhone har ikke vibrasjon for nettapper, så ingenting er avhengig av det.

## Beslutninger som skal holde

- Belønninger fortjenes ved å lære. De kan ikke kjøpes, har ingen frist og kan ikke tapes.
- En regel som gjelder for brukeren, står i appen med tall. Endres en tabell i `rules.js`, endres teksten i appen med den.
- Kister endrer aldri repetisjonsplanen eller svarene. De leser historikken og skriver bare sin egen post.
- Navnet på et kort man mangler, vises ikke. Hintet sier hva slags kort det er, århundret og hvor man bør øve.
- «Test deg på kortet» bruker de vanlige quizene. Har kortet ingen spørsmål selv, brukes spørsmålene til kortene det henger sammen med, og knappen sier det.
