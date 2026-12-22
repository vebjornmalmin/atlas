# Trygg lagring

Historikken ligger bare på telefonen. Derfor lager Atlas kopier av den, ser over den ved hver oppstart, og har en redningsskjerm når noe er skadet. Koden ligger i `src/lib/safety/`:

| Fil | Ansvar |
|---|---|
| `records.js` | Hvilke lagrede oppføringer appen kan bruke, og hvordan en skadet repetisjonsplan regnes ut på nytt. |
| `copies.js` | Kopien: pakking, kontrollsum, innhold og hvilke kopier som beholdes. |
| `vault.js` | Hvor kopiene ligger: databasen `atlas-safety`, og to til i Cache Storage. |
| `merge.js` | Hvordan to historikker blir én. |
| `safety.js` | Selve arbeidet: ta kopi, kontroll ved oppstart, hente inn, angre, installere biblioteket på nytt. |
| `outside.js` | Filer utenfor telefonen: lage, dele, lese. |
| `starts.js` | Oppstarter som ikke ble ferdige, og bytte til forrige utgave. |
| `wording.js` | Setningene brukeren leser, og når påminnelsen kommer. |
| `Trygghet.svelte`, `BringIn.svelte`, `Reminder.svelte`, `Rescue.svelte` | Deg → Innstillinger → Trygghet, valg av kopi, raden på I dag og redningsskjermen. |
| `public/start.js` | Den lille redningen som virker når ingenting annet i appen gjør det. |

## Hva som kan gå galt, før og nå

| Feil | Før 1.13.0 | Nå |
|---|---|---|
| Databasen kan ikke åpnes | «Koble til nettet» og en teknisk melding. Ingen vei videre. | Redningsskjermen. En kopi kan hentes inn, og den skadde databasen byttes ut først når brukeren har valgt det. |
| Databasen svarer aldri | «Laster quiz…» for alltid. | Forsøket avbrytes etter 10 sekunder, og redningsskjermen vises. |
| Én lagret verdi kan ikke leses | «Laster quiz…» for alltid. Sett i simulatoren: lesingen av hele lageret mislykkes uten at noen får vite det. | Resten leses én og én. Den skadde legges til side og hentes tilbake fra svarene eller en kopi. |
| Et svar mangler tidspunkt, eller en plan har ugyldig dato | Unntak i en utregning; skjermen ble stående halvferdig. | Oppføringen legges til side før skjermen tegnes. |
| Skadde innstillinger | Unntak, eller feil valg. | Felt for felt: det skadde feltet får standardverdien. |
| Historikken er borte, men appen starter | Så ut som en ny bruker. Nye svar ble lagt oppå. | Oppstarten stopper og tilbyr kopien. Ingenting skrives uten at brukeren velger det. |
| Noen få svar mangler | Ikke merkbart. | Trygghet sier hvor mange, med «Hent tilbake». |
| Kartfilene kan ikke leses ved oppstart | Historikken ble ikke lest, så alt så nytt ut. Et svar kunne da skrive over repetisjonsplanen, og en ny økt den påbegynte. | Historikken leses først. Uten kart virker resten, og påbegynte økter røres ikke. |
| Kunnskapsbiblioteket er skadet | Appen startet ikke. | Installeres på nytt av seg selv, fra nettet eller fra det som følger med appen. |
| Installeringen av biblioteket avbrytes | Trygt fra før: alt i én transaksjon. | Som før. |
| Ikke plass til å lagre | Teknisk melding. | Gamle kopier gir plass, og skrivingen prøves én gang til. Går det ikke, sier appen hva som må gjøres. |
| Telefonen lukker databasen i bakgrunnen | Alle lagringer mislyktes til appen ble startet på nytt. | Forbindelsen åpnes igjen når appen kommer fram. |
| Feil mens en side tegnes | Appen ble stående. | Redningsskjermen. «Prøv igjen» åpner I dag, i tilfelle det var stedet som var problemet. |
| En utgave som ikke starter | Blank skjerm til neste utgave. | `public/start.js` tilbyr forrige utgave, som fortsatt ligger på telefonen. |
| En utgave som stopper uten feilmelding | Samme feil hver gang. | Tredje oppstart på rad som ikke blir ferdig, går rett til redningsskjermen. |
| Nedlastingen av en utgave avbrytes | Den gamle fortsatte, men den halve kunne ta plassen til forrige utgave. | Den halve slettes. |
| Gjenoppretting av feil fil | Alt som var der, var borte. | Det som er der, kopieres først, og «Angre» ligger i Trygghet i sju dager. |
| Én skadet oppføring i en fil | Hele filen ble avvist. | Resten hentes inn, og appen sier hvor mange som er skadet. |
| Svar på to telefoner | Bare én av historikkene kunne beholdes. | «Slå sammen». |
| Telefonen er borte, eller Atlas er slettet fra den | Alt er borte uten en egen fil. | Det samme. Kopiene på telefonen hjelper ikke her. Derfor påminnelsen om en kopi i Filer. |

## Kopiene på telefonen

