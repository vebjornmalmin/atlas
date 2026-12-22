# Atlas

Offline kunnskapstrening på norsk, laget for iPhone 17 Pro.

Live app: https://atlas-first-app.atlas-memory.workers.dev

## Gjeldende utgave — 1.21.0: Lytt og gå

Atlas kan brukes uten å se på skjermen, på tur eller mens du lager mat.

- **Få det lest opp.** Artikler og dagens emner leses på norsk med stemmen telefonen alt har. Setningen du hører, er markert. Du kan hoppe en setning eller en del fram og tilbake, trykke på et sted i teksten, velge blant fire farter og fortsette der du var.
- **Spørsmål på øret.** Du hører spørsmålet, får 3 til 20 sekunder til å tenke, og så kommer svaret og forklaringen. Trykk «Kunne det» eller «Kunne ikke», eller gjør ingenting. En runde har 5, 10 eller 20 spørsmål fra det du har øvd på, dagens emner, et fag eller litt av alt.
- **Mørk skjerm** er svart og dempet, med knapper som er lette å treffe uten å se, og en lås mot trykk i lomma.
- **Teksten er laget for øret.** «1814» leses atten fjorten, «400 f.Kr.» fire hundre før Kristus, «Mehmet II» Mehmet den andre og «−89,2 °C» minus åttini komma to grader celsius.
- **Alt skjer på telefonen,** uten nett, og stedet huskes når appen lukkes.

Du finner det med knappen «Lytt til artikkelen» på artiklene og i linjen «Lytt og gå» nederst på I dag. Musikkspørsmålene er noe annet, og merkelappen over dem heter nå «Hør musikken».

**Det som ikke går,** står også i appen: Telefonen kan stoppe stemmen når skjermen låses eller en annen app åpnes, så Atlas holder skjermen på. Knappene på øreproppene og låseskjermen styrer ikke opplesingen. Atlas kan bare bruke stemmene iPhone gir til nettapper, og finere stemmer du har lastet ned, er ofte ikke med. Utenlandske navn leses med norsk uttale.

Beslutninger som skal holde:

- **En runde endrer ikke repetisjonsplanen, svarene, fremgangen eller kistene.** Å si at man kunne det etter å ha hørt svaret, er svak kunnskap. Vil du øve på dem du ikke kunne, starter runden en vanlig quiz.
- Kort som skal repeteres innen to døgn, eller som nettopp er besvart, er ikke med i en runde. Å høre svaret rett før ville gjort repetisjonen for lett.
- Omskrivingen til tale sier det teksten alt betyr, og ingenting mer. Skjermen viser teksten som den er.
- Opplesingen starter aldri av seg selv igjen etter et avbrudd.
- Et spørsmål i en runde er åpent til stemmen begynner på svaret, og da spør Atlas før et oppslag.
- Ingen nettjeneste, lydfiler eller nye avhengigheter.

Reglene, kildene og det som er målt, står i `docs/lytt-og-ga.md`.

50 nye automatiske tester (779 i alt), og produksjonsbygget lages uten feil. De nye testene kjører alle setningene i emnene og alle artikler som kan leses, og ser etter at ingen tall eller tegn blir igjen, at vanlige ord er uendret, og at årstall beholder verdien. De spiller også gjennom feilene som er meldt om opplesing i Safari: slutten som aldri kommer, stemmen som aldri begynner, hendelser som går tapt, avbrudd midt i en setning og en app som har ligget i dvale. Resten dekker valget av kort, runden, skadde og nyere poster, og sammenslåing fra to telefoner.

Kontrollert i iPhone 17 Pro-simulatoren i hjem-skjerm-appen mot produksjonsbygget kjørt lokalt: dagens emner lest med markert setning, trykk i teksten, hopp og fart; opplesing videre med låst skjerm; en hel artikkel til slutt på høyeste fart; en runde med «Kunne det», «Kunne ikke», hopp og ingen svar, resultatet, og en vanlig quiz med dem som ikke ble kunnet; en runde fra en artikkel; appen lukket helt midt i en runde og åpnet på samme spørsmål; beskjeden om et åpent spørsmål begge veier; mørk skjerm med lås; en runde avsluttet; at en hel runde ikke ga ett eneste svar i Fremgang; oppdateringsbanneret og tilbakemelding med skjermbilde. Morsom i lyst og mørkt, og Kjedelig i lyst.

Der ble det funnet og rettet at stripen bak klokka lyste på den mørke skjermen, at knappene til slutt var sterke der, at spørsmål man hoppet over, ble regnet som hørt, at et fjerde trykk gikk gjennom låsen, og at I dag flyttet seg når Lytt ble lukket.

**Simulatoren viser at stemmen starter, går og slutter. Den sier ingenting om hvordan det høres ut.** Ingen har hørt på resultatet. At tall og tegn leses riktig, er kontrollert ved å sammenligne lydfiler fra den norske stemmen på Mac, ikke ved å lytte. I simulatoren fortsatte stemmen i over et minutt med låst skjerm; om en ekte telefon gjør det samme, er ikke kjent, og Atlas er laget for begge deler.

Med den ferdige utgaven ble låsen prøvd på nytt: ett trykk gjorde ingenting, og fire raske låste opp uten at det siste nådde knappen under. En runde satt på pause sto på samme spørsmål etter at appen var lukket helt og åpnet igjen.

Ikke kontrollert: tellingen av spørsmål man hopper over, etter at den ble rettet (dekket av en test), en ekte telefon, lydløsbryteren, øreproppene, en samtale midt i opplesingen, en annen app med lyd, stemmer utover den ene norske i simulatoren, en telefon uten norsk stemme, artikler om personer og steder lest opp, «Hør stemmen», å bringe inn en kopi, uten nett, Normal, Kjedelig i mørkt, redusert bevegelse og VoiceOver i bruk. Skjermbildet i en tilbakemelding fra en lang tekst viser toppen av teksten, ikke stedet der man var; setningen følger med som tekst.

**Prøv dette på telefonen:** lås skjermen mens noe leses, og se om stemmen fortsetter. Slå på lydløs. Lytt etter navn og ord som høres feil ut, og send dem som tilbakemelding.

Publisert 22. desember 2026: app 1.21.0, utgivelse `c32e418e2a2f`, kunnskapspakke 2.4.2, via Wrangler fra `main` (`dd1c00d`), som alt var sendt til GitHub. `/version.json` viser den nye utgivelsen, `/` svarer med sikkerhetshodene, og `/api/*` som ikke finnes, svarer 404. Den installerte hjemmeskjermappen for den publiserte adressen i iPhone 17 Pro-simulatoren viste «En ny utgave er klar» og oppdaterte seg fra 1.20.0. Der ble en artikkel lest opp med markert setning, Samlingen, Spill og Quiz-off åpnet, og dagens kapittel påbegynt; svaret sto på skjermen etter at appen var lukket helt og åpnet igjen. To skriptede spillere spilte et helt spill mot rommet for quiz-off på Cloudflare (`scripts/quizoff-smoke.mjs`).

## 1.20.0: Dagens gåte

Én gåte om dagen, den samme for alle. Et svar er skjult, og seks ledetråder kommer én om gangen, fra vag til tydelig. Den tar to–tre minutter og er laget for å snakke om etterpå.

- **Svaret snakker selv.** «Jeg fikk navnet mitt av en som syntes jeg var halvferdig.» De første ledetrådene er gåter, de siste gir navn, år og sted. Svaret kan være en person, et sted, et verk, en hendelse, en ting, en organisasjon eller en skikkelse fra myter og diktning.
- **Skriv det du tror.** Atlas foreslår navn mens du skriver, og skrivefeil går bra. Et navn Atlas ikke kjenner, koster ingenting.
- **Et galt svar hjelper deg videre.** Du får vite om faget stemmer, om svaret er tidligere eller senere, og hvor langt unna og i hvilken retning det ligger.
- **Etterpå** får du en kort forklaring, kildene og siden i Atlas.
- **Del resultatet** med delingsarket på telefonen. Teksten viser hvor mange ledetråder du brukte, og røper ikke svaret.
- **410 gåter** fra alle 18 fag, nok til 14. januar 2028. De tidligere gåtene ligger i et arkiv og kan spilles når som helst.
- **Ingen rekke som ryker.** Statistikken viser hvor mange du har løst og med hvor mange ledetråder. En fridag betyr ingenting.

Gåten ligger i Spill. På I dag står det en liten linje om den til den er ferdig. Løser du gåten på dagen, får du en trekiste. Alle spillene til sammen gir fortsatt høyst én om dagen, og gåter fra arkivet gir ingen.

Så lenge en gåte er åpen, spør Atlas før du slår opp noe.

Beslutninger som skal holde:

- Datoen på telefonen bestemmer gåten, ved midnatt der du er. Rekkefølgen ligger fast i appen, og en dag som har vært, flyttes aldri, heller ikke når kunnskapspakken oppdateres.
- En gåte bygger bare på det som står i kunnskapspakken, med kildene. Svaret, ledetrådene og forklaringen ligger i appen, så gåten virker også om oppslaget forsvinner fra pakken.
- Rutene i teksten som deles, er det eneste stedet Atlas bruker emoji. De viser med ett blikk hvordan det gikk, og ren tekst har ingen annen måte å vise det på. Linjen over sier det samme med ord.
- Gåten rører ikke repetisjonene eller svarhistorikken.

Reglene for hvordan en gåte skrives, og hva som skal gjøres før listen tar slutt, står i `docs/dagens-gate.md`.

Kontrollen fant også to kort som var for bastante: Berlinmuren var rundt 45 kilometer gjennom byen, ikke i alt, og kildene er uenige om året for forslaget om et eget rike for sopp (kunnskapspakke 2.4.2).

Rettet underveis: Gikk man tilbake fra en artikkel etter at appen var lukket og åpnet igjen, sto feil fane markert.

25 nye automatiske tester (729 i alt), og produksjonsbygget lages uten feil. De nye testene kontrollerer hver av de 410 gåtene: seks ledetråder, tall og navn som står i kunnskapspakken, ingen navn eller årstall i de to første, svaret som aldri nevnes, og ledetråder som blir smalere. De dekker også at hvert svar forstås med andre navn og med en skrivefeil, spredningen over fag, tid og verdensdeler, den faste rekkefølgen, midnatt og sommertid, en klokke som stilles, skadde poster, to telefoner, teksten som deles, og beskjeden i leksikonet. Det første som lastes av appen, er blitt under 1 kB større.

Alle gåtene er kontrollert i en egen runde etter at de var skrevet, mot emnene og kortene de bygger på, og mot andre kilder der noe virket usikkert. 156 av de 410 ble endret. Noen få var feil, for eksempel at Cubakrisen handlet om to presidenter, og mange røpet svaret for tidlig. At hver ledetråd er sann om svaret, er altså lest og vurdert, ikke bevist av en test.

Kontrollert i iPhone 17 Pro-simulatoren i hjem-skjerm-appen mot produksjonsbygget kjørt lokalt: linjen på I dag før, under og etter gåten, et galt svar med fag, tid og avstand, en ledetråd hoppet over, forslag mens man skriver, en skrivefeil som ga «Mente du …?», appen lukket helt med et halvskrevet svar og åpnet på samme sted, beskjeden i søket mens gåten var åpen, svaret med trekiste, delingsarket (ingenting ble sendt), statistikken, arkivet, en gåte fra arkivet til siste ledetråd og «Vis svaret», artikkelen og tilbake til samme gåte, oppdateringsbanneret midt i en gåte og tilbakemelding med skjermbilde. Morsom i lyst og mørkt, og Kjedelig i lyst. Der ble det funnet og rettet at tastaturet dekket forslagene.

Ikke kontrollert i simulatoren: overgangen ved midnatt og en klokke som stilles (bare i testene), Normal, Kjedelig i mørkt, å bringe inn en kopi med gåter i, «På denne dagen» mens en gåte er åpen, uten nett, redusert bevegelse, VoiceOver i bruk, selve åpningen av kisten, lydene og en ekte telefon.

Publisert 22. desember 2026: app 1.20.0, utgivelse `38719ecd0365`, kunnskapspakke 2.4.2, via Wrangler fra `main` (`83c5d19`), som alt var sendt til GitHub. `/version.json` viser den nye utgivelsen, `/` svarer med sikkerhetshodene, og `/api/*` som ikke finnes, svarer 404. Den installerte hjemmeskjermappen for den publiserte adressen i iPhone 17 Pro-simulatoren viste «En ny utgave er klar», oppdaterte seg fra 1.19.0, viste linjen om gåten på I dag, og sto på startsiden for gåten etter at den var lukket helt og åpnet igjen. Gåter er bare spilt lokalt.

## 1.19.0: Go

Brettspillet go er kommet til Spill-fanen, på 9×9 og 13×13. Du kan lære det fra bunnen av, løse oppgaver og spille mot telefonen. Alt virker uten nett.

- **Innføringen** er ti korte leksjoner der du setter steinene selv: friheter, fangst, atari, å forbinde og kutte, øyne, ko, område, telling og de første trekkene. Et galt trekk forteller hva du skal se etter.
- **30 oppgaver** på fire trinn, fra å fange en stein til offer som ser gale ut. Hver har ett riktig første trekk. Etter et galt trekk viser Hvit hvorfor det ikke holder.
- **Motspilleren** har sju nivåer, tenker på telefonen og svarer oftest på under et sekund. Du kan gjøre den lettere midt i et parti, og gi eller få handikap.
- **Rolig innsetting.** Steinen vises først, med et kors over brettet. Du kan dra den på plass og bekrefte. På 13×13 kommer en forstørret bit av brettet mens du drar.
- **Hjelp når du vil ha den:** ring rundt grupper i atari, hvor mange friheter et trekk gir, angre, og et forslag med begrunnelse.
- **Slutten er til å forstå.** Atlas foreslår hvilke steiner som er døde. Du kan endre det eller spille videre, og det koster ingenting.
- **Etterpå** ser du områdene, tellingen, en kurve over hvem som ledet, og trekkene der det snudde, med et bedre alternativ. De siste partiene kan åpnes igjen.
- **Historien om go** i Kina, Korea og Japan, og AlphaGo i 2016, med kilder.
- **En trekiste** første gang du vinner på hvert nivå på hvert brett, uten forslag og uten handikap til deg. Spill gir fortsatt høyst én kiste om dagen.

Reglene er kinesiske, med områdetelling og 7,5 i komi, fordi det er lettest å lære når man kan spille videre uten å tape på det. Alt om regler, motspiller og måling står i `docs/go.md`.

Rettet underveis: Skjermbildet i en tilbakemelding kunne mangle den største tegningen på skjermen.

Beslutninger som skal holde:

- Å spille videre er alltid mulig, og det koster ingenting.
- Appen lover ikke hvor sterk motspilleren er mot mennesker før det er målt.
- En oppgave er ikke ferdig før testen har lest den til bunns og bare finner ett svar.
- Et trekk bekreftes som standard. Ingen skal tape på et feiltrykk.
- Partier med forslag gir ikke kiste, for da er det motspilleren som spiller mot seg selv.

Nivåene er spilt mot hverandre. På 9×9 slår hvert nivå det under i mellom 79 og 98 % av partiene. En enkel erstatning for en nybegynner, som bare ser atari og ellers spiller tilfeldig, slår nivå 1 i 39 av 60. Nivåene er ikke målt mot mennesker eller andre go-programmer, så vi vet ikke hvilken grad de svarer til.

704 automatiske tester består, og produksjonsbygget lages uten feil. De nye testene spiller tusenvis av trekk på to uavhengige utgaver av reglene og sammenligner dem, og dekker ko, superko med tre koer, tilbakefangst, seki, alle 30 oppgavene lest til bunns med og uten kotrusler, hvert steg i innføringen, partier lest tilbake i alle tilstander, skadde poster, to telefoner, kistene, og en worker som dør, henger eller svarer for sent.

Kontrollert i iPhone 17 Pro-simulatoren i hjem-skjerm-appen mot produksjonsbygget kjørt lokalt: de to første stegene i innføringen, med et galt trekk; de første trekkene mot nivå 1 på 9×9 og mot nivå 7 på 13×13 med handikap; forslag, menyen og et punkt skrevet inn; hjem-knappen rett etter et trekk; en oppgave løst, med et galt trekk først; slutten av et parti med pass, telling, en gruppe endret og endret tilbake, seier, trekiste, kurven og et vendepunkt; appen lukket helt i et parti og på resultatet, og åpnet igjen på samme sted; oppdateringsbanneret med påbegynt parti; historien med kilder; tilbakemelding med bilde av brettet; og et trekk mot nivå 7 etter kald start uten server. Morsom i lyst og mørkt og Normal i lyst. Slutten av partiet og forstørrelsen ble hentet fram med et lokalt hjelpebygg som ikke er med i utgaven.

I tillegg er hele innføringen, alle 30 oppgavene, Kjedelig i lyst og mørkt, og en omstart mens motspilleren tenkte, kjørt gjennom i WebKit på Mac-en med et skript.

Ikke kontrollert: et helt parti spilt for hånd, å åpne trekisten, partier som Hvit, VoiceOver i bruk (navnene på punktene er lest i tilgjengelighetstreet), redusert bevegelse, at lydene høres riktig ut, og tenketid og batteribruk på en ekte telefon. To telefoner og skadde partier er dekket av tester.

Publisert 22. desember 2026: app 1.19.0, utgivelse `deabbec4f7ee`, kunnskapspakke 2.4.1, via Wrangler fra `main` (`daf774a`), som alt var sendt til GitHub. `/version.json` viser den nye utgivelsen, `/` svarer med sikkerhetshodene, og `/api/*` som ikke finnes, svarer 404. Den installerte hjemmeskjermappen for den publiserte adressen i iPhone 17 Pro-simulatoren viste «En ny utgave er klar», oppdaterte seg fra 1.18.0, viste Go i Spill, og sto på startsiden for Go etter at den var lukket helt og åpnet igjen. Partier er bare spilt lokalt.

## 1.18.0: Hukommelsestreneren

Atlas finner det du blander sammen, det du holder på å glemme og det som ikke vil sitte, og gir deg øving på akkurat det.

- **Hukommelse** er en ny side under Deg → Fremgang. Øverst står hvor mange av kortene dine Atlas tror du husker akkurat nå, med hvor usikkert tallet er, og en kurve over de siste ukene og ukene som kommer hvis du ikke repeterer. Lenger nede står det samme fag for fag.
- **Holder på å glippe.** Kort som er til repetisjon og har kommet under 80 %, samles i en redningsrunde med inntil åtte kort.
- **Blandes sammen.** Har du byttet om de samme to tingene mer enn én gang, kan du øve på forskjellen: tenk først selv, sorter spørsmål til den ene eller den andre, og se dem side om side med forklaringene. Det virker for navn, begreper, årstall, koblinger og steder på kartet.
- **Vil ikke sitte.** Kort du bommer på igjen og igjen, får en annen vei inn: forklaringen først, så kortet fra en annen kant.
- **Huskeregler.** Du kan skrive din egen huskeregel til et kort. Den vises etter svaret neste gang, og kan endres og slettes.
- **Treffer anslaget?** Når du har repetert 50 ganger, sammenligner Atlas det den trodde, med det du faktisk svarte, og viser resultatet.
- **Én linje på I dag**, nederst, og bare når dagens økt er gjort og noe er verdt å ta tak i, eller når mye har hopet seg opp.

