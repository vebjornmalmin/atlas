// The expeditions: where they go, what they ask about and what is said on the way.
// Everything stated as fact about a place is checked against the source beside it (22 December 2026). The people met
// on the way are made up and say so by having no names. A route is a start and three stages of five, five and four
// stops; the last stop of a stage is a guardian. Positions are [longitude, latitude], or percent of the drawing's width and height in space.
const snl = (title, path) => ({title: `${title}, Store norske leksikon`, url: `https://snl.no/${path}`});
const wiki = (title, path) => ({title: `${title}, Wikipedia`, url: `https://en.wikipedia.org/wiki/${path}`});

export const EXPEDITIONS = [
  {
    id: 'silkeveien', title: 'Silkeveien', from: 'Chang’an', to: 'Antiokia', traveller: 'camel',
    line: 'Fra Chang’an i Kina til Antiokia nær Middelhavet.',
    about: 'Silkeveien var aldri én enkelt vei, men mange ruter gjennom Asia. Varene gikk fra hånd til hånd med kameler og muldyr. Du følger én mulig rute vestover.',
    source: snl('Silkeveien', 'Silkeveien'),
    market: 'Basar', rest: 'Karavaneleir',
    domains: {'verden-utenfor-europa': 4, verdenshistorie: 3, geografi: 3, teknologi: 2, samfunn: 1, ideer: 1, medisin: 1, religion: 2, okonomi: 1},
    theme: ['vue-kina-qin-tang', 'vue-islamsk-gullalder', 'vue-osmanere-mogul', 'vh-forste-sivilisasjoner', 'vh-middelalderen', 'geo-asia', 'geo-klima-vegetasjon', 'tek-skrift-hjul-metaller', 'tek-boktrykk', 'sam-religioner', 'ide-middelalder', 'med-oldtiden', 'rel-islam', 'rel-hinduismen', 'rel-buddhismen', 'oko-handel', 'oko-penger-banker'],
    stages: [
      {title: 'Gjennom Kina', guardian: {name: 'Portvakten', line: 'Portvakten ved Jadeporten slipper bare gjennom dem som kan svare for seg.', units: ['vue-kina-qin-tang', 'tek-boktrykk']}},
      {title: 'Ørken og høye fjell', guardian: {name: 'Stjernekikkeren', line: 'En stjernekikker i Samarkand legger fra seg instrumentene og vil prøve deg.', units: ['vue-islamsk-gullalder', 'geo-asia', 'rom-himmelen-oldtiden']}},
      {title: 'Mot Middelhavet', guardian: {name: 'Kjøpmannen', line: 'En kjøpmann i Antiokia kjøper varene dine, men først vil han vite hvem han handler med.', units: ['vh-romerriket', 'sam-religioner', 'vue-osmanere-mogul']}}
    ],
    start: {name: 'Chang’an', at: [108.94, 34.34], text: 'Dagens Xi’an. Silkeveien hadde sitt østlige endepunkt her, og under Tang-dynastiet hadde byen over én million innbyggere.', source: snl('Xi’an', "Xi'an")},
    places: [
      {name: 'Lanzhou', at: [103.83, 36.06], text: 'Et gammelt handelssenter ved øvre Huangelva og utgangspunkt for ferdselen gjennom Sentral-Asia.', source: snl('Lanzhou', 'Lanzhou')},
      {name: 'Zhangye', at: [100.45, 38.93], text: 'Byen ligger i Hexi-korridoren, en smal stripe farbart land mellom høysletter i nord og sør.', source: wiki('Hexi Corridor', 'Hexi_Corridor')},
      {name: 'Jiayuguan', at: [98.29, 39.77], text: 'En handelsstasjon på Silkeveien. Siden 1372 har byen vært regnet som det vestlige endepunktet for Den kinesiske mur.', source: snl('Jiayuguan', 'Jiayuguan')},
      {name: 'Dunhuang', at: [94.66, 40.14], text: 'En oaseby med mange klostre. I nesten 500 grotter utenfor byen finnes veggmalerier og statuer, noen nesten 1500 år gamle.', source: snl('Dunhuang', 'Dunhuang')},
      {name: 'Jadeporten', at: [93.86, 40.35], text: 'Yumenguan, et pass i muren vest for Dunhuang. Under Han-dynastiet gikk Silkeveien gjennom her.', source: wiki('Yumen Pass', 'Yumen_Pass')},
      {name: 'Turpan', at: [89.19, 42.95], text: 'Turpan ligger i en forsenking. Det laveste punktet er 154 meter under havet, og fjellene rundt når 4500 meter.', source: snl('Turpan', 'Turpan_-_forsenking_i_Kina')},
      {name: 'Kucha', at: [82.96, 41.72], text: 'Et buddhistisk kongerike på ruten nord for Taklamakan-ørkenen.', source: wiki('Kucha', 'Kucha')},
      {name: 'Kashgar', at: [75.99, 39.47], text: 'Den største oasebyen i Xinjiang og et viktig knutepunkt for karavanene.', source: snl('Kashgar', 'Kashgar')},
      {name: 'Osj', at: [72.8, 40.53], text: 'En av Sentral-Asias eldste byer, i Ferganadalen. Mongolene ødela den på 1200-tallet.', source: snl('Osj', 'Osj')},
      {name: 'Samarkand', at: [66.96, 39.65], text: 'Ulugh Beg, barnebarnet til herskeren Timur Lenk, bygde et observatorium utenfor bymurene.', source: snl('Timuridene', 'timuridene')},
      {name: 'Merv', at: [62.19, 37.66], text: 'En oaseby som blomstret av handelen mellom øst og vest, til mongolene ødela den på 1200-tallet.', source: snl('Merv', 'Merv')},
      {name: 'Bagdad', at: [44.37, 33.31], text: 'Grunnlagt i 762 på begge sider av Tigris, og en av verdens store byer i over 500 år.', source: snl('Bagdad', 'Bagdad')},
      {name: 'Palmyra', at: [38.27, 34.55], text: 'En oase omtrent midt mellom Damaskus og Eufrat. Byen vokste med en karavanerute gjennom ørkenen til Persiabukta.', source: snl('Palmyra', 'Palmyra')},
      {name: 'Antiokia', at: [36.16, 36.2], text: 'Dagens Antakya i Tyrkia. En av de viktigste handelsrutene fra Asia til Middelhavet gikk gjennom byen.', source: snl('Antiokia', 'Antiokia')}
    ]
  },
  {
    id: 'norskekysten', title: 'Langs norskekysten', from: 'Oslo', to: 'Nordkapp', traveller: 'boat',
    line: 'Fra Oslofjorden rundt Stad og nordover til Nordkapp.',
    about: 'Du seiler langs leia fra Oslo til Nordkapp, med stopp i byer og fiskevær på veien.',
    source: snl('Norges geografi', 'Norges_geografi'),
    market: 'Fisketorg', rest: 'Rorbu',
    domains: {norgeshistorie: 5, geografi: 3, litteratur: 2, 'kunst-musikk': 2, biologi: 1, samfunn: 1, sprak: 2, religion: 1, okonomi: 1},
    theme: ['nh-vikingtiden', 'nh-rikssamling-kristning', 'nh-middelalder-svartedauden', 'nh-dansketiden', 'nh-1800-tallets-norge', 'nh-oljealderen', 'nh-samisk-historie', 'geo-norges-landskap', 'geo-norges-fylker-byer', 'geo-oseania-polar', 'lit-norron-litteratur', 'lit-norske-klassikere', 'lit-1900-tallet-norsk', 'lit-norsk-sprak', 'kul-norsk-kunst', 'kul-norsk-musikk', 'bio-livets-mangfold', 'bio-klima-miljo', 'sam-norges-styresett', 'spr-runer-til-norsk', 'spr-skriftsprak-og-dialekter', 'spr-samisk-og-truede-sprak', 'rel-norron-mytologi', 'rel-norge', 'oko-norge'],
    stages: [
      {title: 'Sørover og vestover', guardian: {name: 'Losen', line: 'Losen tar deg forbi Stad når han er trygg på at du kan farvannet ditt.', units: ['nh-rikssamling-kristning', 'nh-vikingtiden', 'nh-oljealderen']}},
      {title: 'Nordover langs leia', guardian: {name: 'Skipperen', line: 'Den som krysser polarsirkelen for første gang, må svare skipperen.', units: ['geo-norges-landskap', 'nh-middelalder-svartedauden', 'nh-1800-tallets-norge']}},
      {title: 'Mot Nordkapp', guardian: {name: 'Kartleseren', line: 'På Nordkapp sitter en kartleser som har fulgt reisen din helt fra Oslo.', units: ['nh-samisk-historie', 'geo-norges-fylker-byer', 'geo-oseania-polar']}}
    ],
    start: {name: 'Oslo', at: [10.75, 59.91], text: 'Reisen begynner innerst i Oslofjorden.', source: snl('Oslo', 'Oslo')},
    places: [
      {name: 'Lindesnes', at: [7.05, 57.98], text: 'Det sørligste punktet på fastlandet. Fyret fra 1656 var det første som ble tent i Norge.', source: snl('Lindesnes fyr', 'Lindesnes_fyr')},
      {name: 'Stavanger', at: [5.73, 58.97], text: 'Domkirken ble trolig bygget tidlig på 1100-tallet. Skipet er romansk, koret gotisk.', source: snl('Stavanger domkirke', 'Stavanger_domkirke')},
      {name: 'Avaldsnes', at: [5.28, 59.35], text: 'Harald Hårfagre hadde kongsgård her, på østsiden av Karmøy.', source: snl('Avaldsnes', 'Avaldsnes')},
      {name: 'Bergen', at: [5.32, 60.39], text: 'Tyske kjøpmenn drev handel fra Bryggen fra 1350 til 1754. Husrekken er bygget opp igjen etter bybrannen i 1702.', source: snl('Bryggen i Bergen', 'Bryggen_i_Bergen')},
      {name: 'Stad', at: [5.13, 62.19], text: 'Halvøya regnes som grensen mellom Nordsjøen og Norskehavet. Havet utenfor er svært værhardt.', source: snl('Stad', 'Stad')},
      {name: 'Ålesund', at: [6.15, 62.47], text: 'Store deler av byen brant ned i 1904.', source: snl('Ålesund', '%C3%85lesund')},
      {name: 'Kristiansund', at: [7.73, 63.11], text: 'Fra rundt 1850 eksporterte ingen norsk by mer klippfisk enn denne.', source: snl('Kristiansund', 'Kristiansund')},
      {name: 'Trondheim', at: [10.4, 63.43], text: 'Nidarosdomen ble reist mellom omkring 1150 og 1300. Kirken er 102 meter lang.', source: snl('Nidarosdomen', 'Nidarosdomen')},
      {name: 'Vega', at: [11.9, 65.66], text: 'Mer enn 6500 øyer, holmer og skjær. Øysamfunnet har stått på UNESCOs verdensarvliste siden 2004.', source: snl('Vega', 'Vega')},
      {name: 'Polarsirkelen', at: [12.9, 66.55], text: 'Den går litt nord for 66 grader nordlig bredde. Nord for den er det midnattssol om sommeren og mørketid om vinteren.', source: snl('Polarsirkel', 'polarsirkel')},
      {name: 'Bodø', at: [14.4, 67.28], text: 'I Saltstraumen, en av verdens sterkeste malstrømmer, presses vannet gjennom et sund på 150 meter fire ganger i døgnet.', source: snl('Saltstraumen', 'Saltstraumen')},
      {name: 'Kabelvåg', at: [14.48, 68.21], text: 'Lofotens eldste fiskevær. Kong Øystein bygde rorbuer her på begynnelsen av 1100-tallet.', source: snl('Kabelvåg', 'Kabelv%C3%A5g')},
      {name: 'Tromsø', at: [18.96, 69.65], text: 'Ishavskatedralen ble vigslet i 1965. Betongplatene i fasaden kan minne om isflak.', source: snl('Ishavskatedralen', 'Ishavskatedralen')},
      {name: 'Nordkapp', at: [25.78, 71.17], text: 'Klippen er omkring 300 meter høy. Knivskjellodden like ved stikker litt lenger nord.', source: snl('Nordkapp', 'Nordkapp_-_Nordkapplat%C3%A5et')}
    ]
  },
  {
    id: 'middelhavet', title: 'Oldtidens Middelhav', from: 'Athen', to: 'Roma', traveller: 'galley',
    line: 'Fra Athen rundt det østlige havet og opp til Roma.',
    about: 'Du seiler mellom byene i antikken. Stedene var ikke like store samtidig; ruten går gjennom mange hundre år.',
    source: snl('Den greske antikkens historie', 'den_greske_antikkens_historie'),
    market: 'Torg', rest: 'Havn',
    domains: {verdenshistorie: 4, ideer: 3, medisin: 2, romfart: 1, litteratur: 1, 'kunst-musikk': 1, geografi: 1, teknologi: 1, religion: 2, sprak: 1},
    theme: ['vh-forste-sivilisasjoner', 'vh-antikkens-hellas', 'vh-romerriket', 'ide-antikken', 'ide-hellenismen', 'med-oldtiden', 'rom-himmelen-oldtiden', 'lit-verdensklassikere', 'kul-arkitektur', 'kul-kunstepoker', 'geo-europa', 'geo-afrika', 'tek-skrift-hjul-metaller', 'rel-gresk-mytologi', 'rel-jodedommen', 'rel-kristendommen', 'spr-skriftens-oppkomst', 'spr-alfabetet'],
    stages: [
      {title: 'De greske øyene', guardian: {name: 'Bibliotekaren', line: 'Bibliotekaren i Alexandria låner bare ut til dem som kan svare.', units: ['vh-antikkens-hellas', 'rom-himmelen-oldtiden']}},
      {title: 'Langs Afrikas kyst', guardian: {name: 'Regnemesteren', line: 'En regnemester i Syrakus tegner i sanden og vil ikke avbrytes uten god grunn.', units: ['ide-antikken', 'med-oldtiden']}},
      {title: 'Opp langs Italia', guardian: {name: 'Senatoren', line: 'På Forum Romanum stanser en senator deg foran alle som går forbi.', units: ['vh-romerriket', 'ide-hellenismen']}}
    ],
    start: {name: 'Athen', at: [23.73, 37.98], text: 'Parthenon på Akropolis ble bygget fra 447 til 432 f.Kr.', source: snl('Parthenon', 'Parthenon')},
    places: [
      {name: 'Korint', at: [22.88, 37.91], text: 'Byen lå ved et smalt eide med havn på begge sider. Skipene kunne trekkes over land i en renne hugget i fjellet.', source: snl('Oldtidens Korinth', 'oldtidens_Korinth')},
      {name: 'Olympia', at: [21.63, 37.64], text: 'Et hellig område viet Zevs. De olympiske leker ble holdt her.', source: snl('Olympia', 'Olympia')},
      {name: 'Knossos', at: [25.16, 35.3], text: 'Det store palasset på Kreta tilhørte etter sagnet kong Minos.', source: snl('Knossos', 'Knossos')},
      {name: 'Rhodos', at: [28.22, 36.44], text: 'En 32 meter høy bronsestatue av solguden sto ved havnen til et jordskjelv veltet den i 226 f.Kr.', source: snl('Kolossen på Rhodos', 'Kolossen_p%C3%A5_Rhodos')},
      {name: 'Alexandria', at: [29.9, 31.2], text: 'Biblioteket og fyrtårnet på øya Faros var blant de mest omtalte byggverkene i sin tid.', source: snl('Biblioteket i Alexandria', 'Biblioteket_i_Alexandria')},
      {name: 'Memfis', at: [31.25, 29.85], text: 'Egypts hovedstad under det gamle riket, der Nildalen møter deltaet.', source: snl('Memfis', 'Memfis')},
      {name: 'Kyrene', at: [21.86, 32.82], text: 'En gresk by i dagens Libya. Området rundt var kjent for korn og kjøtt.', source: snl('Kyrene', 'Kyrene_-_oldtidsby')},
      {name: 'Leptis Magna', at: [14.29, 32.64], text: 'Herfra ble olivenolje skipet til Roma. Keiser Septimius Severus kom fra byen.', source: snl('Leptis Magna', 'Leptis_Magna')},
      {name: 'Karthago', at: [10.32, 36.85], text: 'Grunnlagt av fønikere fra Tyros. Husene var opptil sju etasjer høye.', source: snl('Karthago', 'Karthago')},
      {name: 'Syrakus', at: [15.29, 37.06], text: 'Matematikeren og oppfinneren Arkimedes ble født her og bodde i byen det meste av livet.', source: snl('Arkimedes', 'Arkimedes')},
      {name: 'Paestum', at: [15, 40.42], text: 'Her står tre greske templer som er godt bevart.', source: snl('Paestum', 'Paestum')},
      {name: 'Pompeii', at: [14.48, 40.75], text: 'Byen lå begravd under aske fra Vesuv fra år 79 til den ble funnet igjen i 1748.', source: snl('Pompeii', 'Pompeii')},
      {name: 'Ostia', at: [12.29, 41.75], text: 'Romas havneby, full av lagerhus for korn.', source: snl('Ostia', 'Ostia')},
      {name: 'Roma', at: [12.48, 41.89], text: 'Reisen ender på Forum Romanum, torget mellom Palatinen og Capitol.', source: snl('Forum Romanum', 'Forum_Romanum')}
    ]
  },
  {
    id: 'manen', title: 'Til Månen og videre', from: 'Florida', to: 'heliopausen', traveller: 'rocket', space: true,
    line: 'Fra utskytingsrampen til Månen, og helt ut dit solvinden stopper.',
    about: 'Avstandene er virkelige, men tegningen er ikke i riktig målestokk. Var den det, ville alt fram til Månen vært mindre enn en prikk.',
    source: snl('Solsystemet', 'solsystemet'),
    market: 'Forsyningsskip', rest: 'Hvilevakt',
    domains: {romfart: 4, naturvitenskap: 4, teknologi: 2, 'moderne-historie': 2, biologi: 1, geografi: 1},
    theme: ['rom-himmelen-oldtiden', 'rom-kopernikanske-revolusjon', 'rom-newton', 'rom-galaksene', 'rom-sputnik-maanen', 'rom-teleskop-sonder', 'nat-solsystemet', 'nat-universet', 'nat-krefter-bevegelse', 'nat-lys-lyd', 'nat-moderne-fysikk', 'nat-vitenskapens-gjennombrudd', 'tek-datamaskin-internett', 'tek-fly-bil-radio', 'mh-kalde-krigen', 'bio-cellen', 'geo-klima-vegetasjon'],
    stages: [
      {title: 'Ut av atmosfæren', guardian: {name: 'Kontrollsenteret', line: 'Kontrollsenteret på bakken vil ha svar før du får forlate Jorda.', units: ['rom-newton', 'nat-krefter-bevegelse', 'rom-sputnik-maanen']}},
      {title: 'Til Månen', guardian: {name: 'Månegeologen', line: 'En geolog med støvete støvler har samlet spørsmål mens hun ventet på deg.', units: ['nat-solsystemet', 'nat-jordas-indre', 'rom-kopernikanske-revolusjon']}},
      {title: 'Ut i solsystemet', guardian: {name: 'Navigatøren', line: 'Navigatøren har bare én jobb igjen: å finne ut om du vet hvor du er.', units: ['rom-galaksene', 'nat-universet', 'rom-teleskop-sonder']}}
    ],
    start: {name: 'Kennedy Space Center', at: [5, 58], text: 'Apollo 11 ble skutt opp herfra 16. juli 1969.', source: snl('Den første månelandingen', 'den_f%C3%B8rste_m%C3%A5nelandingen')},
    places: [
      {name: 'Kármán-linjen', at: [10, 47], text: '100 kilometer over havet. Den brukes ofte som grense for verdensrommet, men overgangen er gradvis.', source: wiki('Kármán line', 'K%C3%A1rm%C3%A1n_line')},
      {name: 'Romstasjonen', at: [13, 37], text: 'Omkring 400 kilometer oppe. Den bruker 90 minutter på en runde rundt Jorda.', source: snl('Den internasjonale romstasjonen', 'Den_internasjonale_romstasjonen')},
      {name: 'Hubble', at: [17, 29], text: 'Romteleskopet ble satt i bane i 1990, 539 kilometer over bakken.', source: snl('Hubble-romteleskopet', 'Hubble-romteleskopet')},
      {name: 'Navigasjonssatellittene', at: [23, 22], text: 'GPS-satellittene går i bane omkring 20 200 kilometer oppe.', source: snl('GPS', 'GPS')},
      {name: 'Geostasjonær bane', at: [31, 20], text: '35 800 kilometer oppe. En satellitt her ser ut til å stå stille over samme sted på Jorda.', source: snl('Geostasjonær bane', 'geostasjon%C3%A6r_bane')},
      {name: 'Halvveis', at: [38, 31], text: 'Månen er i gjennomsnitt omkring 384 000 kilometer unna. Her er 192 000 kilometer tilbakelagt.', source: snl('Månen', 'M%C3%A5nen')},
      {name: 'Månebane', at: [43, 41], text: 'Apollo 8 fraktet i 1968 mennesker hit for første gang. De landet ikke.', source: snl('Apollo-programmet', 'Apollo_-_amerikansk_romprogram')},
      {name: 'Stillhetens hav', at: [48, 46], text: 'Et hav uten vann. Månelandingsfartøyet Eagle satte seg her 20. juli 1969.', source: snl('Den første månelandingen', 'den_f%C3%B8rste_m%C3%A5nelandingen')},
      {name: 'Baksiden av Månen', at: [55.5, 52], text: 'Den kinesiske sonden Chang’e 4 var den første som landet mykt her, i 2019.', source: snl('Chang’e', "Chang'e")},
      {name: 'Månens sørpol', at: [51, 62], text: 'I kratere ved polene, der sollyset knapt når ned, er det påvist is.', source: snl('Månen', 'M%C3%A5nen')},
      {name: 'Mars', at: [64, 44], text: 'Kjøretøyet Perseverance landet i 2021 for å lete etter spor av tidligere liv.', source: snl('Perseverance', 'Perseverance')},
      {name: 'Jupiter', at: [75, 56], text: 'Den største planeten i solsystemet. Fire av månene ble oppdaget med teleskop i 1610.', source: snl('Jupiter', 'Jupiter')},
      {name: 'Titan', at: [86, 36], text: 'Saturns største måne har tykk atmosfære. Sonden Huygens landet her i 2005.', source: snl('Titan', 'Titan_-_m%C3%A5ne')},
      {name: 'Heliopausen', at: [95, 50], text: 'Her møter solvinden gassen mellom stjernene. Voyager 2 forlot området innenfor i november 2018.', source: snl('Voyager', 'Voyager_-_romsonder')}
    ]
  }
];

export const routeById = id => EXPEDITIONS.find(route => route.id === id) || null;
/** Where the traveller is after so many stops; 0 is the start. */
export const placeAt = (route, stops) => stops > 0 ? route.places[Math.min(stops, route.places.length) - 1] : route.start;
/** Every name and sentence the learner may have read on the route so far, plus all the names on the map. */
export const wordsOnRoute = (route, stops) => [route.start.name, ...route.places.map(place => place.name), route.about, ...route.stages.map(stage => `${stage.title} ${stage.guardian.line}`), route.start.text, ...route.places.slice(0, stops).map(place => place.text)].join(' ');