- **Når:** noen sekunder etter oppstart hvis dagen ikke har en kopi, etter hver fullførte økt, ved første oppstart av en ny utgave, og før nytt innhold, en oppdatering, tømming av loggen og innhenting av en kopi. Er historikken uendret, lages ingen ny.
- **Hva:** svar, repetisjonsplan, økter, innstillinger, kister og logg. Hentede bilder og spørsmål (`source-content`) er ikke med; de kan hentes igjen. De er med i filen.
- **Hvor mange:** én per dag i sju dager med øving, så én per uke i fire uker, og de tre siste før noe stort. Den nyeste, den siste angringen gjelder, og en kopi med flere svar enn telefonen har nå, slettes aldri av ryddingen. Høyst 40 MB til sammen. Rekkefølgen er et løpenummer, ikke klokken.
- **Hvordan:** komprimert med gzip og kontrollsum (SHA-256). Beskrivelse, innhold og rydding skrives i én transaksjon, og innholdet leses tilbake og sjekkes. Teksten lages i små biter, fire sekunder etter det som utløste den.
- **To steder:** en egen database, som er en egen fil på iPhone, og de to nyeste i Cache Storage. Begge er prøvd i appen på hjem-skjermen: med begge databasene slettet kom historikken tilbake fra Cache Storage.
- En tom historikk kopieres ikke.

## Kontrollen ved oppstart

1. Alt personlig leses. Kan et lager ikke leses samlet, leses det oppføring for oppføring.
2. Skadde oppføringer kopieres til `aside` i `atlas-safety` og fjernes så fra appens database. En repetisjonsplan regnes ut på nytt fra svarene; andre hentes fra den nyeste kopien. Kan en oppføring ikke leses i det hele tatt, eller ikke legges til side, blir den liggende og vises bare ikke. Svarer ikke databasen, regnes ingenting som skadet; da kommer redningsskjermen.
3. Antall svar sammenlignes med det siste kjente. Mangler alt, eller minst ti svar og 10 %, stopper oppstarten. Mangler færre, står det i Trygghet.

## Slå sammen

| Data | Regel |
|---|---|
| Svar | Alle fra begge, én gang per ID. |
| Repetisjonsplan | For hvert kort: den siden der kortet sist ble besvart. |
| Økter | Samme økt: fullført først, så den som kom lengst. To påbegynte: den sist brukte er aktiv, den andre settes til side og kan fortsettes. |
| Innstillinger | Telefonens egne. En telefon uten historikk får dem fra kopien. |
| Kister | Samme nøkkel er samme kiste, åpnet hvis den er åpnet ett av stedene. Ingen kort forsvinner. Støv fra kister som bare er åpnet på den andre, legges til; støv brukt der, trekkes fra. |
| Spill (`game:…`) | Alle seire og resultater fra begge, det beste per bane, og spillet som ble spilt sist. |
| Leksikonet (`leksikon`) | Det siste valget på leselisten, alt som er lest, og søk fra begge. Det som er slettet, forblir slettet. |
| Hentede bilder og spørsmål | Alle, opp til 8 MB. |
| Andre poster i `settings` | Høyest `version`, ellers telefonens egen. |

Har den ene siden svar uten kister (en kopi fra før 1.12.0), skrives det som alt er fortjent, av i protokollen. Ellers ville år med svar gitt hundre kister på én gang.

**En ny funksjon med egen post i `settings`** får kopi, kontroll og redning uten mer arbeid, men må legge regelen for sammenslåing i `RECORD_RULES` i `merge.js` hvis telefonens egen post ikke alltid er den riktige.

## Filen

Formatet er `atlas-backup`, versjon 2, som før, med ekstra felt som eldre utgaver ser bort fra: `checksum`, `app` og `setAside`. Versjon 1 og 2 kan leses. Kunnskapsbiblioteket i versjon 1 hoppes over; appen har sitt eget. En fil fra en nyere utgave avvises.

Påminnelsen på I dag kommer når det er 30 dager siden siste fil og minst 100 svar har kommet til. «Ikke nå» gjelder i 30 dager. Den vises aldri i en økt.

Lagrede tilbakemeldinger ligger i en egen database og er verken med i kopiene eller i filen.

## Forrige utgave

Telefonen beholder den utgaven som var i bruk før den nye. Redningsskjermen ber service workeren (`scripts/service-worker.js`) om å bruke den. Valget er lagret, vises i Trygghet med «Bruk den nyeste», og gjelder til neste utgave tar over. Mens redningsskjermen er oppe, leter den etter en nyere utgave, og «Prøv igjen» starter den.

## Beslutninger som skal holde

- Ingenting erstattes uten at brukeren har valgt det, og det som er der, kopieres først. Lykkes ikke kopien, endres ingenting.
- Historikken leses før alt annet ved oppstart, og en feil i kart, bilder eller bibliotek må aldri få den til å se tom ut.
- En skadet oppføring er aldri en grunn til å miste de andre.
- Appen sier bare at noe er trygt når det er sjekket, og sier rett ut at kopier på telefonen ikke hjelper hvis telefonen blir borte.
- Ingen personlige data forlater telefonen uten at brukeren deler filen.
- `public/start.js` bruker ikke noe fra resten av appen.