**Siden finner ikke på noe.** Med få svar sier den at det er for lite å bygge på. Det som har skjedd én gang, står for seg selv og kalles ikke et mønster. Tallet på det du husker er et anslag, og siden sier hva det ikke fanger opp.

**Repetisjonsplanen.** Av øvingene er det bare redningsrunden som kan flytte neste repetisjon, og bare når du svarer uten hjelp på et kort som er til repetisjon. Sammenligninger og «Annen vei» lagrer ingen svar.

Endret i alle økter:

- Et kort telles høyst én gang i løpet av tolv timer. Før kunne samme kort telle to ganger hvis det lå i to økter samme dag.
- Har du nettopp sett svaret i en øving, lagres det neste svaret på kortet som øving, også når det kommer i dagens økt.
- Et galt svar lagres nå med det du svarte. Historikken fra før har ikke dette, så forvekslinger finnes bare i svar fra denne utgaven og senere.

Ingenting er skrevet nytt om fagene. Øvingene er satt sammen av spørsmål, forklaringer og innføringer som alt lå i kunnskapspakken med kilder. Reglene står i `docs/hukommelsestreneren.md`.

Beslutninger som skal holde:

- Hukommelsestreneren får ingen ny fane, og høyst én linje på I dag.
- Siden sier bare det som kan telles i svarene. Én gang er ikke et mønster.
- Et svar flytter planen én gang, og bare når det er hentet fram fra hukommelsen.
- Huskeregler vises aldri før svaret. De blir på telefonen, følger med i kopien og kan slettes uten å etterlate ord.
- Sjekken av anslaget endrer ikke repetisjonsplanen.

Rettet underveis: skjermbildet i tilbakemeldinger kunne mangle kart og ikoner på iPhone, fordi bildet ble satt sammen før tegningene var lastet.

621 automatiske tester består, og produksjonsbygget lages uten feil. De nye testene dekker blant annet at sjansene er de samme som i repetisjonsplanen, forvekslinger, kort som ikke sitter og kort som glipper i historikker der svaret er kjent på forhånd, at ett svar aldri telles to ganger, at øvingene ikke endrer svar eller plan, at alle kjernekort har en annen vei inn med ett riktig svar, skadde og nyere lagringsposter, og sammenslåing fra to telefoner.

Målt i simulatoren: 20 000 svar regnes ut på 67 millisekunder, og det skjer først etter at siden er tegnet. En ekte telefon kan være tregere. Det første som lastes av appen, er blitt drøyt 1 kB større.

Kontrollert i iPhone 17 Pro-simulatoren i hjem-skjerm-appen mot produksjonsbygget kjørt lokalt: siden med 540 svar, 20 000 svar, ett svar og ingen svar; linjen på I dag; forskjellen på Platon og Aristoteles og på Italia og Spania i kartet fra start til slutt, med galt og riktig svar; et galt alternativ som frister; en annen vei inn til et kort; en huskeregel skrevet, vist etter svaret og ikke før, endret og slettet; en redningsrunde der et svar uten hjelp flyttet repetisjonen og et svar med hint ikke gjorde det; et galt svar som dukket opp blant det som har skjedd én gang; beskjeden i leksikonet om et åpent spørsmål i øvingen; appen lukket helt midt i en tekst og midt i et spørsmål, og åpnet igjen på samme sted; oppdateringsbanneret; tilbakemelding med skjermbilde av kartet. Morsom i lyst, øvingen og listen i Morsom mørk, siden i Kjedelig lyst. Historikken ble lagt inn med et lokalt hjelpeskript som ikke er med i utgaven, så tallene er ikke fra en ekte bruker.

Ved gjennomgangen etterpå ble siden også sett på med 1273 eldre svar, etter en oppdatering fra 1.17.0. Der ble det rettet at avlesingen i kurven forsvant når fingeren ble løftet, og at siden sa at ingen par var byttet om når den ikke kunne vite det.

Ikke kontrollert i simulatoren: et kort i dagens økt der svaret nettopp er vist i en øving (dekket av tester), øving på koblinger, rekkefølger og årstall, sammenslåing fra to telefoner, Normal stil, redusert bevegelse, VoiceOver i bruk, og farten på en ekte telefon. Sjekken av anslaget er ikke prøvd mot en ekte historikk.

Publisert 22. desember 2026: app 1.18.0, utgivelse `538f306e2543`, kunnskapspakke 2.4.1, via Wrangler fra `main` (`981c0ce`), som alt var sendt til GitHub. `/version.json` viser den nye utgivelsen, `/` svarer med sikkerhetshodene, og `/api/*` som ikke finnes, svarer 404. Den installerte hjemmeskjermappen for den publiserte adressen i iPhone 17 Pro-simulatoren viste «En ny utgave er klar», oppdaterte seg fra 1.17.0, åpnet Hukommelse med «Ingenting å regne på ennå», siden den ikke har svar, og sto på samme side etter at den var lukket helt og åpnet igjen.

## 1.17.0: Erobringen

Et strategispill på verdenskartet, der riktige svar gir land.

- **Erobringen** ligger i Spill-fanen. Du åpner biblioteker rundt om i verden, og den som kan mest om et sted, får ha biblioteket der. Kartet har 41 land i ti regioner, med ekte naboer og 19 sjøruter.
- **Hver runde er et valg.** Du har to forsøk, og to riktige gir ett til. Du velger hvor du vil gå, om du tar et hardt spørsmål som teller dobbelt, hvilke land du styrker, og når du bruker det du har spart.
- **Spørsmålene hører til stedet.** Først kommer kort om stedet selv, så hovedsteder og emner fra den delen av verden, og ellers faget landet hjelper i.
- **Tre motspillere** spiller på hver sin måte: Karavanen vil langt og bredt, Observatoriet samler hele regioner, og Trykkeriet går etter den som leder. De følger de samme reglene som du. Hvor ofte de svarer riktig, og hvor de vil gå neste gang, ser du i spillet.
- **Kort du bommer på, kommer igjen** senere i spillet, og da teller de dobbelt. Forklaringen vises alltid.
- **Et spill tar 10–20 minutter.** Det har ti runder, eller slutter når noen har over halvparten av landene. Du kan legge det bort når som helst og fortsette på samme sted.
- **Fem trinn** åpnes ett om gangen. Første seier på et trinn gir en trekiste, etter den vanlige regelen for spill.
- **Du trenger ikke treffe et lite land.** Alt du kan gå til, står også i en liste, og et trykk i nærheten av et merke er nok.

Svarene i spillet påvirker ikke repetisjonene og teller ikke i fremgangen. Reglene, balansen og kildene står i `docs/erobringen.md`.

Beslutninger som skal holde:

- Spillet handler om å spre kunnskap, ikke om land som tar hverandre. Motspillerne er oppdiktede lag.
- Landene er grupper laget for spillet. Grensene er de som finnes i kartdataene, og reglene i appen sier at de ikke tar stilling til omstridte grenser.
- Kort om massedrap, slavehandel og kriger som fortsatt er åpne sår, brukes ikke her.
- De andre får ingen skjulte fordeler. Sjansen deres og planene deres vises.
- Farge er aldri det eneste skillet mellom lagene. Hvert lag har sin egen form.
- Å bruke et kort man bommet på om igjen skal lønne seg.

Balansen er simulert med 700 spill for hvert tall. På trinn 1 vinner den som svarer riktig på 70 %, to av tre spill. Med 90 % riktig er det 88 %, og med 50 % er det 40 %. På trinn 5 er tallene 32, 56 og 15 %. Med tilfeldige valg vinner 70 % bare 15 % av spillene.

597 automatiske tester består, og produksjonsbygget lages uten feil. De nye testene dekker blant annet at naboene er de samme som grensene i kunnskapspakken, at alle land kan nås og har spørsmål på alle trinn, at ingen spørsmål besvares av navnet på landet, at et spill lest tilbake i alle tilstander fortsetter likt, skadde og nyere lagringsposter, kort som forsvinner, to telefoner, én kiste per trinn, og at balansen holder seg der den skal.

Kontrollert i iPhone 17 Pro-simulatoren i hjem-skjerm-appen mot produksjonsbygget kjørt lokalt: valg av sted, hele første runde spilt for hånd med riktig, galt og hardt spørsmål, bokkasse og styrking, avspillingen av de andre, listen over land, stillingen og kortet om et land; et kort som kom igjen; appen lukket helt midt i et skrevet svar med hint og midt i avspillingen, og åpnet igjen på samme sted; oppdateringsbanneret med påbegynt spill; siste runde spilt til seier; tap; flytting og kniping i kartet; tilbakemelding med skjermbilde av kartet. Morsom i lyst og mørkt, Normal og Kjedelig i lyst. Tilstander langt ut i spillet ble lagt inn med et lokalt hjelpeskript som ikke er med i utgaven.

Ved gjennomgangen etterpå ble det rettet at spørsmål om steder som begynner på Æ, Ø eller Å, som Østerrike og Øst-Afrika, ikke ble regnet som spørsmål om stedet. Starten av et nytt spill og et spørsmål lukket helt og åpnet igjen ble sett på nytt med den ferdige utgaven.

Ikke kontrollert i simulatoren: at siden starter øverst når man går fra resultatet til nytt spill, og hvordan et spill avsluttes når et besvart kort er borte, et helt spill spilt for hånd fra start til slutt, tiden et spill tar for et menneske (anslått fra 29 spørsmål), kisten når den faktisk blir gitt (en seier tidligere samme dag gjorde at den kommer senere), trinn 3 til 5 utover ett spørsmål på trinn 3, sammenslåing fra to telefoner og skadde spill (dekket av tester), lydene, redusert bevegelse, VoiceOver i bruk, og flyten i kartet på en ekte telefon. Balansen er simulert, ikke prøvd med ekte spillere. Atlas har få kort om Afrikas horn, Øst- og Sentral-Afrika, New Zealand og Karibia, så der handler flere av spørsmålene om verdensdelen og faget enn om stedet.

Publisert 22. desember 2026: app 1.17.0, utgivelse `cc62fa9e05f8`, kunnskapspakke 2.4.1, via Wrangler fra `main` (`f515a84`), som alt var sendt til GitHub. `/version.json` viser den nye utgivelsen, `/` svarer med sikkerhetshodene, og `/api/*` som ikke finnes, svarer 404. Den installerte hjemmeskjermappen for den publiserte adressen i iPhone 17 Pro-simulatoren viste «En ny utgave er klar», oppdaterte seg fra 1.16.0, viste Erobringen i Spill, og sto på siden for et nytt spill etter at appen var lukket helt og åpnet igjen. Selve spillet er bare spilt lokalt.

## 1.16.0: Søk og leksikon

Alt Atlas vet, kan nå finnes og leses.

- **Ett søk i alt.** Søkefeltet i Atlas finner emner, fag, personer, steder, verk, begreper, hendelser, historiesyn, spørsmål og samlekortene du har funnet. Treffene kommer mens du skriver, er samlet i grupper og viser setningen som passer, med ordene markert. Det virker uten nett.
- **Skrivefeil går bra.** «Haakon Haakonsson», «Einstien», «oekonomi» og «400 fkr» finner det du mente. Du kan også søke på bøyde ord, andre navn og årstall.
- **Hvert emne er en artikkel.** Innføring, hovedpunkter, tidslinje, fordypning, kart, personer, verk og steder, sammenhenger og kilder på én side, med lenker til andre oppslag, innholdsliste og hvor du står. Øv på emnet med ett trykk. Personer, steder, verk, begreper og historiesyn har sine egne sider, med det emnene sier om dem.
- **Lag for lesing.** Rolig skrift, god linjeavstand og en tynn linje som viser hvor langt du er kommet. Atlas husker stedet, og «Fortsett der du slapp» tar deg tilbake.
- **Flere veier inn** under Emner: A–Å, Leseliste for det du vil spare, Lest, en tilfeldig artikkel og På denne dagen.
- **Tilbake er tilbake.** Alle lenker til et emne eller en person, fra I dag, tidslinjen, kartet, Samlingen, spillene og Deg, åpner artikkelen. «Tilbake» eller sveip fra kanten fører til akkurat det stedet du kom fra.

**Søket røper ikke svar.** Et spørsmål som bare har treff i svaret, vises ikke; søket sier hvor mange det er. I artiklene er svarene på spørsmålskortene skjult til du ber om dem, unntatt de du kan og som ikke er til repetisjon. Har du et åpent spørsmål i en økt eller et spill, sier Atlas fra før du slår opp noe. Under et spørsmål i quiz-off er oppslagene stengt.

Ingenting er skrevet nytt om fagene. Artiklene er satt sammen av tekster og opplysninger som alt lå i kunnskapspakken med kilder. Reglene står i `docs/leksikon.md`.

Rettet underveis:

- **Fødesteder.** 27 prisvinnere hadde feil eller feilskrevet fødested, som «ormer, Tyskland» for Worms, fordi de norske feltene i Nobelprisregisteret har feil. De er rettet etter de engelske og svenske feltene i samme register (kunnskapspakke 2.4.1).
- Etter at appen ble lukket og åpnet igjen, kom ikke rulleposisjonen tilbake i Atlas når et spill var åpent.

Beslutninger som skal holde:

- Leksikonet får ingen ny fane. Det ligger i Atlas, bak søkefeltet og Emner.
- Artikler er lesestoff og viser alt. Svar på kort er ikke lesestoff og er skjult til de er lært.
- Beskjeden om et åpent spørsmål er lik for alle oppslag, så den aldri er et hint.
- Leksikonet skriver ingen fakta selv. En lenke lages bare når navnet står i teksten.
- Leseliste, lesehistorikk og søk blir på telefonen, følger med i kopien og kan slettes. Et slettet søk etterlater ingen ord.
- Oppslag påvirker ikke repetisjonene.

Endret: valget av nivå på siden om en person eller et sted er borte. «Øv på …» bruker alle spørsmålene. Nivå og samling velger du fortsatt i «Lag en quiz».

558 automatiske tester består, og produksjonsbygget lages uten feil. De nye testene dekker blant annet 102 virkelige søk med siden som skal komme først, også med skrivefeil, at indeksen er liten nok og bygges raskt nok, at alle 3537 oppslag og 18 fag gir en artikkel uten brutte lenker, at emneartiklene gjengir pakken ordrett, at søket ikke viser svar du ikke kan, skadde og nyere lagringsposter, og sammenslåing fra to telefoner. Det første som lastes av appen, er blitt 23 kB mindre.

Målt i simulatoren: søket er klart 152 millisekunder etter at det åpnes første gang, og hvert søk tar 1–5 millisekunder. En ekte telefon kan være tregere.

Kontrollert i iPhone 17 Pro-simulatoren i hjem-skjerm-appen mot produksjonsbygget kjørt lokalt: søk med annen skrivemåte og med skrivefeil, siste søk, en emneartikkel fra topp til sammenhenger med innholdsliste, tidslinje, svar og kart, sidene om Sverige og Albert Einstein, A–Å, leselisten, veien fra I dag til en artikkel og tilbake til samme sted, sveip tilbake, appen lukket helt i A–Å, i et søk og midt i en artikkel og åpnet igjen, beskjeden om åpent spørsmål for en økt og for Ekspedisjonen, øving startet fra artikkelen, oppdateringsbanneret og tilbakemelding med skjermbilde. Morsom i lyst og mørkt, Normal og Kjedelig i lyst.

Ved gjennomgangen etterpå ble også «På denne dagen», lenken fra tidslinjen og tilbake til samme sted, rettede fødesteder i søket og omtrentlige årstall i artiklenes tidslinjer sett på. Der ble det funnet og rettet at «Fortsett der du slapp» dukket opp mens man leste og flyttet teksten under fingeren.

Ikke kontrollert i simulatoren: quiz-off med oppslagene stengt, samlekort i søket, «Lest» som egen side, tilfeldig artikkel, faget som egen side, bilder i artiklene, lenkene fra kartet, Samlingen og Deg, artikler med kort du alt kan, uten nett, redusert bevegelse, VoiceOver i bruk og farten på en ekte telefon.

Publisert 22. desember 2026: app 1.16.0, utgivelse `ac103cccabde`, kunnskapspakke 2.4.1, via Wrangler fra `main` (`527ebf5`), som alt var sendt til GitHub. `/version.json` viser den nye utgivelsen, `/` svarer med sikkerhetshodene, og `/api/*` som ikke finnes, svarer 404. Den installerte hjemmeskjermappen for den publiserte adressen i iPhone 17 Pro-simulatoren viste «En ny utgave er klar», oppdaterte seg fra 1.15.0, sa fra om et åpent spørsmål før søket, fant «norron mytologi» og åpnet artikkelen, og sto på den etter at appen var lukket helt og åpnet igjen.

## 1.15.0: Økonomi, Språk og skrift, Religion og myter

Atlas har fått tre nye fagområder, med til sammen 25 emner og 325 kort.

- **Økonomi** (8 emner): knapphet og markeder, penger og banker, inflasjon og rente, vekst, handel, krisene fra 1929 til 2008, ulikhet og velferd, og norsk økonomi med Oljefondet.
- **Språk og skrift** (8 emner): hva språk er, språkfamilier, skriftens oppkomst, alfabetet, veien fra runer til norsk, bokmål, nynorsk og dialekter, samiske språk og språk som dør, og hvordan språk endrer seg.
- **Religion og myter** (9 emner): hva religion er, jødedommen, kristendommen, islam, hinduismen, buddhismen, norrøn og gresk mytologi, og religion i Norge i dag.

Atlas har nå 1845 kort i 145 emner og 18 fagområder. De nye fagene er med overalt: i emnene, i historien der de har årstall, i quiz-off, i Samlingen med egne tegninger (661 kort i 24 sett), og på reisene i Ekspedisjonen der de hører hjemme. Runer og norrøn mytologi møter du langs norskekysten, buddhismen og islam på Silkeveien og gresk mytologi i Middelhavet.

**Kontrollert mot kildene.** Årstall, tall, navn og rekkefølger i de nye emnene er lest mot kildene i hvert emne av en annen enn den som skrev dem. Tall som endrer seg, står med årstall. Trosinnhold er beskrevet som det tilhengerne tror eller fortellingene sier, ikke som fakta.

**Omtrentlige årstall** i rekkefølgekort er merket, også i de eldre fagene. Der kildene er uenige eller bare gir omtrentlig tid, sier kortet det.

**Nytt innhold følger med oppdateringen.** Etter en oppdatering av appen kunne det ta opptil en time før de nye kortene ble hentet. Nå hentes de med en gang appen starter i den nye utgaven.

Beslutninger som skal holde:

- Et nytt fag er ikke ferdig før det har emner, kilder, tegning i Samlingen og en plass i spillene. En test feiler hvis et fag mangler i spillene.
- Trosinnhold skrives som tro. Årstall som er anslag, merkes.

528 automatiske tester består, og produksjonsbygget lages uten feil. Balansen i Ekspedisjonen er simulert på nytt med de nye fagene og er den samme innenfor to prosentpoeng.

