// Things that happen on the way. All of it is made up, so nothing here is stated as fact. What a choice costs and gives
// is written on the button; where the outcome is uncertain, that is written too.
//   effect   {food, coins, item, lose}         given at once: item is 'any' or an ID, lose takes one thing at random
//   chance   {good, bad}                       even odds, settled when the learner chooses
//   ask      {right, wrong}                    a question first; a wrong answer costs only what `wrong` says
//   needs    {coins, item, missed}             the choice is closed without it
export const EVENTS = [
  {
    id: 'veddemal', title: 'Et veddemål', text: 'En reisende i støvete klær slår seg ned ved siden av deg. «Jeg stiller ett spørsmål», sier han. «Klarer du det, er pungen min din.»',
    choices: [
      {label: 'Ta veddemålet', note: 'Ett spørsmål. Riktig gir 6 mynter, galt koster 1 proviant.', ask: {right: {coins: 6, text: 'Han teller opp seks mynter, litt surere enn han hadde tenkt.'}, wrong: {food: -1, text: 'Han ler godt og spiser av maten din mens han forklarer svaret.'}}},
      {label: 'Del et måltid i stedet', note: 'Koster 1 proviant. Du får 3 mynter for bryet.', effect: {food: -1, coins: 3, text: 'Dere snakker til bålet brenner ut. Han betaler for seg.'}}
    ]
  },
  {
    id: 'uvaer', title: 'Uværet kommer', text: 'Himmelen mørkner fortere enn du liker. Du kan vente det ut, eller prøve å komme fram før det bryter løs.',
    choices: [
      {label: 'Vent til det er over', note: 'Koster 1 proviant.', effect: {food: -1, text: 'Du sitter tørt og venter. Dagen etter er det klart vær.'}},
      {label: 'Skynd deg videre', note: 'Usikkert: Du finner 5 mynter på veien, eller mister 3 proviant.', chance: {good: {coins: 5, text: 'Du kommer fram i tide, og finner en pung noen har mistet.'}, bad: {food: -3, text: 'Regnet tar deg igjen, og mye av maten er ødelagt.'}}}
    ]
  },
  {
    id: 'forlatt', title: 'Noen har etterlatt seg noe', text: 'Ved veien står en pakning uten eier. Sporene rundt den er gamle.',
    choices: [
      {label: 'Åpne den', note: 'Usikkert: en gjenstand, eller bare bortkastet tid og 2 proviant mindre.', chance: {good: {item: 'any', text: 'Under teppet ligger noe du kan bruke.'}, bad: {food: -2, text: 'Den er tom, og du har brukt halve dagen.'}}},
      {label: 'La den stå', note: 'Du finner 2 mynter ved siden av.', effect: {coins: 2, text: 'Du lar pakningen være, men plukker opp to mynter i støvet.'}}
    ]
  },
  {
    id: 'laerer', title: 'En gammel lærer', text: 'Hun har undervist hele livet og ser med en gang at noe plager deg. «Hva var det du ikke fikk til?»',
    choices: [
      {label: 'Fortell om et kort du bommet på', note: 'Du får prøve det igjen. Riktig gir tilbake det du tapte, og 2 proviant til.', needs: {missed: true}, retry: {right: {food: 2, text: 'Hun nikker. «Nå sitter det.» Du får med deg mat for veien.'}, wrong: {text: 'Hun forklarer en gang til, uten hast.'}}},
      {label: 'Be om et nytt spørsmål', note: 'Riktig gir 2 proviant. Galt koster ingenting.', ask: {right: {food: 2, text: 'Hun er fornøyd og sender deg av gårde med mat.'}, wrong: {text: '«Da lærte du noe i dag også», sier hun.'}}}
    ]
  },
  {
    id: 'tung', title: 'Sekken er tung', text: 'Skuldrene verker. En familie på vei samme vei vil gjerne bytte til seg noe av det du bærer.',
    choices: [
      {label: 'Gi bort en tilfeldig gjenstand', note: 'Du får 5 proviant og 3 mynter.', needs: {item: true}, effect: {lose: true, food: 5, coins: 3, text: 'Byttet er gjort, og sekken er lettere.'}},
      {label: 'Bær videre', note: 'Koster 1 proviant.', effect: {food: -1, text: 'Du biter tennene sammen og går.'}}
    ]
  },
  {
    id: 'bro', title: 'Avgift for å passere', text: 'Veien er sperret. En mann med en bom sier at alle må betale, men at han kan ta kunnskap i stedet for penger.',
    choices: [
      {label: 'Betal 3 mynter', note: 'Du slipper forbi og får 1 proviant.', needs: {coins: 3}, effect: {coins: -3, food: 1, text: 'Bommen går opp. Han gir deg et brød med på veien.'}},
      {label: 'Svar for deg', note: 'Ett spørsmål. Riktig gir 2 mynter, galt koster 2 proviant.', ask: {right: {coins: 2, text: 'Han hever bommen og gir deg noe for gleden.'}, wrong: {food: -2, text: 'Du slipper forbi til slutt, men det tok hele dagen.'}}},
      {label: 'Gå en omvei', note: 'Koster 1 proviant.', effect: {food: -1, text: 'Omveien er lang, men gratis.'}}
    ]
  },
  {
    id: 'kart-til-salgs', title: 'Et tilbud', text: 'En handelsmann åpner kappen. Innsiden er full av lommer. «Bare for deg, og bare i dag.»',
    choices: [
      {label: 'Betal 4 mynter for det han velger', note: 'Du får en tilfeldig gjenstand.', needs: {coins: 4}, effect: {coins: -4, item: 'any', text: 'Han leter lenge i lommene og gir deg noe til slutt.'}},
      {label: 'Selg ham litt mat', note: 'Koster 2 proviant. Gir 5 mynter.', effect: {food: -2, coins: 5, text: 'Han betaler godt og spiser fort.'}},
      {label: 'Gå videre', note: 'Ingenting skjer.', effect: {text: 'Han trekker på skuldrene og lukker kappen.'}}
    ]
  },
  {
    id: 'syk', title: 'En syk reisende', text: 'En mann ligger i skyggen og har ikke spist på flere dager.',
    choices: [
      {label: 'Del maten med ham', note: 'Koster 2 proviant. Han har noe å gi tilbake.', effect: {food: -2, item: 'any', text: 'Dagen etter er han på beina, og vil absolutt gi deg noe fra bagasjen sin.'}},
      {label: 'Hent hjelp', note: 'Du får 2 mynter for bryet.', effect: {coins: 2, text: 'Folk fra nabolaget bærer ham inn. En av dem stikker til deg to mynter.'}}
    ]
  },
  {
    id: 'to-dorer', title: 'To dører', text: 'I enden av gangen er det to dører. På den ene står det «Kort», på den andre «Kanskje».',
    choices: [
      {label: 'Døren med «Kort»', note: 'Ett spørsmål. Riktig gir 4 mynter og 1 proviant, galt koster 1 proviant.', ask: {right: {coins: 4, food: 1, text: 'Bak døren ligger det lønn for den som svarer rett.'}, wrong: {food: -1, text: 'Døren går opp likevel, men bare på gløtt.'}}},
      {label: 'Døren med «Kanskje»', note: 'Usikkert: 3 proviant, eller 2 proviant mindre.', chance: {good: {food: 3, text: 'Et dekket bord. Noen har ventet på deg.'}, bad: {food: -2, text: 'En lang trapp ned, og en like lang opp igjen.'}}}
    ]
  },
  // Silkeveien
  {
    id: 'sandstorm', only: ['silkeveien'], title: 'Sand i lufta', text: 'Kamelene legger seg ned før du skjønner hvorfor. Så ser du den brune veggen i horisonten.',
    choices: [
      {label: 'Legg deg ned ved dyrene', note: 'Koster 1 proviant. Kamelføreren gir deg 2 mynter for at du ble.', effect: {food: -1, coins: 2, text: 'Stormen går over dere. Alle er der når den er ferdig.'}},
      {label: 'Let etter et tilfluktssted', note: 'Usikkert: en gjenstand, eller 3 proviant mindre.', chance: {good: {item: 'any', text: 'Du finner en hule, og noen har vært der før deg.'}, bad: {food: -3, text: 'Du går deg bort og bruker dagen på å finne tilbake.'}}}
    ]
  },
  {
    id: 'silkeballe', only: ['silkeveien'], title: 'En balle silke', text: 'En kjøpmann har mer silke enn han kan bære. Den er lett for deg og tung for ham.',
    choices: [
      {label: 'Kjøp den for 3 mynter', note: 'Du får en byttevare. Den kan selges på et marked.', needs: {coins: 3}, effect: {coins: -3, item: 'byttevare', text: 'Stoffet veier nesten ingenting. Nå trenger du bare et marked.'}},
      {label: 'Hjelp ham å bære', note: 'Koster 1 proviant. Gir 3 mynter.', effect: {food: -1, coins: 3, text: 'Dere går sammen til neste leir, og han betaler for hjelpen.'}}
    ]
  },
  {
    id: 'skriver', only: ['silkeveien'], title: 'Skriveren i klosteret', text: 'En munk kopierer tekster på et språk du ikke kjenner. Han mangler ett ord og ser opp når du kommer inn.',
    choices: [
      {label: 'Hjelp ham med svaret', note: 'Ett spørsmål. Riktig gir en gjenstand, galt koster 1 proviant.', ask: {right: {item: 'any', text: 'Han skriver ferdig linjen og lar deg velge noe fra hyllen.'}, wrong: {food: -1, text: 'Dere leter til det blir mørkt.'}}},
      {label: 'Be om et måltid', note: 'Gir 2 proviant.', effect: {food: 2, text: 'Suppen er tynn, men varm.'}}
    ]
  },
  // Norskekysten
  {
    id: 'taake', only: ['norskekysten'], title: 'Tåke', text: 'Du ser ikke lenger enn til baugen. Et sted der framme hører du brenninger.',
    choices: [
      {label: 'Kast anker og vent', note: 'Koster 1 proviant. Du fisker mens du venter og selger for 2 mynter.', effect: {food: -1, coins: 2, text: 'Tåka letter til slutt, og du har fisk å selge.'}},
      {label: 'Seil etter lyden', note: 'Usikkert: 4 mynter, eller 3 proviant mindre.', chance: {good: {coins: 4, text: 'Du kommer først til havn og får best pris for lasten.'}, bad: {food: -3, text: 'Du skraper mot et skjær, og noe av lasten går over bord.'}}}
    ]
  },
  {
    id: 'fiskelykke', only: ['norskekysten'], title: 'Stim under båten', text: 'Sjøen koker av fisk. En mann i nabobåten roper at han heller vil ha selskap enn konkurranse.',
    choices: [
      {label: 'Fisk alene', note: 'Usikkert: 4 proviant, eller 1 proviant mindre.', chance: {good: {food: 4, text: 'Du drar opp så mye du klarer å salte.'}, bad: {food: -1, text: 'Snøret ryker, og stimen er borte.'}}},
      {label: 'Fisk sammen med ham', note: 'Gir 2 proviant.', effect: {food: 2, text: 'Dere deler likt og snakker mest om været.'}}
    ]
  },
  {
    id: 'fyr', only: ['norskekysten'], title: 'Lys i fyret', text: 'Fyrvokteren har ikke hatt besøk på seks uker og setter på kaffe før du har fortøyd.',
    choices: [
      {label: 'Svar på det han lurer på', note: 'Ett spørsmål. Riktig gir en gjenstand, galt koster 1 proviant.', ask: {right: {item: 'any', text: 'Han leter i en kiste på loftet og gir deg noe han ikke lenger trenger.'}, wrong: {food: -1, text: 'Dere diskuterer til kaffekanna er tom.'}}},
      {label: 'Bare drikk kaffen', note: 'Gir 2 proviant.', effect: {food: 2, text: 'Du går om bord igjen med vafler i lomma.'}}
    ]
  },
  // Middelhavet
  {
    id: 'orakel', only: ['middelhavet'], title: 'Et svar i gåter', text: 'En prestinne sier at hun kan se hvordan det går. Hun sier ikke om det er godt eller dårlig.',
    choices: [
      {label: 'Legg igjen 3 mynter og spør', note: 'Du får en tilfeldig gjenstand.', needs: {coins: 3}, effect: {coins: -3, item: 'any', text: '«Du får bruk for denne», sier hun. Mer vil hun ikke si.'}},
      {label: 'Løs gåten hennes', note: 'Ett spørsmål. Riktig gir 3 proviant, galt koster 1.', ask: {right: {food: 3, text: 'Hun smiler. Det gjør hun visstnok sjelden.'}, wrong: {food: -1, text: 'Hun gjentar svaret, saktere denne gangen.'}}}
    ]
  },
  {
    id: 'motvind', only: ['middelhavet'], title: 'Vind imot', text: 'Seilet er til ingen nytte. Mannskapet ser på deg, og så på årene.',
    choices: [
      {label: 'Ro', note: 'Koster 2 proviant. Mannskapet finner 4 mynter til deg.', effect: {food: -2, coins: 4, text: 'Dere ror i takt til hendene er såre. Mannskapet spleiser på en takk.'}},
      {label: 'Vent på bedre vind', note: 'Usikkert: Du får 2 proviant, eller mister 2.', chance: {good: {food: 2, text: 'Vinden snur før kvelden, og dere rekker å fiske.'}, bad: {food: -2, text: 'Det tar tre dager.'}}}
    ]
  },
  {
    id: 'amforaer', only: ['middelhavet'], title: 'Krukker i lasterommet', text: 'Kapteinen har tatt om bord flere krukker enn båten har plass til, og vil bli kvitt noen.',
    choices: [
      {label: 'Kjøp en for 3 mynter', note: 'Du får en byttevare. Den kan selges på et marked.', needs: {coins: 3}, effect: {coins: -3, item: 'byttevare', text: 'Olivenolje av beste slag. Den blir lett å selge.'}},
      {label: 'Hjelp til med lossingen', note: 'Koster 1 proviant. Gir 3 mynter.', effect: {food: -1, coins: 3, text: 'Ryggen kjennes, men pungen er tyngre.'}}
    ]
  },
  // Månen
  {
    id: 'alarm', only: ['manen'], title: 'En lampe lyser rødt', text: 'Ingen om bord vet hva den betyr. Håndboken er på fire hundre sider.',
    choices: [
      {label: 'Slå opp i håndboken', note: 'Ett spørsmål. Riktig gir 2 proviant og 2 mynter, galt koster 1 proviant.', ask: {right: {food: 2, coins: 2, text: 'Det var bare en sikring. Mannskapet klapper.'}, wrong: {food: -1, text: 'Dere finner feilen til slutt, på side 380.'}}},
      {label: 'Slå på lampen', note: 'Usikkert: Den slukker, eller du mister 3 proviant. Slukker den, får du 3 mynter.', chance: {good: {coins: 3, text: 'Den slukker. Noen skylder deg tre mynter etter et veddemål.'}, bad: {food: -3, text: 'Fryseren med mat hadde stått av hele tiden.'}}}
    ]
  },
  {
    id: 'svev', only: ['manen'], title: 'Noe svever forbi vinduet', text: 'Det blinker i sollyset og ser ut til å være i god stand. Gripearmen rekker nesten bort.',
    choices: [
      {label: 'Strekk armen helt ut', note: 'Usikkert: en gjenstand, eller 2 proviant mindre.', chance: {good: {item: 'any', text: 'Du får tak i det på første forsøk.'}, bad: {food: -2, text: 'Armen henger seg opp, og dere mister en dag.'}}},
      {label: 'Noter banen og meld fra', note: 'Gir 3 mynter.', effect: {coins: 3, text: 'Bakken takker for hjelpen med å kartlegge romsøppel.'}}
    ]
  },
  {
    id: 'solstorm', only: ['manen'], title: 'Varsel om solstorm', text: 'Bakken ber deg gå i skjul. Du har tretti minutter.',
    choices: [
      {label: 'Gå i skjul med en gang', note: 'Koster 1 proviant.', effect: {food: -1, text: 'Det er trangt og kjedelig, og helt trygt.'}},
      {label: 'Ta med instrumentene inn først', note: 'Usikkert: 6 mynter, eller 3 proviant mindre.', chance: {good: {coins: 6, text: 'Målingene er de beste noen har gjort, og blir godt betalt.'}, bad: {food: -3, text: 'Du rekker det, men maten sto igjen ute.'}}}
    ]
  }
];
const BY_ID = new Map(EVENTS.map(event => [event.id, event]));
export const eventById = id => BY_ID.get(id) || null;
export const eventsFor = route => EVENTS.filter(event => !event.only || event.only.includes(route.id));