Kontrollert i iPhone 17 Pro-simulatoren i hjem-skjerm-appen mot produksjonsbygget kjørt lokalt: pakke 2.4.0 hentet inn over eldre historikk, en påbegynt reise fortsatt på samme spørsmål, de tre fagene i Emner, innføringen og et spørsmål om norrøn mytologi, og svaret på plass etter at appen var lukket helt og åpnet igjen. Tegningene til de nye fagene er sett på som bilder, ikke i Samlingen. Mørk modus og de to andre stilene er ikke sett på nytt, siden skjermene er de samme.

Publisert 22. desember 2026: app 1.15.0, utgivelse `64d8d5a06418`, kunnskapspakke 2.4.0, via Wrangler fra `main` (`1a00658`), som alt var sendt til GitHub. `/version.json` viser den nye utgivelsen, `/` svarer med sikkerhetshodene, og `/api/*` som ikke finnes, svarer 404. Den installerte hjemmeskjermappen for den publiserte adressen i iPhone 17 Pro-simulatoren viste «En ny utgave er klar», oppdaterte seg fra 1.14.0 og hentet pakke 2.4.0 med en gang, selv om den nettopp hadde sett etter innhold. Den sto på Deg → Innstillinger etter at den var lukket helt og åpnet igjen.

## 1.14.0: Spill-fanen og Ekspedisjonen

Atlas har fått et sted for spill du spiller alene, og det første spillet: en reise der svarene holder deg i gang, og det du bommer på, kommer igjen.

- **Spill** er en ny fane, mellom Atlas og Quiz-off. Der ligger spillene som finnes, og et påbegynt spill står øverst med «Fortsett».
- **Ekspedisjonen** er en reise på 10–15 minutter. Velg Silkeveien, Langs norskekysten, Oldtidens Middelhav eller Til Månen og videre. Hver reise har sitt eget kart, 14 virkelige steder og spørsmål som passer til ruten.
- **Du velger veien selv.** Kartet deler seg, og du ser hva de neste stoppene er: et spørsmål, et hardt spørsmål med større lønn, et hvilested, et marked, et funn eller noe som hender. På slutten av hver etappe står en vokter som stiller flere spørsmål om ett emne.
- **Proviant** er det du lever av. Et galt svar koster, og forklaringen kommer alltid. Kortet du bommet på, kommer igjen senere på reisen, og klarer du det da, får du tilbake det du tapte.
- **26 gjenstander** virker sammen på ulike måter. Sekken har plass til fem, så du må velge. Regelen for hver av dem kan leses når som helst.
- **Når reisen er over,** ser du ruten på kartet, hva du tok igjen, og hvilke kort du kan øve mer på i en vanlig quiz. Kommer du fram, åpnes neste av fem trinn.
- **En trekiste** første gang du fullfører et trinn på en reise. Spill gir høyst én kiste om dagen. Vinner du mer, kommer neste kiste dagen etter.
- **Lyder** er korte og dempede, følger lydbryteren og kan slås av i sekken eller under Deg → Innstillinger.

Svarene i spill påvirker ikke repetisjonene og teller ikke i fremgangen. Historikken brukes bare til å velge kort, helst kort du har sett før. Reglene, balansen og kildene står i `docs/ekspedisjonen.md`, og delene neste spill skal bruke, i `docs/spill.md`.

Beslutninger som skal holde:

- Spill er for det du spiller alene. Quiz-off beholder sin egen fane. Bare spill som finnes, vises.
- Spill rører aldri repetisjonsplanen eller svarene. Vil du øve videre, starter spillet en vanlig quiz.
- Hvert steg lagres før noe beveger seg på skjermen, og tilfeldigheter avgjøres av reisens frø. Å lukke appen og prøve igjen gir det samme.
- Hva et svar kan koste, og hva som er usikkert, står på skjermen før du velger.
- Høyst én kiste om dagen fra spill til sammen, men ingenting fortjent går tapt.
- Alt som står om et sted, er kontrollert mot kilden som vises i spillet. Menneskene og hendelsene på veien er oppdiktet, og det står der også.
- Kort om Holocaust brukes ikke i spill.

Balansen er simulert med tusenvis av reiser. På trinn 1 kommer den som svarer riktig på 70 %, fram på 56 % av reisene. Med 90 % riktig er det 93 %, og med 50 % er det 17 %.

528 automatiske tester består (449 før 1.14.0), og produksjonsbygget lages uten feil. De nye testene dekker blant annet 2000 kart uten blindveier, hver gjenstand og hvert valg i hendelsene, at en reise lest tilbake i alle tilstander fortsetter likt, skadde og nyere lagringsposter, kort som forsvinner, to telefoner, én kiste om dagen og at ingenting gis to ganger.

Kontrollert i iPhone 17 Pro-simulatoren i hjem-skjerm-appen mot produksjonsbygget kjørt lokalt: de fire første stoppene av en reise spilt for hånd, med galt svar, kart brukt, marked, hvilested og kortet tilbake; en hendelse; appen lukket helt på kartet, midt i et skrevet svar med hint og på resultatet, og åpnet igjen på samme sted; oppdateringsbanneret med påbegynt reise; siste vokter klart, trekisten gitt og åpnet; en seier til samme dag, med beskjed om at kisten kommer senere; proviant som tok slutt; en reise avsluttet før tiden; «Svaret mitt var riktig»; øving på kortene i en vanlig quiz; sekken, reglene og kortet om et sted; tilbakemelding med skjermbilde av kartet. Morsom i lyst og mørkt, Normal i lyst og Kjedelig i mørkt, med fem faner på én linje i alle tre. Tilstander langt ut i reisen ble lagt inn med et lokalt hjelpeskript som ikke er med i utgaven.

Ikke kontrollert i simulatoren: en hel reise spilt fra start til slutt for hånd, kisten som kommer dagen etter, reiser på trinn 3 til 5, sammenslåing fra to telefoner og skadde reiser (dekket av tester), at lydene høres riktig ut, redusert bevegelse på telefonen, VoiceOver i bruk, og bildefrekvensen på en ekte telefon. Balansen er simulert, ikke prøvd med ekte spillere.

Publisert 22. desember 2026: app 1.14.0, utgivelse `4e07ef82e03c`, kunnskapspakke 2.3.0, via Wrangler fra `main` (`adcd175`), som alt var sendt til GitHub. `/version.json` viser den nye utgivelsen, `/` svarer med sikkerhetshodene, og `/api/*` som ikke finnes, svarer 404. Den installerte hjemmeskjermappen for den publiserte adressen i iPhone 17 Pro-simulatoren oppdaterte seg fra 1.13.0, viste fem faner og de fire reisene i Ekspedisjonen, og sto på valget av reise etter at den var lukket helt og åpnet igjen. En reise er bare spilt lokalt.

## 1.13.0: Trygg lagring

Månedene med øving skal overleve det en telefon kan møte: en skadet database, en lagring som ble avbrutt, en dårlig utgave eller en ny telefon. Og du skal kunne se at det er trygt.

- **Trygghet** under Deg → Innstillinger samler alt om kopier. Øverst står én setning: «Alt er trygt. Siste kopi i dag 14.05.»
- **Kopier av seg selv.** Atlas tar en kopi hver dag du øver, etter hver økt, og før noe stort skjer. Sju dager, fire uker og de tre siste før en endring beholdes. De ligger to steder på telefonen, atskilt fra resten av appen.
- **Kontroll ved oppstart.** Er enkelte oppføringer skadet, legges de til side og hentes tilbake der det går. Mangler historikken, spør Atlas før noe endres.
- **En redningsskjerm** når Atlas ikke kommer i gang: prøv igjen, hent tilbake fra en datert kopi, lagre alt som kan leses, installer biblioteket på nytt, eller bruk forrige utgave. Den virker også når resten av appen ikke gjør det.
- **Lagre en kopi i Filer** med delingsmenyen. Er det lenge siden sist og mye nytt, står det en liten rad på I dag, høyst én gang i måneden.
- **Slå sammen eller erstatte.** En kopi fra en annen telefon eller et tidligere tidspunkt kan slås sammen med det du har, uten at svar går tapt. Du ser hva som er i kopien før du velger, og kan angre i sju dager.

Alt som kan gå galt, med hva som skjedde før og hva som skjer nå, står i `docs/trygg-lagring.md`, sammen med reglene for kopier og sammenslåing.

Rettet underveis:

- Én uleselig verdi i databasen fikk appen til å bli stående på «Laster quiz…» for alltid.
- Kunne ikke kartene leses ved oppstart, så historikken tom ut, og et svar kunne skrive over repetisjonsplanen.
- En avbrutt nedlasting av en ny utgave kunne ta plassen til den forrige.

Beslutninger som skal holde:

- Ingenting erstattes uten at brukeren har valgt det, og det som er der, kopieres først.
- Historikken leses før alt annet ved oppstart. En feil i kart, bilder eller bibliotek må aldri få den til å se tom ut.
- Kopier på telefonen hjelper ikke når telefonen er borte. Appen sier det, i stedet for å love for mye.
- Nye funksjoner med egen post i `settings` får kopi og redning uten mer arbeid, men må ta stilling til sammenslåing.
- Hentede bilder og spørsmål er med i filen, men ikke i kopiene på telefonen.

449 automatiske tester består (420 før 1.13.0), og produksjonsbygget lages uten feil. De nye testene dekker blant annet skadde oppføringer, avkortede kopier, feil kontrollsum, avbrudd mellom to skrivinger, full lagring, sammenslåing fra to telefoner, kister ved sammenslåing, angring, filer i versjon 1 og 2 og bytte til forrige utgave.

Kontrollert i iPhone 17 Pro-simulatoren i hjem-skjerm-appen mot produksjonsbygget kjørt lokalt, med 1273 svar og appen lukket helt mellom hvert forsøk: databasefilen overskrevet med støy og hentet tilbake fra redningsskjermen; databasen slettet; begge databasene slettet, med historikken tilbake fra det andre stedet; to svar, én plan og biblioteket gjort uleselige; en utgave med feil i siden og en som ikke startet i det hele tatt, begge med bytte til forrige utgave og videre til neste; tre oppstarter som ikke ble ferdige; kopi lagret i Filer; en fil med 1240 svar slått sammen med 25; erstatning og angring; påminnelsen; en hel quiz med ny kopi etterpå; tilbakemelding fra redningsskjermen. Morsom i lyst og mørkt; Trygghet og redningsskjermen også i Kjedelig.

Ikke kontrollert i simulatoren: full lagring og en databaseforbindelse som lukkes i bakgrunnen (dekket av tester eller kode, ikke fremkalt), sammenslåing fra to ekte telefoner, om iPhone rydder bort data over tid, VoiceOver i bruk, stilen Normal, og hvor lang tid en kopi tar på en ekte telefon med flere års historikk.

Publisert 22. desember 2026: app 1.13.0, utgivelse `23cc3c34b8f3`, kunnskapspakke 2.3.0, via Wrangler fra `main` (`05f2315`), som alt var sendt til GitHub. `/version.json` viser den nye utgivelsen, `/` svarer med sikkerhetshodene, og `/api/*` som ikke finnes, svarer 404. Den installerte hjemmeskjermappen for den publiserte adressen i iPhone 17 Pro-simulatoren viste «En ny utgave er klar», oppdaterte seg fra 1.12.0, viste app 1.13.0 og Trygghet i Innstillinger, og sto på samme side etter at den var lukket helt og åpnet igjen. Den hadde ingen svar, så automatiske kopier er bare prøvd lokalt.

## 1.12.0: Skattkister og Samlingen

Læring gir **kister**, og kistene gir **samlekort** laget av kunnskapen i Atlas. Kortene samles i **Samlingen**, en ny fane i Atlas.

- **Slik får du en kiste.** Dagens økt gir en trekiste, sølvkiste eller gullkiste etter hvor lang den var. Et emne der grunnlaget sitter, gir en sølvkiste fra faget med emnets eget kort, og en gullkiste når emnet sitter godt. Hvert 25. riktige svar uten hjelp gir en trekiste. Etter 3, 7, 14, 30 og flere dager med øving kommer en stjernekiste. Dagene trenger ikke komme på rad, så en fridag koster ingenting.
- **En velkomstgave.** Har du brukt Atlas fra før, får du én til fem kister for det du alt har lært.
- **Åpningen.** Trykk, og kisten rykker mens det lyser under lokket. Lokket slår opp, kortene kommer ut i vifte, og du snur dem ett og ett med teksten under. De sjeldneste får sitt eget lys. «Snu alle» og «Hopp over» går rett til oversikten. Lyden er dempet, følger lydbryteren og kan slås av. Med redusert bevegelse på telefonen, og i Kjedelig, snus kortene rolig der de ligger.
- **636 kort i 21 sett**: alle de 120 emnene, og mennesker, verk, land, begreper, hendelser og historiesyn som har et ordentlig sammendrag og en kilde. Hvert kort er tegnet av dataene: et motiv for faget eller emnet, omrisset av landet, initialer, årstall. De fem maleriene vises som de er.
- **Sjeldenhet betyr noe.** Vanlig, Sjelden, Epos og Legende følger av hvor mange forbindelser kortet har i Atlas, sammenlignet med kort av samme slag. Regelen, sjansene i hver kiste og garantien står i appen, under «Slik virker kistene».
- **Samlingen kan leses.** Et kort har sammendrag, det som skal sitte, forbindelser til andre kort og kilder, og knapper for å åpne emnet og teste deg på det. Kort du mangler, viser plassen sin og et hint, men ikke navnet.
- **Støv.** Et kort du har fra før, blir til støv. Fem like gir nok til å bytte til deg et kort du velger selv.
- **Kan slås av** under Deg → Innstillinger. Kortene beholdes, og det du fortjener i mellomtiden, kommer hvis du slår dem på igjen.

Kister som venter, står som en liten rad på I dag, på skjermen etter en økt og øverst i Samlingen. Reglene, sjansene, lagringen og beslutningene står i `docs/skattkister.md`.

Beslutninger som skal holde:

- Belønninger fortjenes ved å lære. Ingen kjøp, ingen frist, ingenting som tapes.
- Hva som er fortjent, regnes ut av historikken på telefonen. En protokoll med faste nøkler hindrer at noe gis to ganger, uansett omstart, oppdatering eller gjenoppretting.
- Kortene er dine før noe beveger seg på skjermen. Lukkes appen midt i åpningen, ligger de i Samlingen, og I dag tilbyr å vise dem.
- Kister leser svarene og repetisjonsplanen, men endrer dem aldri.
- Samlingen ligger i Atlas fordi den er kunnskap å lese, ikke en innstilling eller et mål på fremgang.
- Holocaust er et kort som de andre emnene, men med en dempet tegning og uten lys, lyd og gnister når det snus.

Rettet underveis: tilbakemeldingen klarte ikke å lage skjermbilde i Morsom, fordi fargeblandinger i stilen ikke kunne leses, og uten skjermbilde kunne den ikke lagres. Tegninger og ikoner manglet også i skjermbildet på iPhone. Begge deler gjelder hele appen, ikke bare de nye skjermene.

420 automatiske tester består (396 før 1.12.0), og produksjonsbygget lages uten feil. De nye testene dekker blant annet fordelingen av sjeldenhet mot tallene i appen, garantien, at ingenting gis to ganger, to kall samtidig, gjenoppretting av kopier med og uten kister, ukjente kort, skadde og nyere lagringsposter, og en økt fullført uten nett og en omstart før kisten er gitt.

Kontrollert i iPhone 17 Pro-simulatoren i hjem-skjerm-appen mot produksjonsbygget kjørt lokalt: siste spørsmål i dagens økt besvart og «Du fikk en sølvkiste» etterpå; trekiste, sølvkiste og stjernekiste åpnet i Morsom med kort snudd ett og ett; appen lukket helt midt i åpningen og åpnet igjen med kortene i behold; oppdateringsbanneret, med samme kort åpent i Samlingen etterpå; et sett, et kort, et manglende kort og et bytte med støv; «Test deg på kortet»; regelsiden; tilbakemelding fra Samlingen og fra oversikten over kortene; kister slått av, appen startet på nytt og kister slått på igjen. Morsom i lyst; Samlingen også i mørkt; Samlingen og en gullkiste i Normal; en gullkiste i Kjedelig. Økten nær slutten og den store samlingen ble lagt inn med et lokalt hjelpeskript som ikke er med i utgaven.

Ikke kontrollert i simulatoren: at lyden høres riktig ut, redusert bevegelse på telefonen (den rolige åpningen er sett i Kjedelig), åpningen med mørk modus valgt, velkomstgaven, en økt helt uten nett og gjenoppretting fra en fil (dekket av tester), VoiceOver i bruk, og bildefrekvensen på en ekte telefon.

Publisert 22. desember 2026: app 1.12.0, utgivelse `71aadc12c717`, kunnskapspakke 2.3.0, via Wrangler fra `main` (`67adf33`), som alt var sendt til GitHub. `/version.json` viser den nye utgivelsen, `/` svarer med sikkerhetshodene, og `/api/*` som ikke finnes, svarer 404. Den installerte hjemmeskjermappen for den publiserte adressen i iPhone 17 Pro-simulatoren viste «En ny utgave er klar», oppdaterte seg, viste Samlingen med 636 kort, og sto på samme sted etter at den var lukket helt og åpnet igjen. Den hadde ingen læringshistorikk, så velkomstkistene er ikke prøvd der.

## 1.11.0: Quiz-off mot venner

**Quiz-off** er en direkte quiz for 2–8 spillere, hver på sin telefon. Den har sin egen fane, mellom Atlas og Deg.

- **En fane for å spille med andre.** Appen har nå fire steder: I dag er det du skal gjøre i dag, Atlas er å utforske, Quiz-off er å spille mot andre, og Deg er fremgang og innstillinger. Quiz-off lå før som en rad på I dag under «Øv fritt»; den raden og tilbakeknappene til I dag i quiz-off er fjernet. Fanen åpner på startsiden for quiz-off, eller på spillet du er med i.
- **Spillet går videre på de andre fanene.** Bytter du fane i lobbyen eller etter spillet, holdes forbindelsen åpen, og Quiz-off-fanen får en prikk så lenge spillet pågår. Når verten starter spillet, går alle spillerne rett til første spørsmål, uansett hvor de er i appen; en påbegynt økt på I dag er lagret og kan fortsettes etterpå. Under spørsmålene er fanelinjen skjult, som i vanlige økter.

- **Start og bli med.** Én spiller starter et spill og får en kode på fire bokstaver. I lobbyen står koden, en QR-kode og lenken til spillet. De andre i rommet retter kameraet mot QR-koden og trykker på lenken; er de et annet sted, sender verten lenken med «Inviter» (delingsmenyen) eller «Kopier lenke». Lenken åpner quiz-off rett på «Bli med i spillet ABCD»: skriv navn, trykk én gang. Koden kan fortsatt skrives inn i appen.
- **Verten velger** fagområde (eller blandet), 5, 10 eller 15 spørsmål, 15, 20 eller 30 sekunder per spørsmål og form: flervalg, flervalg og skriving, eller med forklaringer.
- **Alle får samme spørsmål samtidig**, med nedtelling. Man svarer én gang. Riktig svar gir 100 poeng pluss inntil 50 for fart.
- **Med forklaringer** er omtrent hvert femte spørsmål et «forklar hvorfor»-spørsmål (minst ett, aldri det første). Alle skriver en forklaring på høyst 400 tegn og har 60 sekunder, uansett tiden verten valgte.
- **Så stemmer spillerne.** Alle ser fasiten og hva et godt svar bør ha med, og deretter svarene uten navn. Hver velger det svaret som ligger nærmest fasiten, på 30 sekunder. Eget svar står der, merket «Ditt svar», men kan ikke velges. Én stemme, og den kan ikke endres. Også den som ikke svarte, stemmer. Mens man venter, ser man hvem som har stemt, men ikke på hvem.
- **Svaret med flest stemmer vinner** 150 poeng, like mye som det beste svaret på et vanlig spørsmål. Deler flere svar flest stemmer, vinner alle. Svarte bare én, vinner det svaret uten stemming; svarte ingen, får ingen poeng. Avsløringen viser hvem som skrev hva, stemmene, vinneren, fasiten og forklaringen.
- **Etter hver runde** vises riktig svar, forklaringen, hva alle svarte og stillingen. Spillet går videre av seg selv etter 20 sekunder («Neste spørsmål om 14 s»), eller før hvis alle har trykket «Neste».
- **Spillet tåler at telefonen sovner.** Lukkes appen eller faller nettet ut, kommer spilleren tilbake til samme spørsmål. En runde venter til tiden er ute på en spiller som falt ut underveis.
- **Spørsmålene** er flervalg og korte tekstsvar fra kunnskapskjernen: 1279 av de 1520 kortene, og med forklaringer også de 120 forklaringskortene. Hint, «Jeg vil lære dette først» og «Godkjenn svaret mitt» finnes ikke i quiz-off, og svarene lagres ikke i læringshistorikken.

Slik er det bygd: ett lite rom på Cloudflare per spill (en Durable Object) nummererer hendelsene og holder klokken. Hver telefon lagrer hele hendelsesloggen og regner ut spillet selv, og retter svarene med Atlas' vanlige rettekode. Derfor må alle ha samme utgave av appen. Rommet holder svarene tilbake til runden er lukket og måler svartiden selv. Navn, svar og poeng slettes fra rommet 30 minutter etter spillet. Protokollen, reglene, kostnaden og beslutningene står i `docs/quiz-off.md`.

Beslutninger som skal holde:

- Spilltilstanden ligger på hver telefon som en nummerert hendelseslogg; rommet bestemmer bare rekkefølge og tid.
- Quiz-off bruker bare kort som følger med kunnskapspakken, og flervalg bare med kortets egne svaralternativer, slik at alle telefoner viser det samme.
- Quiz-off er sin egen fane (`#quizoff`) og et eget sted i appen, ikke en del av I dag, fordi det er noe du gjør sammen med andre og ikke en del av læringen. Fanen huskes som de andre når appen lukkes; et lagret spill eller en lenke åpner alltid den.
- Skjermen for quiz-off lever videre bak de andre fanene når den først er åpnet, slik at et spill ikke mister forbindelsen eller klokken fordi spilleren ser på noe annet.
- At spillet starter, er det eneste som flytter spilleren til en annen fane uten at spilleren har trykket på noe.
- En oppdatering av appen tilbys først når spillet er over.
- Lenken er appens egen adresse med koden (`/?quizoff=ABCD`) og inneholder ikke noe annet. Parameteren fjernes fra adressen så snart appen har lest den. Er telefonen allerede med i et annet spill, beholdes det til spilleren selv velger å forlate det.
- På iPhone åpnes en lenke alltid i Safari, ikke i hjem-skjerm-appen, og spillet havner der. Det er godtatt fordi et spill er kort og ikke rører læringshistorikken. En skanner inne i appen står på listen over senere arbeid.
- QR-koden lages i appen uten bibliotek (`src/lib/quizoff/qr.js`) og vises alltid som mørkt på hvitt med hvit kant, også i mørk modus. Den er lest riktig av en uavhengig leser for alle versjonene som brukes.
- `wrangler.toml` har nå et Worker-skript (`worker/index.js`) for `/api/*`. Resten serveres fortsatt som statiske filer uten at Workeren kjøres.
- Forklaringer avgjøres av spillernes stemmer, ikke av appen. Rommet teller ikke stemmene; det tar imot dem, holder dem tilbake til avsløringen og sender dem med i loggen, og hver telefon regner ut vinneren.
- Ingen kan stemme på sitt eget svar. Likt antall stemmer gir delt seier; to spillere som begge svarte, vinner derfor alltid begge, og det er godtatt.
- Navnene skjules bare på stemmeskjermen. Hvem som skrev hva, ligger i loggen på telefonen; det er godtatt for et spill mellom venner.
- En vunnet forklaring teller som riktig i stillingen, men tiden telles ikke med i uavgjort-regelen, fordi stemmingen ikke handler om fart.
- Avsløringen går videre av seg selv etter 20 sekunder, målt med rommets klokke. Knappen «Gå videre uten å vente» er fjernet. Er ingen tilkoblet, venter spillet.
- En stemmerunde koster én skrevet rad per stemme hos Cloudflare: et spill med 4 spillere, 8 vanlige spørsmål og 2 forklaringer skriver 64 rader mot 56 uten forklaringer.

396 automatiske tester består (283 før 1.11.0), blant dem to tester der tre simulerte telefoner spiller hele spill gjennom romlogikken med brudd, svar og stemmer uten nett, forklaringsrunder med stemming og delt seier, avsløringer som går videre av seg selv og omstart midt i stemmingen, og ender med samme spill. Produksjonsbygget lages uten feil. Mot `wrangler dev` spilte to skriptede spillere et helt spill med en forklaringsrunde og stemming, med identiske logger (`scripts/quizoff-smoke.mjs`). Stemmerundene og den automatiske overgangen er også spilt for hånd i nettleseren med tre spillere: valget av formen, en forklaring som overlevde en omlasting, en spiller som ikke svarte, en som ikke stemte, delt seier, en omlasting midt i stemmingen og avsløringer som gikk videre etter 20 sekunder, i alle tre stilene og i mørk modus.

Quiz-off-fanen er kontrollert i iPhone 17 Pro-simulatoren i hjem-skjerm-appen mot produksjonsbygget kjørt lokalt, med en skriptet vert: fanen mellom Atlas og Deg i Morsom og Normal; bli med på kode fra fanen; bytte til I dag i lobbyen, der Quiz-off-fanen fikk en prikk; dagens kapittel åpnet; verten startet, og appen gikk av seg selv til første spørsmål med fanelinjen skjult; appen lukket helt i en avsløring og åpnet igjen rett i spillet; sluttresultatet med fanelinjen tilbake og bare «Nytt spill»; oppdateringsbanneret først etter spillet; I dag uten den gamle Quiz-off-raden, og dagens kapittel der fortsatt. I Morsom brøt «Quiz-off» over to linjer med fire faner; ikonet står nå over teksten i alle stilene. Ikke kontrollert i simulatoren: Kjedelig og mørk modus for fanelinjen.

Stemmerundene og den automatiske overgangen er kontrollert i iPhone 17 Pro-simulatoren i hjem-skjerm-appen mot produksjonsbygget kjørt lokalt, med to skriptede motspillere, i Morsom i lyst: formen «Med forklaringer» valgt i lobbyen; avsløringen gikk videre av seg selv etter 20 sekunder uten at noen trykket «Neste»; et forklaringsspørsmål med 60 sekunder og flerlinjefelt; stemmeskjermen med fasit, kriterier og svarene uten navn, der eget svar var merket og ikke kunne velges; én stemme avgitt og bekreftet; avsløringen med vinner, stemmetall, 150 poeng og stilling. Ikke kontrollert i simulatoren: uavgjort, runder uten svar eller stemmer, lukking og gjenåpning midt i en stemmerunde, og de andre stilene og mørk modus for de nye skjermene (sett i nettleser).

Lenken og QR-koden er kontrollert i iPhone 17 Pro-simulatoren mot produksjonsbygget kjørt lokalt: verten startet et spill i hjem-skjerm-appen, QR-koden på skjermbildet av lobbyen ble lest med macOS' egen QR-leser og ga lenken til spillet, lenken åpnet Safari rett på «Bli med i spillet», ett trykk ga begge spillerne i samme lobby, og «Inviter» åpnet delingsmenyen med lenken. Safari hadde en eldre utgave lagret og viste «En ny utgave er klar» før bli med-steget; en invitasjon som ikke er brukt, huskes derfor nå gjennom en oppdatering, og bli med-steget sto der fortsatt etter at siden ble lastet på nytt. Lenker åpnes i Safari på iPhone, så dette er kontrollert der og ikke i hjem-skjerm-appen. Ikke kontrollert: skanning med et ekte kamera og «Kopier lenke».

Kontrollert i iPhone 17 Pro-simulatoren i hjem-skjerm-appen mot produksjonsbygget kjørt lokalt, med en skriptet motspiller: starte spill, lobby med valg og delingsmeny, bli med på kode, flervalg og skrevet svar (også et svar med skrivefeil som ble godkjent), avsløring, stilling og sluttresultat, forlate spillet, og appen lukket helt og åpnet igjen midt i et spørsmål og i en avsløring. Oppdateringsbanneret var skjult under spillet og kom fram etterpå. Morsom i lyst og mørkt, Kjedelig i lyst, Normal i lyst (inngangen og lobbyen).

Rettet under kontrollen: appen nektet å starte et spill fordi Safari meldte «uten nett» selv om nettet virket; kortene på startsiden hadde tomme tittellinjer i Morsom; koden øverst var usynlig i mørk Morsom.

Ikke kontrollert: to telefoner mot hverandre, mobilnett, at skjermen holdes våken, åtte spillere, meldingen om ulike utgaver, og rommet kjørt på Cloudflare (dvale, opprydding og gratisgrensene). Funnet, men ikke rettet: tilbakemeldingens skjermbilde kan inneholde spillernavn, og topplinjen i Morsom får ikke sin egen stil når fanelinjen er skjult, verken i quiz-off eller i vanlige økter.

Publisert 13. november 2026: app 1.11.0, utgivelse `6131c89dc479`, kunnskapspakke 2.3.0, via Wrangler fra `main` (`a155004`), som alt var sendt til GitHub. Workeren har nå rommet for quiz-off som Durable Object (`QUIZ_ROOM`); resten er de samme statiske filene. `/version.json` viser den nye utgivelsen, `/` svarer med sikkerhetshodene, og `/api/*` som ikke finnes, svarer 404. To skriptede spillere spilte et helt spill mot rommet på Cloudflare (`scripts/quizoff-smoke.mjs`): avvisning av feil utgave og ukjent rom, et brudd og en ny tilkobling midt i spillet, en forklaringsrunde med stemmer, en avsløring som gikk videre av seg selv etter 20 sekunder, like logger hos begge og et rom som ble slettet da alle hadde gått. Testen lot først den andre spilleren svare før den første var koblet til igjen over nettet; nå venter den på det. Den installerte hjemmeskjermappen for den publiserte adressen i iPhone 17 Pro-simulatoren, som sto på 1.10.0 midt i en fri quiz, viste «En ny utgave er klar», oppdaterte seg til 1.11.0 med fire faner og quizen fortsatt påbegynt. Fra Quiz-off-fanen ble den med i et spill mot en skriptet vert på rommet på Cloudflare, gikk av seg selv fra Atlas til første spørsmål da verten startet, kom tilbake rett i spillet etter å ha blitt lukket helt midt i et spørsmål, og spilte ferdig til sluttresultatet. Før publisering ble fanelinjen også sett i Kjedelig og i mørk modus. Fortsatt ikke kontrollert: to ekte telefoner, mobilnett, åtte spillere og gratisgrensene over tid.

## 1.10.0: Tre stiler – Morsom, Normal og Kjedelig, og et nytt ikon

Under Deg → Innstillinger → Visning velger du **Stil**. Funksjoner, spørsmål, retting og data er like i alle tre; bare utseendet endres, med en gang du velger. Valget lagres på enheten sammen med de andre innstillingene og gjelder også i mørk modus.

- **Morsom** (standard) er et nytt, lekent og gammeldags skrivebord, beskrevet under.
- **Normal** er det rolige uttrykket Atlas hadde før: papir og blekk, dyp grønn og serif-overskrifter.
- **Kjedelig** er helt uten pynt: Arial, svart på hvitt, tynne grå linjer og firkantede hjørner. Ingen skygger, uskarphet, bevegelse eller sperrede versaler. Alt er grått; bare riktig og feil beholder en dempet grønn og rød, fordi de bærer mening.

### Morsom: et skrivebord med vinduer

- **Appen er ett vindu på et skrivebord.** Kremfarget vindu med blekkfarget kant og hard skygge på en varm grå flate. Toppfeltet er en blå tittellinje med Atlas-merket og tilbakemeldingsknappen som tittelknapp. Fanelinjen er en oppgavelinje der fanen du står på, er en gul, nedtrykt tast.
- **Faste roller for fargene.** Oransje er den ene hovedhandlingen på skjermen. Gul er det som er valgt (fane, nivå, form, flervalgssvar). Blå er lenker og tittellinjer. Rosa og gult skiller vinduer fra hverandre (påbegynt og dagens kapittel). Grønt og rødt brukes bare for riktig og feil.
- **Det du kan trykke på, ser trykkbart ut.** Knapper, flervalg, sorteringskort, koblinger, nivåer og former har kant og hard skygge og trykkes inn når de velges. Lesetekst, forklaringer og lister forblir rolige: hårlinjer, ingen skygger.
- **Små vinduer med tittellinje** for dagens kapittel, påbegynte quizer og tilbakemeldingen etter svar. Tittellinjen sier «Riktig» i grønt eller «Ikke helt» i rødt.
- **Fremdrift som blokker**: rammede spor med oransje segmenter, og ett felt per spørsmål i økten. Seksjonsnavn er små navnelapper. Faner i Atlas og Deg er arkfaner.
- **Avrundet skrift** (SF Pro Rounded på iPhone) i stedet for serif. Mørk modus bruker samme lyse tittelfarger på et lilla-grått skrivebord.

### Nytt hjem-skjerm-ikon

Ikonet er et par gamle, runde briller med svart innfatning, sett litt fra siden med stengene synlige, og med en globus i hvert glass, på gul bunn. Det er ett ikon for alle tre stilene: iPhone lagrer ikonet når appen legges på hjem-skjermen, og en nettapp kan ikke bytte det senere. Har du Atlas på hjem-skjermen fra før, må appen fjernes og legges til på nytt for å få det nye ikonet. Tegningen ligger i `scripts/app-icon.svg`, og `public/icon-192.png` og `public/icon-512.png` er laget fra den.

Designbeslutninger som skal holde:

- Stilen settes som `data-look` på `<html>` (`fun`, `normal`, `boring`) av `src/lib/look.js`. `src/lib/design.css` er Normal. `src/lib/styles/desktop.css` (Morsom) og `src/lib/styles/boring.css` (Kjedelig) lastes etter den, og hver regel der er avgrenset til sin stil med `:where([data-look=…])`, så de aldri lekker inn i de andre og ikke endrer hvor tungt reglene veier.
- Hver stil har sine egne fargetokens for lyst og mørkt i sin egen fil. Morsoms tittelfarger (`--blue`, `--orange`, `--yellow`, `--pink`, `--green`, `--red`) er like i lyst og mørkt, og tekst på dem er alltid `--bar-ink`.
- En kopi av valget ligger i `localStorage`, så riktig stil vises før databasen er åpnet; statuslinjefargen følger stilen.
- I Morsom gis skygger og kanter bare til ting man handler med; lesestoff får ikke skygge.

Kontrollert i iPhone 17 Pro-simulatoren i den installerte hjem-skjerm-appen mot produksjonsbygget kjørt lokalt, i lyst og mørkt, også etter at appen ble lukket og åpnet igjen. Morsom: I dag, oppdateringsbanneret, innføring, flervalg med riktig og feil svar, tidslinje med sortering og retting, Lag en quiz, Atlas (Emner, Tid, Kart) og Deg. Bytte mellom alle tre stilene i Innstillinger; Normal og Kjedelig i Innstillinger, I dag og en tidslinje med retting; Kjedelig beholdt etter lukking og ny åpning, midt i en quiz. Det nye ikonet ble lagt på hjem-skjermen fra Safari; appen åpnet fra det, ble lukket helt og åpnet igjen på samme fane. 283 automatiske tester består, og produksjonsbygget lages uten feil.

Publisert 11. november 2026: app 1.10.0, utgivelse `2607d6a28d23`, kunnskapspakke 2.3.0, som statiske filer via Wrangler fra `main` (`bf6dfa1`), som alt var sendt til GitHub. `/version.json` viser den nye utgivelsen, `/` svarer med sikkerhetshodene, og `/icon-192.png` er det nye ikonet. Den installerte hjemmeskjermappen for den publiserte adressen i iPhone 17 Pro-simulatoren, som sto på 1.9.1 midt i en fri quiz, viste «En ny utgave er klar», oppdaterte seg til 1.10.0 i Morsom med quizen fortsatt påbegynt, og viste app 1.10.0 og innhold 2.3.0 på samme side etter at den var lukket helt og åpnet igjen. Den beholdt det gamle ikonet, slik iPhone gjør til appen legges til på nytt.

## 1.9.1: Sikkerhetskopier som kan leses tilbake, og rettelser etter en gjennomgang

Før 1.9.0 ble publisert, ble de siste endringene og resten av appen lest gjennom: oppstart, lagring, oppdatering, øktene og alle oppgavetypene. Dette ble rettet:

- **Sikkerhetskopien kan gjenopprettes.** Kopien inneholdt hele kunnskapsbiblioteket to ganger og ble over 30 MB, mens gjenopprettingen avviste filer over 20 MB. Ingen kopi appen lagde, kunne altså leses tilbake. Nå inneholder kopien bare det som er ditt: svarene, repetisjonsplanen, øktene, innstillingene og loggen. Den er noen få kilobyte for en ny bruker, og biblioteket som er installert, blir stående ved gjenoppretting. Eldre kopier med biblioteket i kan fortsatt leses (grensen er 100 MB). Etter gjenoppretting åpner appen på I dag med økten fra kopien.
- **Appen starter uten å lese 20 MB.** Ved hver oppstart ble alle lagrede filer lest inn i minnet for å telle bytes til Diagnostikk. Det skjer nå bare når Diagnostikk åpnes.
- **Feilmeldinger på norsk.** Meldinger fra lagring, gjenoppretting og påminnelse sto på engelsk. En fil som ikke er en sikkerhetskopi, gir en forklaring i stedet for en teknisk feil.
- **Kjenn igjen temaet: svaret avsløres ikke av alternativene.** De samme tre titlene var gale alternativer i seks av sju oppgaver, så det ukjente alternativet var alltid riktig. Alternativene trekkes nå ulikt for hvert tema, og alle titlene brukes.
- **Årstall før Kristus kan skrives.** Feltet for år i Historiske piler ga talltastatur også når svaret var «218 f.Kr.», så et riktig svar ble rettet som feil. Slike oppgaver får vanlig tastatur.
- **Lytt: avspillingsknappen virker etter at utdraget er ferdig.** Den store knappen gjorde ingenting; bare «Spill igjen» virket.
- **Mindre rettelser.** Et berøringsavbrudd fra systemet fjerner ikke lenger en kobling i Koble sammen. Lydkonteksten lukkes etter hver temaoppgave. Skjermbildet i tilbakemeldinger tegner menyikonene med riktig farge. Flaggalternativene har hvert sitt navn for VoiceOver. Zoomknappene på quizkartene og lukkeknappen på forbindelseskortet er 44 punkter. Naboreise sier at én grense mer enn korteste rute godtas, slik rettingen alltid har gjort. Datoen på I dag følger klokken når appen står åpen over natten.

Beslutning som skal holde: en sikkerhetskopi inneholder personlige data, ikke kunnskapsbiblioteket. Biblioteket er likt for alle og installeres fra appen.

Funnet, men ikke rettet: Lytt og Kjenn igjen temaet spiller gjennom Web Audio, som iPhone demper når ringebryteren står på lydløs, uten at appen sier fra. Et trykk på avspilling før opptaket er hentet, kan gi meldingen om manglende nett selv om nettet virker. Uttoningen i Lytt følger klokken og ikke lyden, så et opptak som bufrer, tones ut for tidlig. Filterbrikker og noen tekstknapper er 36 punkter høye. Disse må prøves på en telefon med lyd før de endres.

279 automatiske tester består, og produksjonsbygget lages uten feil. Produksjonsbygget er servert med `wrangler dev` og prøvd i den installerte hjemmeskjermappen i iPhone 17 Pro-simulatoren, som oppdaterte seg fra forrige bygg via «En ny utgave er klar» og viste app 1.9.1 og innhold 2.3.0. Sikkerhetskopien ble lastet ned (13 KB, uten kunnskapsbiblioteket), lagret i Filer, valgt igjen og gjenopprettet, og fremgangen sto der etterpå. Dagens kapittel, en fri quiz og en kartquiz var åpne samtidig; hver av dem kom tilbake på samme spørsmål med svaret slik det sto, også etter at appen var lukket helt og åpnet igjen. Fokus sto etter gjenåpning, alternativene i Kjenn igjen temaet varierte, zoomknappene på quizkartet virket, Diagnostikk viste lagringstallene, og I dag og et spørsmål var lesbare i mørkt utseende. Ikke prøvd i simulatoren: lyd, årstallsfeltet for år før Kristus og et påbegynt tekstsvar etter gjenåpning.

Publisert 9. november 2026: app 1.9.1, utgivelse `3ba3bc5f2725`, kunnskapspakke 2.3.0, som statiske filer via Wrangler fra `main` (`0d41adb`), som alt var sendt til GitHub. 1.9.0 ble aldri publisert for seg; endringene i den følger med her. `/version.json` viser den nye utgivelsen, og `/` og `/sw.js` svarer med sikkerhetshodene. Den installerte hjemmeskjermappen for den publiserte adressen i iPhone 17 Pro-simulatoren, som sto på 1.8.0, viste «En ny utgave er klar», oppdaterte seg til 1.9.1, og viste app 1.9.1 og innhold 2.3.0 på samme side etter at den var lukket helt og åpnet igjen.

## 1.9.0: Fortsett mellom quizer, velg fokus på I dag

**Ingen quiz går tapt når du starter en annen.** Før ble dagens økt lagt i en lukket liste nederst når man startet en fri quiz, og kortet for dagens kapittel tilbød å starte en ny plan. Nå er alle uferdige quizer åpne. Kortet for dagens kapittel sier «Fortsett der du var» også når økten er satt til side, quizen du sist brukte vises først, og de andre ligger under «Også påbegynt». En quiz kan avsluttes uten å miste svarene. Sluttskjermen tilbyr å gå tilbake til quizen du satte til side, for eksempel «Tilbake til dagens kapittel · 3 av 14 gjort».

**Startsiden sier hva du skal gjøre.** Når dagens økt er gjort, sier overskriften det, og mer samme dag er merket «Ekstra kapittel · frivillig». En økt som ikke er begynt, sier «Start» og viser hva den inneholder, i stedet for «Fortsett der du var» på 0 av 11. En ny økt i samme emne forklarer at den har kort du ikke har sett ennå, så den ikke ser ut som samme test en gang til.

**Fokus endres der du ser det.** Kortet for dagens kapittel viser fokus (fagområder og rekkefølge) med «Endre»: velg neste kapittel, fagområder og om historien skal følges gjennom tid. Et emne kan også gjøres til neste kapittel fra emnesiden i Atlas → Emner. Alle innstillinger lagres med en gang; før forsvant valg av fagområder når appen ble lukket hvis man ikke trykket «Lagre».

Beslutningene står i `docs/levels-and-story.md`. Kunnskapspakken er uendret (2.3.0). 276 automatiske tester består, og produksjonsbygget lages uten feil. Produksjonsbygget er servert med `wrangler dev` og prøvd i en nettleser som etterligner iPhone, lyst og mørkt: pause i dagens økt, fri quiz, omlasting, fortsette begge, tilbake fra sluttskjermen, avslutte en quiz, ferdig dagens økt med et ekstra kapittel, og fokus valgt fra I dag og fra Emner etter omlasting. Sjekken i den installerte hjemmeskjermappen i iPhone 17 Pro-simulatoren ble gjort sammen med 1.9.1.

## 1.8.0: En gjennomgått kunnskapskjerne og hint i to trinn

**Hele kunnskapskjernen er gått gjennom.** Hvert fagområde ble lest i fire runder: to for riktighet, én for om spørsmålene er verdt å vite og stilt slik en god lærer ville stilt dem, og en siste kontroll av omskrivingene. Kuriositeter, nakne årstall og rekordtall er byttet ut med spørsmål om hva ting er, hvorfor de skjedde og hva de førte til; ankre som 1814 og 1905 testes fortsatt skarpt. Kjernen har nå 1520 kort i 120 emner. 329 kort som spurte om noe som ikke var verdt å vite, er erstattet av nye kort med nye ID-er, og læringshistorikken på de gamle kortene følger ikke med. Regelen «Verdt å vite, ikke quiz» står i `docs/curriculum-authoring.md`.

**Fakta kontrollert mot Store norske leksikon.** Gjennomgangen ble gjort uten tilgang til snl.no, og 310 påstander ble satt på vent. Alle er nå kontrollert mot SNL, med offentlige etater og museer der SNL ikke dekker saken: 222 stemte, 45 er rettet og 40 omformulert fordi kildene gir et spenn eller er uenige. Blant rettelsene: Danmark deltok ikke i selve invasjonen av Irak i 2003, Stalin var enehersker i praksis fra slutten av 1930-årene, over 2100 norske sjøfolk omkom i første verdenskrig, Parthenon ble sterkt skadet, ikke sprengt, i 1687, og Svalbardtraktaten har nesten 50 land. Andelen treller i vikingtiden spørres nå som spennet i anslagene, fordi kildene er uenige. Tre påstander som ingen autoritativ kilde dekker, står igjen i `docs/fact-check-queue.md`.

**Hint i to trinn** (`src/lib/hints.js`). Alle kort har et skrevet hint, et holdepunkt fra sammenhengen som ikke gir bort svaret, og bygget stopper kort uten hint. «Hint» viser det skrevne hintet, og «Mer hjelp» viser et trinn laget av svarets form: antall tegn eller ord og forbokstav for navn, tiåret (eller århundret når kortet har toleranse) for årstall, størrelsesorden for tall og ett galt alternativ strøket ut for flervalg. Hvor langt eleven gikk, lagres som `hintLevel`, og hintene står der fortsatt når appen åpnes igjen.

**En påbegynt økt fortsetter etter oppdateringen.** En økt som var lagret før de nye kortene kom, stoppet ved første kort som ikke finnes lenger, med «Spørsmålet er ikke tilgjengelig». Kort som er fjernet, hoppes nå over når økten åpnes eller gjenopptas, og svarene som alt er gitt, beholdes (`dropRetired` i `src/lib/session-journal.js`).

Kunnskapspakken er 2.3.0. 270 automatiske tester består, og produksjonsbygget lages uten feil. Produksjonsbygget er servert med `wrangler dev` og prøvd i en nettleser som etterligner iPhone, lyst og mørkt: begge hinttrinnene i en flervalgsoppgave, det strøkne alternativet, og at hintene står der etter at siden er lastet på nytt. I den installerte hjemmeskjermappen i iPhone 17 Pro-simulatoren viste produksjonsbygget app 1.8.0 og innhold 2.3.0, begge hinttrinnene og det strøkne alternativet virket, og etter at appen var lukket helt og åpnet igjen, sto økten på samme spørsmål med begge hintene.

Publisert 8. november 2026: app 1.8.0, utgivelse `07bb9dfcf104`, kunnskapspakke 2.3.0, som statiske filer via Wrangler fra `main` (`e4aaba4`), som alt var sendt til GitHub. `/version.json` viser den nye utgivelsen, og `/` og `/sw.js` svarer med sikkerhetshodene. Den installerte hjemmeskjermappen for den publiserte adressen i iPhone 17 Pro-simulatoren, som sto på 1.7.1, viste «En ny utgave er klar», oppdaterte seg og ble stående på I dag. Etter lukking og gjenåpning viste Innstillinger app 1.8.0 og innhold 2.3.0, og begge hinttrinnene virket i dagens kapittel.

## 1.7.1: Linser og linjer sammen

**Linsen bestemmer hvilke linjer som teller.** Hver linse har allerede vekter på relasjonstypene, og de samme vektene brukes nå på linjene: Verdenssystem vektlegger nobelpriser, Nettverk og møter nobelpriser og påvirkning, Geopolitikk nyheter. Linjene linsen vektlegger, kommer først blant de 30 som tegnes, og de andre tones ned på kartet og i listen. Under listen står det hva linsen vektlegger, og kortet for en linje sier om linsen legger vekt på den eller sier lite om den. En linse som ikke vektlegger noen av linjetypene (for eksempel Sivilisasjoner), endrer ingenting, og listen sier det. Felles emner er Atlas' egen gruppering og vektes ikke av noen linse. Varmekartet har ingen linse, så der vises alle linjer likt. Logikken er `lensLinkWeights` og `placeLinks` i `src/lib/world-graph.js`.

**Linjene synes over alle farger.** Pilene og Verdenssystems varme farger var den samme oransje tonen, så pilene forsvant. Hver linje har nå en lys kant under seg, som også holder dem lesbare over det mørke varmekartet.

**Ikoner i stedet for ord på kartknappene** (`src/lib/map-icons.js`). «Linse» og «Kart» er byttet ut med ikoner. Linsen er et øye med en lupe som iris, og varmekartet er fargede ruter. Hver karttype har sitt eget omriss: et rutenett for Standard, en globus, Mercator med breddegrader som sprer seg mot polene, Equal Earths avrundede sider, appelsinskallet med kutt, Sør opp med pil, ringer rundt Oslo, et hjerte og Peirces kvadrat med rute. Ikonene står også i menyen over karttyper. Knappene har fortsatt fullt navn for skjermlesere.

**Knappene trekker seg sammen når du bruker kartet.** Så snart du drar, knipper, zoomer eller trykker på kartet, viser knappene bare ikonet, og landknappen bare flagg og ↓. Et trykk på flagget viser navnet i tre sekunder, eller til du rører kartet igjen. Trykker du mens navnet vises, går du til omtalen under kartet. Når du velger et nytt land, vises navnet i tre sekunder. Linse- og kartknappen viser navnet mens menyen deres er åpen. Når Kart åpnes på nytt, vises navnene igjen.

**Rettelser fra en full gjennomgang av appen før publisering.**

- **Quiz om én person eller ett sted starter på et nivå som har spørsmål.** Nivåmenyen på en side som Marie Curie tilbød alle nivåer, og «Quiz om Marie Curie» på nivå 2 sa bare at det ikke fantes spørsmål. Menyen viser nå bare nivåene som har spørsmål om det du står på, og velger ditt quiznivå når det finnes der, ellers det nærmeste (`levelsWithQuestions` og `usableLevel` i `src/lib/levels.js`).
- **Ingen zoom ved dobbelttrykk.** To raske trykk zoomet hele siden, både på tekst og på flagget som skifter mellom flagg og navn. Hele appen bruker nå `touch-action: manipulation`, så to trykk er to trykk. Knipe-zoom virker fortsatt.
- **Mellomrom i datolinjen på I dag.** «6. NOVEMBER· 2 DAGER PÅ RAD» manglet mellomrommet før prikken.
- **Skjermbildet i en tilbakemelding viser lukkede seksjoner som lukket.** Innholdet i «Fordypning og forbindelser» og «Kilder» ble tegnet oppå hverandre i bildet selv om seksjonene var lukket.

263 automatiske tester består, og produksjonsbygget lages uten feil. Hele appen er gått gjennom i den installerte hjemmeskjermappen i iPhone 17 Pro-simulatoren, lyst og mørkt, med lukking og gjenåpning underveis: oppdateringsbanneret (fremgang og side beholdes), søk, en personside og quiz om personen, tilbakemelding som lagres og fører tilbake til samme svar, en økt som fortsetter på samme spørsmål etter omstart, Tid med epoker, Emner, Deg (fremgang, siste svar, økten, innstillinger), og Kart: karttyper, linser, bryterne for piler, stiplede linjer og varmekart, kortet for en linje, valg av nytt land, knapper som trekker seg sammen, og flagget som viser navnet og skjules igjen ved zoom. Et nytt trykk på flagget mens navnet vises går til omtalen; to svært raske trykk viser bare navnet.

Publisert 6. november 2026: app 1.7.1, utgivelse `48ea166881d5`, kunnskapspakke 2.2.2 (uendret), som statiske filer via Wrangler fra `main` etter at `main` var sendt til GitHub. `/version.json` viser den nye utgivelsen, og `/` og `/sw.js` svarer med sikkerhetshodene. Den installerte hjemmeskjermappen for den publiserte adressen i iPhone 17 Pro-simulatoren fant den nye utgaven, oppdaterte seg og beholdt Italia på Globus. Etter lukking og gjenåpning trakk knappene seg sammen når kartet ble dratt, flagget viste navnet, et dobbelttrykk zoomet ikke, Innstillinger viste app 1.7.1, og siden for Marie Curie startet på nivå 3.

## 1.7.0: Forbindelser og varmekart på kartet

Publisert 6. november 2026: app 1.7.0, utgivelse `873e7755ff74`, kunnskapspakke 2.2.2 (uendret), som statiske filer via Wrangler fra `main` etter at `main` var sendt til GitHub. Safari i simulatoren fant den nye utgaven på den publiserte adressen, oppdaterte seg og viste Kart med forbindelseslinjene og lagknappen.

**Velger du et land eller en person i Atlas → Kart, tegnes forbindelsene til andre land.** Hele linjer med pilspiss er kildebelagte forbindelser med retning: nobelprisvinnere og institusjonen de var knyttet til da prisen ble tildelt, påvirkning mellom tenkere, og nyheter som omtaler et annet land. Stiplede linjer uten pilspiss er land som nevnes i samme emne i Atlas, for eksempel Brasil og Angola i «Oppdagelsesreisene» eller Egypt og Hellas i «Antikkens Hellas». Linjene er tykkere jo flere forbindelser det er, og vifter ut når flere går samme vei. Inntil 30 land tegnes, de sterkeste først.
- **Trykk på et land med linje**, på kartet eller i listen «Forbindelser på kartet»: linjen utheves, de andre tones ned, landet får navn, og et kort sier hva forbindelsen er, med kildesetningen eller emnet. Emnene i kortet åpnes i Emner. Trykk på landet igjen eller på «Gå til …» for å gå dit. På globusen snus kloden til landet først, og land på baksiden får ingen linje.
- Norge har nå forbindelser til 33 land (4 fra registrene alene), Brasil til 14 (2), Egypt til 37 (0), og 93 av 172 land har minst én. Grenser, regioner og hovedsteder er geografi og tegnes ikke som linjer.

**Varmekart: «Innhold i Atlas».** Kartet kan farges etter hvor mye av Atlas som er knyttet til hvert land: emner, spørsmål og personer, steder og verk. Skalaen er logaritmisk, så land med lite innhold synes. 164 land har noe. Under landet står «I Atlas» med antallet, knapper til emnene og «Øv på spørsmål om …», som starter en quiz med bare de spørsmålene.

**Slå av og på.** Lagknappen nederst til venstre på kartet åpner «Vis på kartet» med tre brytere: Piler (kildebelagte forbindelser), Stiplede linjer (felles emner) og Varmekart. Hver kan slås av for seg, og valgene huskes på enheten, også etter at appen lukkes. Listen «Forbindelser på kartet» under landet følger bryterne, og er begge linjetypene av, står det der med en knapp som slår dem på igjen. Varmekartet erstatter linsens farger mens det er på; slås det av, kommer linsen du hadde tilbake. Linsemenyen har bare linser.
- Bryterne er skjult når de ikke brukes. Panelet lukkes litt etter siste endring, så kartet viser hva som ble endret, og ellers ved et trykk utenfor, når siden rulles, eller med Esc. Det samme gjelder linse- og kartmenyen. Et trykk på kartet som lukker en meny, velger ikke et land.

**Hvordan et emne eller spørsmål knyttes til et land** (`src/lib/content-places.js`): teksten i emnet (tittel, sammendrag, leksjon og hovedpunkter) og i spørsmålet (spørsmål, svar og forklaring) leses etter navn på dagens land og hovedsteder, også i genitiv («Norges»). Et emne får også landene spørsmålene i det nevner. Et registerspørsmål knyttes i tillegg til landet personen eller stedet det spør om hører til. England, Skottland, Wales og Nord-Irland regnes som Storbritannia, og Holland som Nederland.

Beslutninger som skal holde:
- Ingenting gjettes. Navn som like gjerne betyr noe annet, er utelatt: Georgia (også en delstat), Jordan og Niger (også elver), Sofia (Hagia Sofia) og hovedsteder som deler navn med andre steder (Santiago, San José, Kingston med flere).
- Historiske navn oversettes ikke til dagens land. Mesopotamia blir ikke Irak, og Romerriket blir ikke Italia, med mindre teksten selv nevner landet. Kartet viser dagens land, og forklaringen under kartet sier det.
- En linje mellom to land som nevnes i samme emne sier bare at Atlas behandler dem sammen, ikke hva forbindelsen var. Kortet og listen sier derfor «Emnet … nevner både …».

**Lett for telefonen.** Registeret over innhold per land bygges én gang når Kart åpnes (rundt 13 ms på en Mac), og bare det valgte stedet regnes ut deretter (under 2 ms for Norge, som har flest emner).

Logikken er `contentPlaces` og `placesIn` i `src/lib/content-places.js` og `placeLinks` i `src/lib/world-graph.js`, med tester for navnematching (genitiv, lengste navn først, Sør-Sudan og Guinea-Bissau, utelatte navn), at hvert land samler emner, spørsmål og elementer uten dobbelttelling, de stiplede forbindelsene, at hver linjetype kan slås av for seg, og at registeret bygges én gang. 261 automatiske tester består, og produksjonsbygget lages uten feil. Kontrollert i den installerte hjemmeskjermappen i iPhone 17 Pro-simulatoren, lyst og mørkt: Brasil og USA på flatt kart og globus, kortet med «Gå til USA», listevalget som snur globusen, varmekartet over hele verden, «I Atlas» for USA, «Øv på spørsmål om USA» som startet en quiz med ti spørsmål, og at varmekartet var valgt etter at appen ble lukket og åpnet igjen. Bryterne er kontrollert på samme måte: hver av dem av og på, at valgene huskes etter at appen lukkes, meldingen når begge linjetypene er av, at linsen kommer tilbake når varmekartet slås av, at panelet lukker seg selv etter en endring, og at et trykk på kartet som lukker panelet ikke velger et land.

Funnet underveis og rettet: når kartet ble rullet fram, havnet knappene øverst på kartet under statuslinjen. Kartet holder nå avstand til den.

## 1.6.1: Rettelser etter en runde gjennom hele appen

Før 1.6.0 ble publisert, ble alle sidene gått gjennom i appen installert på hjemmeskjermen i iPhone 17 Pro-simulatoren: I dag med dagens kapittel, riktige og gale svar, lukking og gjenåpning midt i et spørsmål, Atlas → Tid, Kart (Standard og Globus) og Emner, Deg → Fremgang, Økten og Innstillinger, og Lag en quiz. Dette ble rettet:

- **Kartet rammer inn landet og naboene, ikke halve verden.** Utsnittet var landet pluss naboenes hele omriss. Frankrike grenser til Brasil gjennom Fransk Guyana, så et trykk på Brasil zoomet ut til et utsnitt fra Sør-Amerika til Paris, med Brasil nede i hjørnet og Argentina utenfor. Nå teller bare den delen av en nabo som ligger nærmest landet, og en stor nabo tas bare med så langt den ligger nær landet: Russland ved siden av Aserbajdsjan er Kaukasus, ikke Sibir. Brasil fyller nå kartet med alle naboene og navnene deres. Logikken ligger i `regionFrame` i `src/lib/map-view.js`, med tester for Brasil, Aserbajdsjan og Norge.
- **En ny fane åpner øverst.** Byttet du fra en side du hadde rullet ned på, åpnet neste fane like langt nede, så overskriften var borte. Nå åpner I dag, Atlas og Deg alltid øverst. Trykker du på fanen du allerede er i, går du til toppen og tilbake til fanens start, for eksempel fra Lag en quiz til I dag, slik andre iPhone-apper gjør.
- **Tall brytes ikke midt i.** «12 000» ble delt over to linjer som «12» og «000», og «4000 f.Kr.» som «4000» og «f.Kr.». Det siste byggesteget for kunnskapspakken (`scripts/package-knowledge.mjs`) setter nå hardt mellomrom i sifergrupper og mellom årstall og f.Kr./e.Kr. i all tekst (`src/lib/typography.js`). Retting av svar påvirkes ikke, fordi svarene normaliseres før de sammenlignes, og en test sjekker begge deler. Kunnskapspakke 2.2.2 har bare denne endringen.
- **Pilene i listene i Atlas og Deg.** To stilark tegnet hver sin pil. Den ene ble vridd til en vinkel ved siden av «›», og i lange rader lå den oppå teksten (Peter Medawar under Brasil). Nå er det én pil, og den tar plass i raden. Quiztemaer under Deg → Fremgang hadde i tillegg en egen «→».
- **«1 riktig», ikke «1 riktige».** Gjelder linjen over spørsmålene i økten, Quiztemaer og innholdsdekningen. Linjen over spørsmålene brytes nå slik at skilletegnet står på slutten av linjen og ikke først på neste.

Beslutning som skal holde: tall, årstall og tidsregning skrives med hardt mellomrom i innholdet, og det gjøres i byggingen, ikke for hånd i hver tekst.

Funnet, men ikke rettet: verdenskartet er laget uten Antarktis (se `docs/map-sources.md`). Det merkes ikke på det flate kartet, men på Globus, Fra Oslo og Kvadrat mangler et helt kontinent rundt Sydpolen. Det krever nye kartdata fra Natural Earth.

250 automatiske tester består, og produksjonsbygget lages uten feil. Hver rettelse ble kontrollert i den installerte hjemmeskjermappen i simulatoren etter oppdatering fra 1.6.0: Brasil og naboene på kartet, fanebytte fra en nedrullet side, trykk på I dag fra Lag en quiz, «11 000» på én linje etter at innholdet ble oppdatert til 2.2.2, pilene under Brasil og i Quiztemaer, og at økten fortsatte på samme spørsmål etter at appen ble lukket og åpnet igjen.

Publisert 5. november 2026: app 1.6.1, utgivelse `4916cc20872a`, kunnskapspakke 2.2.2, som statiske filer via Wrangler fra `main` etter at `main` var sendt til GitHub. 1.6.0 ble aldri publisert for seg; endringene i den følger med her. En installert 1.5.0 i Safari i simulatoren fant den nye utgaven, oppdaterte til 1.6.1 og hentet innhold 2.2.2.

## 1.6.0: Verden som globus, hjerte og kvadrat

Denne utgaven bygger på tilbakemeldinger fra de første brukerne.

**Kartet kan tegnes på ni måter.** Under Atlas → Kart har kartet fått en knapp, «Kart», ved siden av landet du ser på. Der velger du projeksjon: Standard, **Globus**, Mercator, Riktige arealer (Equal Earth), Appelsinskall (Goode), Sør opp, Fra Oslo, Hjerte (Werner) og Kvadrat (Peirce). Under kartet står det én setning om hva projeksjonen beholder og hva den ofrer, for eksempel at Grønland ser like stort ut som Afrika i Mercator, selv om Afrika er omtrent fjorten ganger større.
- **Globusen snus med fingeren** og zoomes med knip. Trykker du på et land, snur kloden seg dit og zoomer inn på landet og naboene. Baksiden av kloden er skjult, og kloden er skyggelagt som en kule.
- Linser, farger, landnavn og valg av land virker på samme måte i alle projeksjonene. Valget og utsnittet huskes for hver projeksjon når appen lukkes og åpnes igjen.
- Tegningen gjøres på telefonen: kartfilen er lagret som ekvirektangulære lengde- og breddegrader, så punktene leses tilbake og projiseres med d3-geo og d3-geo-projection (ISC-lisens, låst til versjoner fra 2021–2024). Ingen nye kartdata lastes ned.

Beslutning som skal holde: projeksjonene finnes bare i Atlas → Kart. Oppgavene bruker fortsatt det flate kartet, fordi piler, grenseruter og lagrede utsnitt i oppgavene regner med det.

**Flervalg uten tull.** De tolv håndskrevne introduksjonsspørsmålene (Kennedy, Lincoln, D-dagen og de andre) hadde to gale svar hver, og de fleste var umulige: Jupiter, en Mars-base og andre verdenskrig for Lincoln. Tre spørsmål røpet dessuten svaret («landgangen i Normandie» → Frankrike). Nå har alle tre gale svar fra samme felt, gjerne vanlige misforståelser: frigjøringserklæringen *avskaffet ikke* slaveriet i hele USA, tyskerne ventet landgangen ved Calais, og Apollo 8 fløy rundt månen før Apollo 11 landet. Forklaringen etter svaret sier hvorfor de nærmeste alternativene er feil.
- Reglene for flervalg var bare kontrollert for pensumet, ikke for de håndskrevne spørsmålene. Nå bruker begge samme kontroll (`choiceProblems` i `src/lib/core-curriculum.js`), og en test stopper et introduksjonsspørsmål som bryter den.
- Kontrollen ser nå også etter ordstammer som bare spørsmålet og det riktige svaret har felles («uavhengighetserklæringen» → «uavhengige»). Den fant samme feil i pensumet: spørsmålet om uavhengighetserklæringen hadde «George Washington var konge» som alternativ, og spørsmålet om kinesiske embetsmenn sto med svaret i spørsmålet. Begge er rettet. De 17 andre advarslene må vurderes én for én; mange er ord som er felles uten å røpe noe.

**«Godkjenn svaret mitt».** Knappen het «Svaret mitt var riktig» og ble lest som om appen skrøt av sitt eget svar. Den er nå skrevet som en handling, med en linje under om hva den er til. En egengodkjenning merkes «Godkjent av deg», kan angres før neste spørsmål, lagres som egenvurdering sammen med det du skrev, og gir aldri «Satt lett». Deg → Fremgang viser hvor mange svar du har godkjent selv, og en tilbakemelding tar med de siste 20, slik at formuleringer appen burde godta kan legges inn.

**Linsene påstår ikke mer enn de vet.** Kartet skrev «Gjennom lineær frelseshistorie» over forbindelsene til Fijis utsatte grunnlovsavstemning, selv om den linsen ikke sier noe om Fiji. Nå får forbindelsene linsens navn bare når linsen faktisk ser stedet, og ellers står det at linsen sier lite om det.

Relativitet og kvanter fantes allerede: Atlas → Emner → Naturvitenskap → «Relativitet og kvanter».

Kunnskapspakke 2.2.1 inneholder de rettede pensumspørsmålene. 244 automatiske tester består, og produksjonsbygget lages uten feil. iOS-simulatoren finnes ikke i miljøet der dette ble laget. Derfor ble endringene kontrollert mot produksjonsbygget i Chromium med iPhone-størrelse og berøring, i lyst og mørkt: projeksjonsmenyen, dra for å snu globusen, trykk på Australia som snur og zoomer kloden dit, Hjerte og Mercator med forklaringen under kartet, at valget huskes etter omlasting, Fiji med frelseshistorielinsen, og egengodkjenning med angring og lagret vurdering. Kontrollen i iPhone 17 Pro-simulatoren og som hjemmeskjermapp gjenstår, og utgaven er ikke publisert.

## 1.5.0: Appen husker hvor du var, og kartet går til det du velger

**Åpne der du slapp.** Når appen lukkes og åpnes igjen, kommer du tilbake til samme sted: fanen (I dag, Atlas, Deg) og underfanen, siden du hadde åpen, søket, valgt emne i Emner, tidslinjens epoke, fag og valgte emne, valgene i fri øving og hvor langt ned du hadde rullet. Kartet beholder linse, land og utsnitt. Den påbegynte økten med skrevne svar ble allerede lagret og er uendret.

Beslutning som skal holde: etter mer enn 12 timer åpner appen på I dag igjen, med tom søkelinje og uten åpen side, men beholder fanevalg, tidslinjevisning og øvingsvalg. Tilstanden lagres i `localStorage` på enheten (`src/lib/ui-state.js`) og sjekkes felt for felt, så en skadet eller eldre lagring aldri hindrer appen i å starte. En lenke med egen `#rute` vinner over det lagrede.

**Kartet**
- Trykk på et land, og kartet glir inn til landet sammen med nabolandene. Små land får alltid nok omgivelser rundt seg, og store naboskap (Russland, Kina) viser bare landet (`neighbourhoodFrame` i `src/lib/map-view.js`).
- Navnet på valgt land står på kartet, og nabolandene får navn når de er store nok på skjermen.
- De 20 linsene lå som en rad med knapper oppå kartet. Nå er det én knapp, «Linse», som åpner en liste over kartet.
- Kartet åpnet seg stadig lenger ut hver gang appen ble startet på nytt, fordi det lagrede utsnittet ble tilpasset før kartet visste sin egen størrelse. Det er rettet.

**Hvert skjermbilde har én jobb.** Jeg gikk gjennom alle skjermbildene og hvordan man kommer dit. I dag er det du skal gjøre i dag, Atlas er å utforske på egen hånd, og Deg er fremgang og innstillinger. Fire steder passet ikke:
- Emner → Tidslinje er fjernet. Visningen var eldre enn Atlas → Tid og viste de samme emnene i tidsrekkefølge, med færre muligheter. Emner viser nå bare fagområdene.
- Deg → Fremgang → «Emner» het det samme som Atlas → Emner, men viste quiztemaene du har øvd på. Den heter nå «Quiztemaer».
- Innholdsdekning handler om hva biblioteket inneholder, ikke om din fremgang. Den ligger nå under Innstillinger → Diagnostikk.
- Vektingen av påvirkning, aktualitet og nærhet kunne endres to steder. Den endres nå bare under Kart, der du ser hva den gjør, og Deg → Økten viser verdiene med en knapp dit. Teksten ved glidebryterne sier nå riktig at vektingen styrer fri quiz fra registrene, ikke dagens kapittel.

Beslutning som skal holde: én ting skal ha ett sted. Når noe kan nås fra flere skjermbilder, er det snarveier til samme side, ikke kopier.

**Testing som hjemmeskjermapp.** Atlas brukes som installert app. Testene i simulatoren gjøres nå med produksjonsbygget servert lokalt (`npx wrangler dev`), lagt til på hjemskjermen fra Safari, åpnet derfra, og lukket og åpnet igjen. Dette står i `AGENTS.md`.

Kontrollert slik i iPhone 17 Pro-simulatoren: appen ble avsluttet helt og åpnet fra hjemskjermen igjen, og kom tilbake til Atlas → Tid med middelalderen, verdenshistorie og samme rulling, og til Kart med Egypt, linsen «Store personer» og samme utsnitt. Oppryddingen ble kontrollert på samme måte: en app som sist sto på Innholdsdekning åpnet på Oversikt etter oppdateringen, Fremgang viser «Quiztemaer», «Endre vektingen i Kart» åpner Kart med glidebryterne, Emner har ingen tidslinjeknapp, Innholdsdekning ligger under Diagnostikk, og appen kom tilbake til Innstillinger etter at den ble lukket helt. 236 automatiske tester består.

Publisert 5. november 2026: app 1.5.0, utgivelse `72202032d8cc`, kunnskapspakke 2.2.0 (uendret), som statiske filer via Wrangler fra `main` etter at `main` var sendt til GitHub. En installert 1.4.0 i Safari i simulatoren fant den nye utgaven på den publiserte adressen, oppdaterte seg og viste Fremgang med «Quiztemaer» og uten Innholdsdekning.

## 1.4.0: En tidslinje du kan utforske

Tidslinjen under Atlas → Tid er tegnet om fra en rad prikker til et kart over tid.

- **Logaritmisk med plass til de siste århundrene**: skalaen var allerede logaritmisk, men regnet fra i dag, så 2000–2026 tok over en tredjedel av bredden mens 74 emner trengtes sammen til venstre. Nå regnes avstanden fra i dag pluss 50 år: år 0 ligger ved en femdel, 1500 ved halvparten, 1900 ved tre firedeler og 2000 ved ni tideler. Dagens kapittel på I dag bruker samme skala.
- **Hvert emne er en strek over hele perioden**, stablet i rader så ingen overlapper, og farget etter hvor godt det sitter.
- **Dra langs tidslinjen** for å se et årstall og hvilke emner som pågikk da. Med mus vises det samme ved hover, og piltastene flytter året.
- **Trykk på en strek** for å velge emnet: det fremheves sammen med emner i andre fag fra samme tid, og kan åpnes derfra.
- **Zoom inn på en epoke**: da blir skalaen lineær med runde årstall, og listen under viser bare den epoken.
- **Fremhev et fag**: de andre emnene tones ned, og listen viser bare faget.

Beslutning som skal holde: tidslinjens skala (`storyPosition` i `src/lib/story.js`) er egen for Tid og I dag. Tallinjen i anslå-året-oppgavene bruker fortsatt `yearToPosition`, slik at retting og svar er uendret.

Kontrollert i iPhone 17 Pro-simulatoren, i lyst og mørkt: dra langs tidslinjen, velge et emne, zoome til middelalderen og fremheve verdenshistorie, og den nye skalaen i dagens kapittel. 228 automatiske tester består.

Publisert 5. november 2026: app 1.4.0, utgivelse `a03f28acaa16`, kunnskapspakke 2.2.0 (uendret), som statiske filer via Wrangler fra `main` etter at `main` var sendt til GitHub. En installert 1.3.1 i Safari i simulatoren fant den nye utgaven på den publiserte adressen, oppdaterte seg og viste den nye tidslinjen.

## 1.3.1: Filene serveres direkte

Appen ser ut og virker som 1.3.0. Endringen gjelder hvordan Cloudflare leverer filene: i stedet for at Workeren pakker ut hver fil ved hver forespørsel, serveres `build/` som statiske filer. Kunnskapspakken krevde omkring 60 ms prosessortid per nedlasting med den gamle løsningen, mens gratisplanen tillater 10 ms. Nå brukes ingen prosessortid, så første installasjon og oppdateringer er mindre utsatt for feil. Sikkerhetshodene ligger i `build/_headers`, og `/version.json` erstatter `/health`.

Publisert 5. november 2026: app 1.3.1, utgivelse `2549ed8cd190`, kunnskapspakke 2.2.0 (uendret), som statiske filer via Wrangler fra `main` etter at `main` var sendt til GitHub. `/`, `/sw.js` og kunnskapspakken svarer med sikkerhetshodene, ETag og Brotli-komprimering, og `/_app/immutable/*` caches i ett år. `/_headers` og `/health` svarer 404. I iPhone 17 Pro-simulatoren oppdaterte en installert eldre utgave seg mot det lokale bygget, og den publiserte adressen viste I dag med dagens kapittel.

## 1.3.0: Et atlas, ikke en mal

Hele grensesnittet er tegnet om, slik at appen ser ut som et redigert oppslagsverk og bruker skjermen bedre. Funksjoner, spørsmål, retting og data er uendret.

- **Mer innhold høyere opp**: toppfeltet er omkring 48 pt i stedet for 120, og «Gi tilbakemelding» er en ikonknapp som fortsatt finnes på alle skjermer, også under en økt. Fanelinjen fordeler de tre fanene over hele bredden.
- **Typografi og linjer i stedet for kort**: serif til titler, spørsmål, årstall og tall; tynne linjer, innrykk og luft deler opp innholdet. Et fylt kort brukes bare til det ene som skal ha oppmerksomheten på en skjerm (dagens kapittel, spørsmålet). Lister er linjerte rader.
- **I dag**: dagens kapittel og startknappen ligger over bretten. «Slik fungerer Atlas» er én sammenleggbar linje.
- **Økten**: tynn fremdriftslinje med teller, spørsmålet øverst, handlingen i en fast bunnlinje. Tilbakemeldingen viser svaret stort, så forklaringen, og samler sammenheng og kilder i sammenleggbare rader. Flervalg, tidslinjer, koblinger, kart, melodier og avstander følger samme formspråk.
- **Atlas**: Tid er en tidslinje med epoker langs en rygg, Kart fyller bredden med historiesynene lagt på kartet, og Emner er en linjert innholdsfortegnelse.
- **Deg**: én rad med faner og én rad med underfaner som aldri deler ord. Fremgangen vises som tall og tynne søyler, innstillingene i grupper.
- **Ingen emoji**: landenes flagg var emoji. Nå er de ekte flaggbilder (flag-icons, MIT-lisens, `public/vendor/FLAG-ICONS-LICENSE.txt`) samlet i `public/flags.json` og lastet ved første bruk. En test stopper emoji i spørsmålstekster.

Designbeslutninger som skal holde: farger, skrift, avstander og hjørner er tokens i `src/lib/design.css`, og skjermene bruker bare tokens. Felles komponenter ligger i `design.css`; I dag og øktene i `src/lib/styles/today.css`; Atlas og Deg i `src/lib/styles/atlas-me.css`. Bare ett fremhevet kort (`.card.feature`) per skjerm.

Kontrollert i iPhone 17 Pro-simulatoren mot produksjonsbygget kjørt lokalt, i lyst og mørkt: I dag, en innføring, et flervalgsspørsmål med tilbakemelding, Atlas (Tid og Kart med flaggbilde) og Deg. 224 automatiske tester består, og Svelte-kontrollen finner ingen feil. Ikke alle oppgavetyper er gått gjennom i simulatoren.

Publisert 4. november 2026: app 1.3.0, utgivelse `5f1d31e5665b`, kunnskapspakke 2.2.0 (uendret), via Wrangler fra `main`, 2,8 MiB komprimert. Helse- og versjonsendepunktene og tjenestearbeideren samsvarer med bygget. En installert 1.2.0 i Safari i iPhone 17 Pro-simulatoren fant den nye utgaven, oppdaterte seg og viste den nye utformingen.

## 1.2.0: Én historie gjennom tid

Appen er samlet til tre steder: **I dag**, **Atlas** og **Deg**. Før var dagens økt, fri quiz og Verden tre separate læringssystemer med egne innganger og innstillinger, fordelt på seks faner. Nå er hukommelsen hovedsaken, og perspektivene er vevd inn i den.

- **Dagens kapittel**: nye emner åpnes omtrent i tidsrekkefølge på tvers av fag, med et tidløst emne innimellom. Hver økt får epoke og tidsrom, og inntil to perspektiver: «Samtidig i verden» (hva skjedde først, i to fag fra samme tid), en historisk pil fra perioden, eller en oppgave gjennom et historiesyn. Repetisjon med FSRS ligger fortsatt i bunnen.
- **Atlas**: søk og tre visninger av samme kunnskap: *Tid* (hele pensumet som én tidslinje), *Kart* (verden gjennom historiesynene) og *Emner*.
- **Deg**: fremgang, økten og innstillinger på ett sted.
- **Nivåer på fire akser**: henting, presisjon, kjennskap og sammenheng. Nivå 1–4 (Orientering, Holdepunkter, Presisjon, Ekspert) er bånd, så en høyere quiz er virkelig en annen quiz. Å tegne en kjent forbindelse regnes som lettere enn å huske ett årstall. Under Deg → Fremgang → Nivåer og akser vises hvilken akse du faller på.
- **Samme faktum på flere nivåer**: plasser et årstall omtrent på en logaritmisk tidslinje før du skriver det eksakt, tegn bare retningen på en pil før du også skal kunne året, og ordne tre hendelser langt fra hverandre før fem tett i tid.
- **Naturlig interaksjon**: kartene dras, knipes og dobbelttrykkes som et kartprogram på telefonen; piler tegnes ved å dra fra land til land; rekkefølger sorteres ved å holde og dra; koblinger tegnes som linjer. Oppgavene blir stående etter svaret og viser hva som var riktig.
- **Rettet**: presidentenes nummer røpet rekkefølgen i tidslinjer og «hva kom først»-oppgaver.

**Ny kunnskap og nye øvelser i samme utgave**

- **Seks nye fagområder**, alle daterte og derfor nye kapitler i historien: Musikkhistorie, Filosofi og idéhistorie, Teknologi og oppfinnelser, Medisinens historie, Astronomi og romfart, og Verden utenfor Europa (Kina, den islamske gullalderen, Vest-Afrikas riker, Amerika før europeerne, osmanerne og mogulene, Japan). Pensumet har nå 15 fagområder, 120 emner og 1490 kort, med kilder fra Store norske leksikon. Alle valideres uten feil eller advarsler.
- **Nærmest i tid**: «Hva ligger nærmest Kleopatras død i tid: månelandingen eller Kheopspyramiden?» 120 spørsmål fra 34 daterte holdepunkter over 17 000 år. Etter svaret vises avstandene på en lineær tidslinje, fordi poenget er de ekte proporsjonene.
- **Kjenn igjen temaet**: sju kjente åpningsmotiver (Beethoven, Grieg, Vivaldi, Tsjajkovskij) spilt av en innebygd synthesizer med flere deltoner, anslag og romklang. Fungerer uten nett.
- **Ekte innspillinger**: 30 klassiske verk der et 20 sekunders utdrag hentes direkte fra Wikimedia Commons. Bare filer med fri lisens brukes, og utøver og lisens vises etter svaret. Krever nett og flettes derfor ikke inn i dagens kapittel.
- **Historiske piler**: 22 hendelser fra Hannibal til Pearl Harbor, i stedet for 4.

Innholdet ble skrevet parallelt og deretter gjennomgått. Faktafeil som ble rettet under gjennomgangen: Lascaux-maleriene er omkring 17 000 år gamle, ikke fra 11 500 f.Kr. År 426 er da Copáns kongedynasti ble grunnlagt, ikke da Tikal erobret byen. Qin-keiseren knyttet sammen eldre murer, men begynte ikke på muren. ENIAC veide omkring 27 tonn. Sartres foredrag om eksistensialismen ble holdt i 1945. Dessuten er tvilsomme kilder og melodier fjernet. Faktasjekken kunne bare gjøres mot søkeresultater, ikke mot hele artikler, så noe innhold er utelatt fordi det ikke kunne bekreftes. Hentingen fra Wikimedia Commons er ikke prøvd mot den virkelige tjenesten fra dette miljøet.

Kunnskapspakke 2.2.0 har nivåprofil på alle spørsmål. Appen lager i tillegg 118 «samtidig»-oppgaver, 200 tidslinjeplasseringer og 12 spredte tidslinjer fra det kildebelagte innholdet. Beslutninger og avgrensninger: [docs/levels-and-story.md](docs/levels-and-story.md).

Kontrollert mot produksjonsbygget kjørt lokalt i en iPhone-visning med berøring: piltegning med én finger, knip, dra og trykk på kartet, trykk-og-hold-sortering, linjekobling, tidslinjeplassering, melodier, «Nærmest i tid», dagens kapittel, Atlas og Deg. 224 automatiske tester består. iOS-simulatoren var ikke tilgjengelig i dette miljøet, så kontrollen i Safari på iPhone 17 Pro gjenstår.

Publisert 4. november 2026: app 1.2.0, utgivelse `46f1bbd71e4c`, kunnskapspakke 2.2.0, via Wrangler fra `main`. Helse- og versjonsendepunktene og tjenestearbeideren samsvarer med bygget. En installert 1.1.3 i Safari i iPhone 17 Pro-simulatoren fant den nye utgaven på den publiserte adressen, oppdaterte seg og viste den nye inndelingen i I dag, Atlas og Deg. 224 automatiske tester består.

## 1.1.3: «Uten nett» bare når nettet faktisk mangler

Toppfeltet viste «Uten nett» selv om nettet virket. Merket fulgte nettleserens `navigator.onLine`, som Safari kan melde som usann på en tilkoblet enhet; oppdateringene hadde allerede sluttet å stole på det i 1.0.0, men merket hadde ikke. Nå følger merket bare appversjonssjekken: en forespørsel som ikke når serveren, eller tjenestearbeiderens svar når nettet mangler (merket med `X-Atlas-Offline`), betyr frakoblet. Alt annet skjuler merket. Sjekken kjører ved oppstart, hvert femte minutt, når appen kommer tilbake i forgrunnen og når nettleseren melder at forbindelsen endrer seg.

Kontrollert i iPhone 17 Pro-simulatoren mot produksjonsbygget kjørt lokalt: en installert 1.1.2 oppdaterte seg til 1.1.3 uten merket, merket kom da serveren ble stoppet og «Se etter» trykket, og forsvant igjen da serveren var tilbake. 179 automatiske tester består.

Publisert 4. november 2026: app 1.1.3, utgivelse `5aca29003f4d`, kunnskapspakke 2.1.0 (uendret), via Wrangler fra `main`. Helse- og versjonsendepunktene og tjenestearbeideren samsvarer med bygget. En installert 1.1.2 i iPhone 17 Pro-simulatoren oppdaterte seg til 1.1.3 på den publiserte adressen og viste ikke «Uten nett».

## 1.1.2: Innstillinger på én side

Innstillinger er én flat liste uten undersider: utseende, daglig påminnelse, oppdateringer, sikkerhetskopi, gjenoppretting og installasjon. Én knapp ser etter både app- og innholdsoppdateringer. Den egne utviklersiden er borte; diagnostikken ligger i en lukket «Diagnostikk»-seksjon nederst på samme side.

Kontrollert i iPhone 17 Pro-simulatoren mot produksjonsbygget kjørt lokalt: Innstillinger viser én liste med app 1.1.2 og innhold 2.1.0, Diagnostikk er lukket nederst, og I dag viser dagens økt og læringsveien. 178 automatiske tester består.

Publisert 3. november 2026: app 1.1.2, utgivelse `1e5dc7cf9969`, kunnskapspakke 2.1.0 (uendret), via Wrangler fra `main`. Helse- og versjonsendepunktene og tjenestearbeideren samsvarer med bygget. En installert 1.1.0 i iPhone 17 Pro-simulatoren fant den nye utgaven på den publiserte adressen, lastet den inn og viste den nye innstillingssiden.

## 1.1.1: Én dagens økt

I dag-skjermen har nå bare ett kort for dagens økt. Før viste den både et «Fortsett der du var»-kort og et «Start dagens økt»-kort, begge med tittelen «Dagens økt», når en økt fra en tidligere dag ikke var fullført. Regelen er nå:

- **Dagens økt er påbegynt:** kortet viser fremdriften og «Fortsett der du var».
- **En økt fra en tidligere dag står uferdig:** kortet viser dagens plan og en linje om den uferdige økten med «Fortsett den». Starter du dagens økt, legges den gamle under «Quizer på pause», så ingenting går tapt.
- **Fri quiz og emnequiz** har fortsatt sitt eget fortsettkort, fordi de ikke er dagens økt.

«Din læringsvei» var tom når bare registre (for eksempel Nobelpriser) var valgt i utvalget. Læringsveien ser nå bare på fagområdene i pensumet, som dagens økt allerede gjorde, og kortet skjules hvis det ikke er noe å vise.

Publisert 3. november 2026: app 1.1.1, utgivelse `0ff7aa155068`, kunnskapspakke 2.1.0 (uendret), via Wrangler. Kontrollert i mobilvisning mot produksjonsbygget med en uferdig økt fra dagen før og bare Nobelpriser valgt i utvalget.

## 1.1.0: Verden gjennom tjue historiesyn

Ny fane **Verden** ved siden av Emner: den samme kunnskapsgrafen sett gjennom tjue historiesyn, fra kildekritikk og Ibn Khalduns sykluser til Annales, Hayden Whites metahistorie, verdenssystem, Big History og Mackinders geopolitikk. Hvert syn har et grunnspørsmål, tenkere, verk, begreper, kritikk og en synlig blindsone. Kartet, rangeringen, forbindelsene og «Finn sammenhengen» vektes etter linsen og etter brukerens vekting av påvirkning, aktualitet og nærhet til Oslo. Den samme vektingen ordner spørsmål fra registrene og fri quiz. Dagens økt i læringskjernen følger fortsatt pensumets rekkefølge.

Kunnskapspakke 2.1.0 bygger perspektivlaget oppå læringskjernen: 302 landegrenser fra kartgrunnlaget, 116 strømmer av Nobelprisvinnere mellom land, 48 historikere og tenkere, 52 verk, 45 begreper, Whites troper og plotformer, David Christians åtte terskler og 27 daterte nyheter fra 21. oktober til 2. november 2026. Ti nye øvelsesformer under fri quiz: flagg begge veier, naboland, naboreise, nyhetskartet, linsens spørsmål, tenkere og ideer, plottlesing, skalastigen, kunnskapsflyt og perspektivbytte. Pensumets emner holdes utenfor påvirkningsberegningen, slik at kjernen kan bygges om uten å gjøre perspektivlaget ugyldig.

Modell, mål, avgrensninger og validering: [docs/world-perspectives.md](docs/world-perspectives.md).

Tjenestearbeideren henter nå hver utgaves filer forbi nettleserens HTTP-buffer. En test mot en server uten `Cache-Control` viste at en ny utgave ellers kunne lagre forrige utgaves side sammen med sine egne filer, og appen ble blank etter oppdatering. Den publiserte Workeren sender `no-cache` og var ikke rammet, men utgavene er nå uavhengige av mellomlagring. Oppdatering fra 1.0.0 til 1.1.0 er kontrollert i iPhone 17 Pro-simulatoren mot Workeren kjørt lokalt: påbegynt emne og svar ble bevart, og Verden fungerer på den oppdaterte pakken.

Publisert 3. november 2026: app 1.1.0, utgivelse `4323f301106f`, kunnskapspakke 2.1.0. Helse- og versjonsendepunktene, pakkens hash og tjenestearbeideren er kontrollert mot bygget. En installert 1.0.0 i iPhone 17 Pro-simulatoren fikk tilbud om oppdatering på den publiserte adressen, oppdaterte seg og åpnet Verden. Publiseringen gikk via Wrangler med samme oppsett som 1.0.0 (Cloudflare-tilkoblingen var ikke tilgjengelig i økten).

## 1.0.0: Læringskjernen

Atlas er bygd om rundt et kuratert pensum for én voksen elev på iPhone 17 Pro.

- **Læringskjernen**: 9 fagområder, 84 emner og 1093 kort, skrevet fra Store norske leksikon, faglig gjennomgått av fire fagspesialister og språkvasket. Hvert emne har en kort innføring, punkter som skal sitte, kilder og kort i fire steg: oversikt, kjerne, sammenheng og detalj.
- **Progresjon**: emner bygger på hverandre på tvers av fag. Dagens økt starter med repetisjoner, åpner nye emner med innføringen som eget steg, og sprer spørsmålene slik at eleven henter fram i stedet for å kopiere. Et emnes grunnlag regnes som på plass først når det er husket også en annen dag.
- **Skjermer**: I dag (dagens økt og læringsvei), Emner (fagområder, tidslinje, emnesider), Verden (fra 1.1.0), Søk, Fremgang (kunnskapskart) og Innstillinger.
- **Svar**: jevn stokking av alternativer, toleranse for skrivefeil, årstall og tall, egen godkjenning av tekstsvar, sjekkliste for forklaringer og ett trykk på «Neste».
- **Registrene** (land, kommuner, Nobelpriser, presidenter) er beholdt som oppslagsverk og fri quiz. Tidligere repetisjoner fortsetter i dagens økt.

Modell og beslutninger: [docs/learning-core.md](docs/learning-core.md). Skrive nye emner: [docs/curriculum-authoring.md](docs/curriculum-authoring.md).

Publisert 2. november 2026: app 1.0.0, utgivelse `cbdd4fd4fe3e`, kunnskapspakke 2.0.0 (84 emner, 1093 kort). Helse- og versjonsendepunktene og pakkens hash er kontrollert mot bygget, og den publiserte appen er installert og startet i iPhone 17 Pro-simulatoren. Den første publiseringen viste at Safari kan melde `navigator.onLine = false` selv om nettet virker; appen prøver nå nettverket og regner bare et mislykket kall som frakoblet.

Publiseringen gikk denne gangen via Wrangler, fordi Cloudflare-tilkoblingen ikke var tilgjengelig i økten. Oppsettet tilsvarer det tidligere: `name = "atlas-first-app"`, `main = "worker.mjs"`, `compatibility_date = "2026-10-10"`, `workers_dev = true`, `no_bundle = true` og observability slått på.

## Source and deployment

The app lives in `src/`; public knowledge, maps, icons, and the manifest are in `public/`. Run `npm install`, `npm test`, and `npm run build`. The build validates and hashes knowledge, compiles the SvelteKit app into `build/`, generates a versioned service worker and `version.json`, and writes `build/_headers` with the security headers and the content security policy. Run `npm run dev` for local development, and `npx wrangler dev` to try the built app with Cloudflare's static asset serving and headers.

Since 1.3.1 the Worker `atlas-first-app` has no script: Cloudflare serves `build/` as Workers static assets, configured in `wrangler.toml` (compatibility date `2026-10-10`, workers.dev enabled, observability on). Deploy from `main` after pushing it, with `npx wrangler deploy` from the repository root. Static asset requests run no code, so they use no CPU time and don't count toward the free plan's daily request limit. The limits that apply are 20,000 files and 25 MiB per file.

Headers come from `build/_headers`, not from code. After a deploy, check that `/` and `/sw.js` return the `Content-Security-Policy` header and that `/version.json` reports the new release. `/_app/immutable/*` is cached for a year; everything else is revalidated on each request with an ETag. The former `/health` endpoint is gone; `/version.json` replaces it.

Cloudflare serves public assets only. Personal learning data remains on the current browser/device and may be cleared by browser settings. Offline learning needs one successful online visit and completed cache installation.

## Revised delivery plan — 10 October 2026

Atlas is an offline-first knowledge and long-term memory training PWA. The supplied mission is the proposed product roadmap. The current release delivers the first learning foundation; subsequent work expands its content and exercise depth through stable releases.

The original proposed mission is preserved in `docs/proposed-mission.txt`.

### Changes from the proposal

- Replace Wrangler installation and interactive login milestones with the authenticated Cloudflare plugin. Access and deployment are already established.
- Every screen targets mobile use. Desktop browsers may render the same PWA, with no separate desktop interface or milestone.
- Remove the personal name from the public address. Use the neutral `atlas-memory.workers.dev` suffix.
- The first learning release now contains actual recall exercises and sourced knowledge. A deployed shell alone does not complete the first product milestone.
- Bring a minimal entity/relationship/retrieval-target schema and IndexedDB into that first learning release. Otherwise temporary question IDs and localStorage scheduling would need avoidable migrations.
- Keep all personal state on-device, without sign-in or hosted personal databases. This replaces the earlier starter roadmap's suggestion of possible authentication and shared storage.
- Integrate testing, accessibility, backups, update safety, and mobile performance throughout the milestones instead of postponing them to final polish.
- Treat the large content counts as long-term quality targets. Begin with a small verified package; expand only when sources and exercises pass validation.

### Release sequence

1. **Deployment foundation — shipped.** Mobile shell, manifest, icons, service worker, local note persistence, and Cloudflare deployment. Physical-phone installation remains to be verified. Learning sessions now ship in release 0.2.0.
2. **First learning release — shipped in 0.2.0.** Today home screen, a short free-recall session, answer reveal, contextual feedback, and local review history. Ship a small source-verified package covering geography, history, and science. Use stable entity, relationship, and retrieval-target IDs, IndexedDB migrations, and separate content from learning state. Include export/restore and offline learning checks.
3. **Memory scheduling — implemented.** Integrate a maintained FSRS implementation, per-target review state, due reviews, daily duration, and performance-based scheduling. Validate scheduling and persistence across app restarts. Do not represent an interim scheduler as FSRS.
4. **Navigation and focus — implemented.** Today, Focus, Explore, Progress, and Settings. Implement progressive disclosure for subject, topic, geography, time, depth, objective, breadth, and discovery/review balance. Collections share targets and progress; default relevance is Oslo, Norway without excluding global significance.
5. **Exercises and exploration — foundation implemented; advanced formats pending.** Add recognition, before/after, chronology, connections, collection recall, context reconstruction, and art recognition. Search entities and browse sourced relationships. Distinguish explicit facts from suggested educational connections. Reject unclear or redundant questions.
6. **Offline geography — modern outlines and map taps implemented.** Package licensed country and Norwegian county boundaries locally. Support outlines, blank-map taps, capitals, and relationships without hosted map tiles. Validate touch interaction and modern/historical boundary distinctions. Use MapLibre only if required by the interaction and performance needs.
7. **Safe content delivery — first package mechanism implemented.** Versioned JSON packages, public manifest, hashes, compatibility checks, atomic activation, rollback, and explicit entity migrations. Preserve personal review state. Check approximately daily while active and opportunistically on startup, resume, and reconnection. Closed-PWA background execution is optional, never required for correctness.
8. **Ingestion and quality.** Source adapters for Wikidata, Wikipedia, the official Nobel API, Natural Earth, and official geographic data. Retrieve current API and licensing documentation before implementing adapters. Deterministically normalize, validate, connect, and generate targets, preserving provenance. Track coverage, prerequisites, mastered/weak/unintroduced targets, and exhaustion separately from reviews due.
9. **Diagnostics and reliability — implemented.** The collapsed Diagnostics section at the bottom of Settings exposes measured storage, quota, persistence, graph integrity, scheduling decisions, package updates, and bounded local errors. Include diagnostic export, database export/import, index rebuilding, manual validation/update checks, offline readiness, and confirmation for destructive actions. Keep Knowledge Readiness, Memory Mastery, and Learning Difficulty separate and explain their formulas.
10. **Knowledge expansion.** Build substantial collections for US presidents, Nobel laureates, world and Norwegian geography, history, literature, art, and science; add enough meaningful collections to reach the proposed portfolio. Aim eventually for 2,000–3,000 entities, 8,000–12,000 verified relationships, and 4,000–6,000 distinct targets without filler. Suppress automatic optional expansions for the first 14 days while permitting corrections and explicitly requested topics.
11. **Reminders and polish — browser foundation implemented; phone checks pending.** Preferred practice time, due indicators, and recurring calendar `.ics` export. Light/dark themes, smaller-phone layout, safe-area/keyboard behaviour, accessibility, startup performance, and lazy media loading. Do not promise closed-app local notification scheduling.

The implementation uses SvelteKit, Svelte, and Vite with a static build. Next.js is excluded following the framework preference. Cloudflare serves only public assets and knowledge packages. Add public-content storage or scheduled publication jobs only when the package mechanism requires them, and document the dependency. No personal learning data is uploaded.

### Acceptance checks for every release

Run relevant automated knowledge, learning, migration, update, and backup tests. Verify the deployed release, then exercise the mobile flow through first launch, session completion, persistence, restart, and actual network-disabled operation. Validate previously installed knowledge after interrupted or failed updates. Check installability and service-worker updates, including preservation of active sessions. Physical-phone checks supplement browser testing.

The complete product is not done until the mission's graph, substantial sourced content, focus controls, spaced repetition, multiple exercise mechanics, offline geography, safe updates, local diagnostics, backup/restore, and automated validation are implemented and tested. No background automation or continuing build job has been scheduled by this plan revision.

## Validation

77 automated tests pass across knowledge integrity, exercise grading, FSRS scheduling, focus selection, IndexedDB persistence, atomic updates, backups, invalid restore rollback, calendar output, and bounded diagnostic logs. Production compilation succeeds.

Browser verification at a 390 × 844 phone viewport covered a ten-question session, saved reviews, restart and paused-session resumption, and correct Norwegian county selection while the service worker blocked network requests. The live release also restarted in cache-only mode and upgraded successfully from the previous app shell. Physical-phone installation and airplane-mode checks remain outstanding.

The old personal-name address was retired and no longer resolved in a fresh network check. Any previously installed offline copy is separate from the retired public route.

The roadmap remains larger than this first learning release: substantial knowledge expansion, historical boundaries, collection recall/context reconstruction, art-image exercises, broader topic ingestion, and advanced historical map arrows are later work. Quality checks for installed content do not claim full subject coverage.

### Later exercise: geography with historical context

Combine maps, event dates, and historical relationships. Ask learners to draw a directional arrow between countries, then retrieve the specific event and year. Prompts must name a precise, sourced event rather than imply a disputed single cause or universal start date. Use historically appropriate boundaries or explicitly label modern boundaries. This belongs after the foundational map and history exercises are reliable.

## Norsk og tilbakemeldinger — 0.3.0

Alle spørsmål, svarforklaringer, kartoppgaver og navigasjon er på norsk bokmål. Kunnskapspakken er 1.0.1; stabile øvelses-ID-er beholder tidligere læringshistorikk. Tidligere engelske svar godtas fortsatt der det er relevant.

«Gi tilbakemelding» er tilgjengelig på alle skjermer. Et trykk tar et bilde av den synlige appskjermen før dialogen åpnes. Kommentar, skjermbilde, spørsmål-ID, pakkeversjon, aktuell skjerm, øvelsesstatus og fokusvalg lagres lokalt i en separat tilbakemeldingsdatabase. Lukk dialogen eller velg «Fortsett der du var» for å gå tilbake uten å endre spørsmålet, det påbegynte svaret eller øktens fremgang.

Åpne samme knapp senere for å finne lagrede rapporter. Kopier tekst og kontekst, kopier eller last ned skjermbildet, eller last ned hele rapporten som en JSON-fil med bildet inkludert. Rapporten kan legges ved i en chat. Nettlesere uten bildekopiering får nedlasting og deling som alternativer. Ingenting sendes automatisk. Tilbakemeldingsrapporter er separate fra sikkerhetskopien av læringsdatabasen; last ned rapporter du vil ta vare på utenfor denne enheten.

Skjermbildet gjengir appens synlige innhold, inkludert kart, med en lokal renderer. Det inneholder ikke nettleserens verktøylinje eller mobilens tastatur. Hvis gjengivelsen feiler, kan et eget skjermbilde vedlegges.

79 automatiske tester bestått. Mobil nettlesertest bekreftet lokal lagring, gjenåpning etter omstart, PNG/JSON-eksport, kopiering av tekst og bilde, og retur til samme spørsmål med et uferdig svar bevart.

## Læring i sammenheng — 0.4.0

Svarfelt tilpasses oppgaven: ett kompakt felt for navn, et smalere felt med talltastatur for årstall, og flere linjer ved forklaringssvar. Før svaret vises relevant støtte som ikke røper den testede opplysningen; etterpå vises fordypning og kildebelagte forbindelser.

Fem lokale bilder viser de konkrete versjonene av Solsikker, Vannliljedammen, Arnolfini-portrettet, Pike med perleøredobb og Skrik. Bildene er pakket for offline bruk med kilder, versjoner og lisensinformasjon. Ni nye kunstmål omfatter blant annet tittelgjenkjenning, dokumentert formål og sted. Kunnskapspakke 1.0.2 har 129 entiteter, 150 forbindelser og 150 kuraterte mål; tidligere mål beholder sine ID-er og læringshistorikk.

Prinsippet for produktfeedback er lagret i AGENTS.md: rett den konkrete feilen, undersøk det underliggende behovet og samme årsak i beslektede komponenter, og verifiser både eksemplet og representative andre tilfeller.

Validering av 0.4.0: 82 tester består. Mobilvisningen ble kontrollert med bilde, kompakt årstallfelt og utfyllende tilbakemelding. På den publiserte adressen ble kunstbildet også lastet fra installert cache mens nettverkstilgang var blokkert i appens service worker.

## Kunnskapsnettverk — 0.5.0

Tre faglige importer bygger et felles nettverk fra FN, Kartverket, Nobelprisens register og litterære primærtekster. Registeret omfatter 248 land og områder, 357 norske kommuner, 15 fylker, 1018 Nobelprisvinnere og 42 litterære verk. Land og personer deles mellom fagområdene; tidligere øvelses-ID-er beholdes.

Søk og forbindelser vises i porsjoner på mobil. Flervalg bruker eksplisitte svargrupper, og lange tidslinjer deles i små øvelser. Nye apputgaver utløser oppdatering fra eldre grunnpakker uten å erstatte læringshistorikken.

Registerdekning og øvingsdekning er separate mål. Bredere kunst- og historiedekning, dypere vitenskapelige begreper og flere varierte øvelser gjenstår. Kunnskapsberedskap på 100 % gjelder kontrollkriteriene for installert pakke. Det betyr ikke at hele kunnskapsnettverket er faglig komplett.

Gjenbygging og avgrensninger beskrives i docs/knowledge-network.md og de tre faglige importdokumentene.

Den publiserte pakken 1.1.1 inneholder 3178 elementer, 6446 forbindelser, 798 øvelsesmål og 1995 kildereferanser i 17 samlinger. Alle noder har forbindelser. 88 tester består, og oppdatering på eksisterende enhet samt nettverkets søk og litterære forbindelser er kontrollert i cachebasert frakoblet test.

## Fri ekstraøving — 0.6.0

Anbefalt øktlengde er en rytme, ikke en daglig grense. I dag har egne knapper for blandet quiz, flervalg, kart, omriss, tidslinje og tekstsvar. Ekstraøving lagres separat i historikken uten å flytte planlagte FSRS-repetisjoner. Nylig øvde oppgaver prioriteres etter andre tilgjengelige oppgaver, slik at nye ekstraøkter ikke alltid starter likt. Etter en økt kan du ta en quiz til. Blandede anbefalte økter varierer også øvelsesform.

92 tester består, inkludert øving når ingen repetisjoner er klare, rotasjon, faktiske tidslinjeøvelser og sikkerhetskopi av ekstraøving uten endrede repetisjonsdatoer. Linkkontrollen dekker 1991 unike eksterne adresser: 1990 svarte på HTTP-kontroll; Mauritshuis blokkerte automatisk forespørsel, men museumssiden ble bekreftet ved en separat sidelesing. Resultat og kontrolltidspunkt ligger i docs/link-audit.json. Dette er en kontroll på tidspunktet, ikke en garanti for eksterne tjenesters fremtidige tilgjengelighet.


## 0.7.0 – Grunnlag før sammenhenger

Quizmenyen skiller dagens utvalg fra fri emnequiz. Personsider starter en quiz om personen når det finnes spørsmål. Grunnlag utelukker eksakte årstall, rekkefølge og sammenhengsoppgaver; neste nivå legger til detaljer, deretter sammenhenger. Nivåvalget er manuelt. Nybegynnerinnholdet har 12 kildebelagte historiske introduksjoner og periodestøtte for presidenter uten slike introduksjoner. Dette er en start, ikke full biografisk dekning.

Introduksjon og spørsmål er separate steg. Svar etter introduksjon eller hint regnes som øving med støtte, ikke som selvstendig riktig svar. Fri quiz teller i fremgangen, men endrer fortsatt ikke planlagte FSRS-repetisjoner. Fremgang viser besvarte spørsmål og siste riktige svar uten hjelp, ikke et udokumentert mestringsnivå.

Quizutvalget slår sammen tekst-/flervalgsvarianter og kart-/omrissvarianter. Geografiske spørsmål med samme svar unngås i samme quiz. Nylig besvarte varianter viker for usett innhold. Ved et lite utvalg kan spørsmål komme tilbake i en senere quiz. Kartets startutsnitt avhenger bare av kartpakken, aldri av svaret; brukeren kan zoome og flytte utsnittet.

Påbegynt svar, kartvalg, tidslinjerekkefølge og læresteg journalføres lokalt for omlasting. Ny quiz arkiverer en uferdig quiz som kan fortsettes fra menyen. En full sikkerhetskopi inneholder IndexedDB-økter; den løpende journalen for aktivt, ikke vurdert svar ligger separat i nettleserlagring.

Produkttekst skal hjelpe brukeren å forstå et valg, en oppgave eller et resultat. Stemningsfraser og generelle instruksjoner som gjentar spørsmålet er fjernet fra hovedflyten. Teknisk diagnostikk ligger under Innstillinger.

Innstillinger er én flat liste uten undersider: utseende, daglig påminnelse, oppdateringer, sikkerhetskopi og installasjon. Én knapp ser etter både app- og innholdsoppdateringer. Teknisk diagnostikk ligger i en lukket «Diagnostikk»-seksjon nederst på samme side, ikke på en egen side.

Kontrollert for 0.7.0: 106 tester bestått; mobilkontroll ved 390 × 844 av emnequiz, personquiz, læringssteg, fremgang og gjenopptak. Påbegynt tekst og vist flervalgssvar beholdes etter omlasting. En tidligere presidentquiz ble gjenopptatt på spørsmål 2 etter at andre quizer var startet. Publisert og kontrollert ny quizmeny; eksisterende påbegynt produksjonsøkt beholdt. Utgivelse: 69e91ea8868e.

## 0.8.0 – Oppdatering, emnequiz og vurderte nivåer

Innstillinger har en egen appsjekk, adskilt fra innholdsoppdatering. Appen henter versjonsinformasjon uten mellomlagring, ber nettleseren se etter en ny apputgave og venter på nedlasting før installasjon tilbys. Automatisk sjekk skjer ved oppstart, ved retur til synlig app/nett og hvert femte minutt mens siden er synlig, med fem minutters begrensning mellom automatiske sjekker. Manuell kontroll omgår begrensningen. Manglende nett eller ufullført nedlasting omtales aldri som «nyeste utgave». Ingen bakgrunnssjekk loves når appen er lukket.

Fra en persons emneknapper starter nå en quiz i akkurat det emnet, uten å endre dagens utvalg. Et valgt emne i Søk har også egen startknapp og nivåvalg.

Alle 798 pakkespørsmål og 57 innledende spørsmål er dekket av en eksplisitt oppgavefamilie med begrunnelse i difficulty-audit.json. De 46 presidentrekkefølgene er nivå 5 også i flervalg; tiltredelsesår er nivå 4. Nobelprisår og komplette navnelister er nivå 5. Kort svar betyr ikke lett spørsmål, og en forbindelse i kunnskapsnettverket betyr ikke automatisk avansert oppgave. Klassifiseringen lagres i kunnskapspakke 1.1.2 og gjentas ved senere sammenslåing. Det er redaksjonelle anslag per oppgavefamilie, ikke empirisk kalibrerte elevnivåer. Grunnlagstilbudet er fortsatt tynt i flere emner; nettverkets registerdekning skal ikke forveksles med undervisningsdekning. Eldre påbegynte quizer bevares, men avanserte spørsmål får en vei til å starte på grunnlag.

Referanser for oppdateringsmekanismen: https://developer.mozilla.org/en-US/docs/Web/API/ServiceWorkerRegistration/update og https://developers.cloudflare.com/workers/best-practices/workers-best-practices/.

Kontrollert for 0.8.0: 114 tester bestått. Manuell appsjekk oppdaget en ny lokal utgave uten omlasting, og installasjon beholdt lagrede quizer. Mobilflyten Thomas Jefferson → Quiz: USAs presidenter startet en grunnlagsquiz. Publisert utgivelse a5b8fcb71502, app 0.8.0, kunnskapspakke 1.1.2.

## 0.9.0 – Varierte quizer og fokus på telefonen

Quizflyten viser spørsmål og svarforklaring separat. Hovedmenyen skjules mens en quiz pågår, kontroll- og videreknapper ligger fast nederst, og neste spørsmål starter øverst. Typografi og kart tilpasses små telefonflater. Påbegynte svar og tilbakemeldinger bevares.

Ni koblingsoppgaver, 43 før/etter-oppgaver og fire kildebelagte historiske kartpiler supplerer flervalg, tekstsvar, kart, omriss og tidslinjer. Historiske piler kan tegnes eller besvares med landvelgere, og krever også riktig årstall. Dagens grenser og forenklet retning er tydelig merket. Formatvalg viser når et emne mangler oppgaver av en bestemt type.

Øktsteg viser både fremgang og svarstatus. Fremgangssiden deler oversikt, nivåer, emner og siste svar i egne visninger, viser sju dagers aktivitet og tilbyr målrettet ekstraøving. Feil og læringsstøtte kan øves igjen etter en fullført quiz.

121 automatiske tester består. Mobilkontroll dekker 390 × 844 og 320 × 568, inkludert tegnede piler, lagrede utkast, automatisk skjermflytting, fast videreknapp, retur fra tilbakemelding og frakoblet omlasting. Beslutninger, kilder og avgrensninger finnes i [mobil læringsflyt](docs/mobile-learning.md).

Publisert og kontrollert utgivelse: `e85bdae1a84d`. Cloudflare-utrullingen og den publiserte versjonsfilen bekrefter 0.9.0.

## 0.10.0 – Repetisjon i quizen og historikk over tid

Feil, ukjente svar og svar med hjelp kommer tilbake mot slutten av samme quiz, med inntil to ekstra forsøk per spørsmål. Nye spørsmål vises direkte, og læringsstøtte kan åpnes når den trengs. Første planlagte repetisjon blir i morgen; senere intervaller følger FSRS-historikken og faktisk tid siden øving. Tekst/flervalg og kart/omriss deler repetisjonsplan, med tidligere varianttilstander bevart. Øktgjentakelser lagres uten å blåse opp langtidsintervallet. 128 tester består; mobiltesten bekrefter gjentakelse til slutt, lagring ved omlasting og at en vellykket gjentakelse fjerner tidligere feil fra videre øving.

Utgivelse `bf3c56e16732` er publisert via Cloudflare og kontrollert med hele repetisjonsforløpet i mobilnettleseren.


## 0.11.0 – Stabile fakta og læring i sammenheng

Alle publiserte spørsmål og historiske introduksjoner har eksplisitte koblinger til stabile, kildebelagte påstander. Grafretning, dateringer og undervisningsforutsetninger valideres. Tidligere ID-er og svarhistorikk beholdes, mens gjenkjenning, fri gjenhenting og forklaring får egne repetisjonstilstander.

Fem kuraterte stier innfører betydning før detaljspørsmål og bygger videre til sammenligning og forklaring. Egenvurdering skjer mot innholdskriterier. Spørsmål som røpes av tidligere materiale utsettes til andre økter. Etter svaret vises relevante, dokumenterte forbindelser til tidligere øvd stoff. Dekningsrapporten omfatter alle 17 samlinger og synliggjør hva som fortsatt mangler. Se `docs/knowledge-network.md` for modell, kompatibilitet og redaksjonelle avgrensninger.

Utgivelsen er kontrollert med 152 automatiske tester og produksjonsbygg. Mobilkontrollen ved 390 × 844 bekrefter introduksjon før øving, støttet repetisjon, overgang til forklaring, egenvurdering, separate ferdighetsvisninger, innholdsdekning, gjenoppretting av skrevet svar etter tilbakemelding og omlasting, samt læringssti ved nettverksblokkering. Pakkeutskifting, avviste oppdateringer, sikkerhetskopi og tilbakeføring bevarer historikk i automatiske tester. Fysisk telefon og flymodus er ikke kontrollert i denne utgivelsen.

Publisert utgivelse: `c25cc4269d3b`, app 0.11.0, kunnskapspakke 1.2.0. Cloudflare bekreftet utrullingen; offentlige helse- og versjonsendepunkter samsvarer med bygget. Mobilnettleseren bekreftet de fem læringsstiene etter oppdatering, med tidligere svarantall og påbegynt quiz bevart.
