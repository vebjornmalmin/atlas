// The board: real countries in groups that lie together, and the ways between them. A group is a place on the map, not a
// claim about who rules what. The outlines are those of public/maps/world.json (Natural Earth, see docs/map-sources.md),
// and areas that are disputed lie inside one and the same group wherever the map allows it.
//   countries  the regions of the world map that make up the land
//   subject    the subject the library there helps with, and `why` it is that one, with its source: a card in Atlas
//              or a page that was read when this was written
//   at         where the badge stands, in degrees east and north
//   words      what a question must mention to be about the place
//   units      topics about this part of the world

export const REGIONS = [
  {id: 'vest-europa', name: 'Nord- og Vest-Europa'},
  {id: 'ost-europa', name: 'Sør- og Øst-Europa'},
  {id: 'midtosten', name: 'Midtøsten'},
  {id: 'nord-asia', name: 'Nord- og Sentral-Asia'},
  {id: 'sor-asia', name: 'Sør- og Øst-Asia'},
  {id: 'nord-afrika', name: 'Nord- og Vest-Afrika'},
  {id: 'sor-afrika', name: 'Øst- og Sør-Afrika'},
  {id: 'nord-amerika', name: 'Nord-Amerika'},
  {id: 'sor-amerika', name: 'Sør-Amerika'},
  {id: 'oseania', name: 'Oseania'}
];

const card = id => ({card: `core:${id}`});
const snl = (page, title = page.replaceAll('_', ' ')) => ({title: `Store norske leksikon: ${title}`, url: `https://snl.no/${page}`});

// `\b` and `\w` know only the letters a–z, so «Østerrike» would never be found. The lists below are read with every letter.
const everyLetter = words => new RegExp(words.source.replace(/^\\b/, '(?<![\\p{L}\\d])').replace(/\\b$/, '(?![\\p{L}\\d])').replaceAll('\\w', '[\\p{L}\\d]'), 'u');

export const LANDS = [
  // Nord- og Vest-Europa
  {id: 'norge', name: 'Norge', region: 'vest-europa', countries: ['nor'], at: [9.6, 61.6], subject: 'norgeshistorie',
    why: 'Grunnloven ble skrevet på Eidsvoll i 1814.', source: card('nh-1814-eidsvoll'),
    words: /\b(Norges?|Oslo|Bergen|Trondheim|norsk\w*|nordmenn\w*|Finnmark\w*|samisk\w*|samene\w*|Telemark|Eidsvoll\w*|Stortinget)\b/,
    units: ['geo-norges-landskap', 'geo-norges-fylker-byer', 'nh-vikingtiden', 'nh-oljealderen', 'nh-samisk-historie', 'rel-norge']},
  {id: 'norden', name: 'Norden og Baltikum', short: 'Norden', region: 'vest-europa', countries: ['swe', 'fin', 'dnk', 'isl', 'est', 'lva', 'ltu'], at: [25.4, 63.6], subject: 'norgeshistorie',
    why: 'Norge var i union med Danmark til 1814 og med Sverige til 1905.', source: card('nh-1814-eidsvoll'),
    words: /\b(Sverige\w*|Danmark\w*|Finland\w*|Island\w*|Estland\w*|Latvia\w*|Litauen\w*|baltisk\w*|København|Stockholm|svensk\w*|dansk\w*|finsk\w*|islandsk\w*|dansker\w*|svensker\w*|Kalmarunionen)\b/,
    units: ['nh-dansketiden', 'nh-unionstiden-1905', 'lit-norron-litteratur', 'rel-norron-mytologi']},
  {id: 'britene', name: 'De britiske øyer', short: 'Britiske øyer', region: 'vest-europa', countries: ['gbr', 'irl'], at: [-1.7, 53], subject: 'naturvitenskap',
    why: 'Engelskmannen Isaac Newton formulerte bevegelseslovene og gravitasjonsloven.', source: snl('Isaac_Newton'),
    words: /\b(Storbritannia\w*|England\w*|Skottland\w*|Wales|Irland\w*|London\w*|britisk\w*|engelsk\w*|irsk\w*|skotsk\w*|briter\w*|britene|Manchester|Cambridge|Oxford)\b/,
    units: ['vh-industrielle-revolusjon', 'tek-dampmaskin-jernbane', 'mh-imperialismen']},
  {id: 'frankrike', name: 'Frankrike og Benelux', short: 'Frankrike', region: 'vest-europa', countries: ['fra', 'bel', 'nld', 'lux'], at: [2.6, 47.2], subject: 'kunst-musikk',
    why: 'Gotikken regnes fra klosterkirken Saint-Denis ved Paris.', source: card('kul-kunstepoker-st-denis'),
    words: /\b(Frankrike\w*|Paris|fransk\w*|franskmenn\w*|Nederland\w*|Belgia\w*|nederlandsk\w*|belgisk\w*|Amsterdam|Brussel|Versailles\w*|Napoleon\w*)\b/,
    units: ['vh-opplysningstiden-revolusjonene', 'kul-kunstepoker', 'kul-moderne-kunst', 'sam-eu-eos']},
  {id: 'iberia', name: 'Spania og Portugal', short: 'Spania', region: 'vest-europa', countries: ['esp', 'prt'], at: [-4.4, 39.8], subject: 'ideer',
    why: 'Ibn Rushd fra det muslimske Spania forklarte Aristoteles for Europa.', source: card('ide-middelalder-naturfilosof'),
    words: /\b(Spania\w*|Portugal\w*|spansk\w*|portugisisk\w*|Lisboa|Barcelona|Granada|spanjol\w*|portugiser\w*|Columbus|al-Andalus|Picasso\w*)\b/,
    units: ['vh-oppdagelsesreisene', 'ide-middelalder']},
  // Sør- og Øst-Europa
  {id: 'mellomeuropa', name: 'Mellom-Europa', region: 'ost-europa', countries: ['deu', 'aut', 'che', 'pol', 'cze', 'svk', 'hun'], at: [13.2, 50.8], subject: 'musikkhistorie',
    why: 'Bach arbeidet ved Thomaskirken i Leipzig fra 1723 til han døde.', source: card('mus-barokken-thomaskantor-aar'),
    words: /\b(Tyskland\w*|Østerrike\w*|Sveits\w*|Polen\w*|Ungarn\w*|Tsjekkoslovakia|Berlin\w*|Wien\w*|Praha\w*|Warszawa\w*|Budapest|tysk\w*|østerriksk\w*|polsk\w*|sveitsisk\w*|Preussen|Weimar\w*|Bismarck|Gutenberg\w*|Luther\w*)\b/,
    units: ['mus-barokken', 'mus-wienerklassisisme', 'vh-reformasjonen', 'mh-murens-fall', 'mh-mellomkrigstiden']},
  {id: 'italia', name: 'Italia', region: 'ost-europa', countries: ['ita'], at: [12.4, 42.9], subject: 'kunst-musikk',
    why: 'Renessansen startet først og fremst i Firenze.', source: card('vh-renessansen-firenze'),
    words: /\b(Italia\w*|Roma|Romas|Romerriket\w*|Firenze|Venezia|Vatikan\w*|italiensk\w*|romersk\w*|romerne\w*|Milano|Napoli|Sicilia|Pompeii|Medici\w*)\b/,
    units: ['vh-romerriket', 'vh-renessansen', 'kul-mesterverk']},
  {id: 'osteuropa', name: 'Øst-Europa', region: 'ost-europa', countries: ['ukr', 'blr', 'mda', 'rou'], at: [29.6, 49.4], subject: 'moderne-historie',
    why: 'Høsten 1989 falt kommunistregimene i Øst-Europa ett etter ett.', source: card('mh-murens-fall-hvorfor-ost-europa'),
    words: /\b(Ukraina\w*|Belarus|Romania\w*|Moldova|Tsjernobyl\w*|ukrainsk\w*|rumensk\w*|Donau|Øst-Europa|østeuropeisk\w*|østblokk\w*)\b/,
    units: ['mh-murens-fall', 'mh-kalde-krigen', 'geo-europa']},
  {id: 'balkan', name: 'Hellas og Balkan', short: 'Hellas', region: 'ost-europa', countries: ['grc', 'alb', 'mkd', 'kos', 'mne', 'srb', 'bih', 'hrv', 'svn', 'bgr', 'cyp', 'cyn'], at: [21.8, 41.6], subject: 'ideer',
    why: 'Sokrates drev filosofi ved å stille folk i Athen spørsmål.', source: card('ide-antikken-sokrates-metode'),
    words: /\b(Hellas|Athen\w*|gresk\w*|grekerne\w*|Balkan|Sparta\w*|Jugoslavia\w*|Serbia\w*|Bosnia\w*|Kroatia|Bulgaria|Kosovo|Sarajevo|Makedonia|Olympia|Kreta|Kypros|Aleksander)\b/,
    units: ['vh-antikkens-hellas', 'ide-antikken', 'ide-hellenismen', 'rel-gresk-mytologi']},
  // Midtøsten
  {id: 'tyrkia', name: 'Tyrkia', region: 'midtosten', countries: ['tur'], at: [35, 39.2], subject: 'verden-utenfor-europa',
    why: 'I 1453 erobret osmanene Konstantinopel, dagens Istanbul, og styrte derfra.', source: card('vh-middelalderen-osmanerne'),
    words: /\b(Tyrkia\w*|Istanbul|Konstantinopel|Anatolia\w*|tyrkisk\w*|osmansk\w*|osmanene\w*|osmanerne\w*|Troja|Bysants\w*|bysantinsk\w*)\b/,
    units: ['vue-osmanere-mogul']},
  {id: 'levanten', name: 'Levanten og Irak', short: 'Levanten', region: 'midtosten', countries: ['syr', 'lbn', 'isr', 'pse', 'jor', 'irq', 'kwt'], at: [41.4, 33.2], subject: 'sprak',
    why: 'Sumererne i byer som Uruk utviklet kileskriften.', source: card('tek-skrift-hjul-metaller-sumerer'),
    words: /\b(Irak\w*|Bagdad\w*|Syria\w*|Israel\w*|Palestina|palestin\w*|Libanon|Jerusalem\w*|Damaskus|Mesopotamia\w*|mesopotamisk\w*|sumer\w*|Babylon\w*|babylon\w*|Uruk|Eufrat|Tigris|Kuwait|[Ff]øniker\w*|kileskrift\w*|Midtøsten)\b/,
    units: ['vh-forste-sivilisasjoner', 'vue-islamsk-gullalder', 'spr-skriftens-oppkomst', 'rel-jodedommen']},
  {id: 'iran', name: 'Iran', region: 'midtosten', countries: ['irn'], at: [54.4, 32.6], subject: 'medisin',
    why: 'Den persiske legen Ibn Sina skrev en lærebok i medisin som ble brukt i flere hundre år.', source: card('med-oldtiden-ibn-sina'),
    words: /\b(Iran\w*|Persia\w*|persisk\w*|perser\w*|iransk\w*|zoroast\w*)\b/,
    units: ['vue-islamsk-gullalder', 'med-oldtiden']},
  {id: 'arabia', name: 'Den arabiske halvøy', short: 'Arabia', region: 'midtosten', countries: ['sau', 'yem', 'omn', 'are', 'qat'], at: [46.4, 22.6], subject: 'religion',
    why: 'Muslimer verden over vender seg mot Kaba i Mekka når de ber.', source: card('rel-islam-mekka'),
    words: /\b(Saudi-Arabia\w*|Mekka|Medina|Jemen|Oman|Qatar|Dubai|arabisk\w*|araber\w*|Muhammed\w*|Koranen\w*)\b/,
    units: ['rel-islam', 'vue-islamsk-gullalder']},
  // Nord- og Sentral-Asia
  {id: 'russland', name: 'Russland', region: 'nord-asia', countries: ['rus'], at: [90, 62.5], subject: 'litteratur',
    why: 'Tolstoj og Dostojevskij regnes som de største realistene på 1800-tallet.', source: card('lit-romanens-storhetstid-russiske-realister'),
    words: /\b(Russland\w*|Moskva|[Ss]ovjet\w*|russisk\w*|russer\w*|Petersburg|Leningrad|Sibir\w*|Lenin\w*|Stalin\w*|tsar\w*|Petrograd|Bajkal\w*|bolsjevik\w*|Gorbatsjov\w*)\b/,
    units: ['mh-russiske-revolusjon', 'rom-sputnik-maanen', 'mh-kalde-krigen']},
  {id: 'sentralasia', name: 'Kaukasus og Sentral-Asia', short: 'Sentral-Asia', region: 'nord-asia', countries: ['kaz', 'uzb', 'tkm', 'kgz', 'tjk', 'geo', 'arm', 'aze'], at: [66, 47], subject: 'romfart',
    why: 'Den første satellitten, Sputnik 1, ble skutt opp fra Bajkonur i Kasakhstan i 1957.', source: snl('Bajkonur'),
    words: /\b(Kasakhstan|Usbekistan|Samarkand|Sentral-Asia|Kaukasus|Kaspi\w*|Aralsjø\w*|Silkeveien\w*|Sputnik\w*|Gagarin\w*)\b/,
    units: ['rom-sputnik-maanen', 'geo-asia']},
  {id: 'mongolia', name: 'Mongolia', region: 'nord-asia', countries: ['mng'], at: [103.4, 46.6], subject: 'okonomi',
    why: 'Handelen langs Silkeveien blomstret da mongolene kontrollerte nesten hele strekningen.', source: card('vue-kina-qin-tang-forklar-silke'),
    words: /\b([Mm]ongol\w*|Djengis\w*|Kublai\w*|Gobi)\b/,
    units: ['geo-asia', 'vue-kina-qin-tang', 'oko-handel']},
  // Sør- og Øst-Asia
  {id: 'pakistan', name: 'Pakistan og Afghanistan', short: 'Pakistan', region: 'sor-asia', countries: ['pak', 'afg'], at: [67.4, 31.4], subject: 'verdenshistorie',
    why: 'Langs elva Indus vokste en av de første sivilisasjonene fram.', source: card('vh-forste-sivilisasjoner-hvorfor-elver'),
    words: /\b(Pakistan\w*|Afghanistan\w*|Indus\w*|Taliban\w*)\b/,
    units: ['vh-forste-sivilisasjoner', 'mh-2000-tallet', 'mh-avkolonisering']},
  {id: 'india', name: 'India og nabolandene', short: 'India', region: 'sor-asia', countries: ['ind', 'npl', 'btn', 'bgd', 'lka'], at: [78.8, 21.8], subject: 'religion',
    why: 'De aller fleste hinduer i verden bor i India og Nepal.', source: card('rel-hinduismen-mangfold'),
    words: /\b(India|Indias|indisk\w*|Nepal|Bhutan|Bangladesh|Sri Lanka|Ganges|Himalaya|Gandhi\w*|hindu\w*|Buddha\w*|sanskrit|[Mm]ogul\w*|Taj Mahal|Ashoka)\b/,
    units: ['rel-hinduismen', 'rel-buddhismen', 'vue-osmanere-mogul', 'mh-avkolonisering']},
  {id: 'kina', name: 'Kina', region: 'sor-asia', countries: ['chn'], at: [104, 34.4], subject: 'teknologi',
    why: 'Papiret var en kinesisk oppfinnelse som kom til Europa gjennom den arabiske verden.', source: card('vh-renessansen-forklar-boktrykk'),
    words: /\b(Kina|Kinas|kines\w*|Beijing|Shanghai|Mao\w*|Tang|Qin\w*|Han-dynasti\w*|Chang|Jangtse|tibetansk\w*|Tibet\w*|Hongkong|Silkeveien)\b/,
    units: ['vue-kina-qin-tang', 'tek-boktrykk']},
  {id: 'japan', name: 'Japan, Korea og Taiwan', short: 'Japan', region: 'sor-asia', countries: ['jpn', 'kor', 'prk', 'twn'], at: [137.4, 37], subject: 'verden-utenfor-europa',
    why: 'Shogunene styrte Japan fra Edo, dagens Tokyo.', source: card('vue-japan-tokugawa-meiji-edo'),
    words: /\b(Japan|Japans|japansk\w*|Tokyo|Korea\w*|koreansk\w*|Taiwan|Hiroshima|Kyoto|samurai\w*|shogun\w*|Tokugawa\w*|Meiji\w*|Edo|hangul)\b/,
    units: ['vue-japan-tokugawa-meiji']},
  {id: 'indokina', name: 'Fastlandet i Sørøst-Asia', short: 'Indokina', region: 'sor-asia', countries: ['mmr', 'tha', 'lao', 'khm', 'vnm'], at: [101.4, 17.4], subject: 'moderne-historie',
    why: 'Vietnam var delt i nord og sør under den kalde krigen og ble så ett land.', source: card('mh-kalde-krigen-vietnam'),
    words: /\b(Vietnam\w*|Thailand|Kambodsja|Laos|Myanmar|Mekong\w*|vietnam\w*|Indokina|Sørøst-Asia)\b/,
    units: ['rel-buddhismen', 'mh-kalde-krigen', 'mh-avkolonisering', 'geo-asia']},
  {id: 'indonesia', name: 'Øyene i Sørøst-Asia', short: 'Indonesia', region: 'sor-asia', countries: ['idn', 'mys', 'phl', 'brn', 'tls'], at: [113.4, -0.6], subject: 'naturvitenskap',
    why: 'Øyene ligger der jordplater møtes. Derfor er det mange jordskjelv og vulkaner.', source: card('geo-asia-hvorfor-jordskjelv'),
    words: /\b(Indonesia\w*|indonesisk\w*|Malaysia|Filippinene|Jakarta|Singapore|Krakatau|Bali|Molukkene|Ildringen)\b/,
    units: ['nat-jordas-indre', 'geo-asia', 'geo-klima-vegetasjon']},
  // Nord- og Vest-Afrika
  {id: 'maghreb', name: 'Nordvest-Afrika', region: 'nord-afrika', countries: ['mar', 'esh', 'dza', 'tun', 'lby'], at: [3.4, 29.6], subject: 'geografi',
    why: 'Over fire femdeler av Algerie, Afrikas største land, er ørken.', source: card('geo-afrika-algerie'),
    words: /\b(Marokko|Algerie\w*|Tunisia|Libya|Kartago\w*|Sahara|Nord-Afrika|Ibn Battuta|Hannibal\w*|den arabiske våren)\b/,
    units: ['geo-afrika', 'vue-islamsk-gullalder']},
  {id: 'egypt', name: 'Egypt', region: 'nord-afrika', countries: ['egy'], at: [29.4, 26.6], subject: 'verdenshistorie',
    why: 'De store pyramidene ble bygd som gravmonumenter for kongene.', source: card('vh-forste-sivilisasjoner-pyramider'),
    words: /\b(Egypt\w*|egypt\w*|Nilen\w*|Kairo|Alexandria|farao\w*|pyramide\w*|hieroglyf\w*|Suez\w*|Rosettasteinen|Kleopatra|Tutankhamon)\b/,
    units: ['vh-forste-sivilisasjoner', 'spr-skriftens-oppkomst', 'geo-afrika']},
  {id: 'sahel', name: 'Sahel', region: 'nord-afrika', countries: ['mrt', 'mli', 'bfa', 'ner', 'tcd'], at: [10.6, 17.8], subject: 'verden-utenfor-europa',
    why: 'Timbuktu ved elva Niger ble et lærdomssenter med store samlinger av håndskrifter.', source: card('vue-vest-afrika-timbuktu'),
    words: /\b(Mali\w*|Sahel|Niger|Timbuktu|Tsjad|Burkina Faso|Mauritania|Mansa Musa|Songhai\w*|Sahara)\b/,
    units: ['vue-vest-afrika', 'geo-afrika']},
  {id: 'vestafrika', name: 'Vest-Afrika', region: 'nord-afrika', countries: ['sen', 'gmb', 'gnb', 'gin', 'sle', 'lbr', 'civ', 'gha', 'tgo', 'ben', 'nga'], at: [-3.4, 8.2], subject: 'okonomi',
    why: 'Karavaner fraktet gull herfra gjennom Sahara, og kongene i Ghana tok toll av handelen.', source: card('vue-vest-afrika-gull'),
    words: /\b(Ghana\w*|Nigeria|Senegal|Benin\w*|Elfenbenskysten|Sierra Leone|Liberia|Vest-Afrika|vestafrikansk\w*|yoruba|Nkrumah|slaver)\b/,
    units: ['vue-vest-afrika', 'mh-avkolonisering', 'geo-afrika']},
  // Øst- og Sør-Afrika
  {id: 'horn', name: 'Sudan og Afrikas horn', short: 'Afrikas horn', region: 'sor-afrika', countries: ['sdn', 'ssd', 'eth', 'eri', 'dji', 'som', 'sol'], at: [35, 11.4], subject: 'biologi',
    why: 'I Etiopia er det funnet over tre millioner år gamle fossiler av slektninger av mennesket.', source: snl('Australopithecus'),
    words: /\b(Etiopia\w*|etiopisk\w*|Sudan\w*|Somalia|Eritrea|Nubia|Aksum|Afrikas horn)\b/,
    units: ['geo-afrika', 'bio-evolusjon', 'mh-imperialismen']},
  {id: 'ostafrika', name: 'Øst-Afrika', region: 'sor-afrika', countries: ['ken', 'uga', 'tza', 'rwa', 'bdi'], at: [35.6, -3.2], subject: 'geografi',
    why: 'Langs Riftdalen er landet hevet til høyderygger med mange vulkaner.', source: card('geo-afrika-kilimanjaro'),
    words: /\b(Kenya|Tanzania|Uganda|Rwanda|Burundi|Øst-Afrika|Victoriasjøen|Kilimanjaro|[Ss]wahili|Riftdalen)\b/,
    units: ['geo-afrika', 'mh-avkolonisering']},
  {id: 'sentralafrika', name: 'Sentral-Afrika', region: 'sor-afrika', countries: ['cod', 'cog', 'gab', 'gnq', 'cmr', 'caf'], at: [20.4, -0.4], subject: 'biologi',
    why: 'Rundt ekvator ligger Afrikas tropiske regnskog.', source: card('geo-afrika-regnskog'),
    words: /\b(Kongo\w*|Kamerun|Gabon|Sentral-Afrika|Leopold\w*|Lumumba|bantu\w*)\b/,
    units: ['bio-okologi', 'geo-afrika', 'mh-imperialismen']},
  {id: 'sorafrika', name: 'Det sørlige Afrika', short: 'Sør-Afrika', region: 'sor-afrika', countries: ['zaf', 'lso', 'swz', 'bwa', 'nam', 'zwe', 'zmb', 'ago', 'moz', 'mwi', 'mdg'], at: [22.4, -24.6], subject: 'samfunn',
    why: 'Nelson Mandela ble den første demokratisk valgte presidenten i Sør-Afrika.', source: card('mh-avkolonisering-mandela'),
    words: /\b(Sør-Afrika\w*|sørafrikansk\w*|Zimbabwe|Mosambik|Angola|Zambia|Namibia|Botswana|Madagaskar|Mandela\w*|apartheid\w*|Kappstaden|Bartolomeu Dias)\b/,
    units: ['mh-avkolonisering', 'geo-afrika', 'sam-demokrati-rettigheter']},
  // Nord-Amerika
  {id: 'canada', name: 'Canada og Grønland', short: 'Canada', region: 'nord-amerika', countries: ['can', 'grl'], at: [-104, 58.4], subject: 'medisin',
    why: 'Insulin ble først framstilt som legemiddel i Toronto.', source: card('med-1900-tallet-banting'),
    words: /\b(Canada\w*|kanadisk\w*|Grønland\w*|Toronto|inuitt\w*|Vinland|Nord-Amerika|Rocky Mountains|Arktis)\b/,
    units: ['geo-amerika', 'geo-oseania-polar', 'med-1900-tallet']},
  {id: 'usa', name: 'USA', region: 'nord-amerika', countries: ['usa'], at: [-98.4, 39.6], subject: 'teknologi',
    why: 'ARPANET startet i USA i 1969 og ble forløperen til internett.', source: card('tek-datamaskin-internett-arpanet-hva'),
    words: /\b(USA|USAs|amerikansk\w*|New York|Washington\w*|California|Lincoln\w*|Mississippi|Alaska|Hollywood|Chicago|New Orleans|Kongressen|Edison\w*|Kennedy\w*|Apollo|NASA\w*|Hawaii)\b/,
    units: ['vh-usa-fram-til-1865', 'sam-usa-styresett', 'mus-jazz-populaer', 'tek-datamaskin-internett']},
  {id: 'mexico', name: 'Mexico og Mellom-Amerika', short: 'Mexico', region: 'nord-amerika', countries: ['mex', 'gtm', 'blz', 'slv', 'hnd', 'nic', 'cri', 'pan'], at: [-101.6, 23], subject: 'okonomi',
    why: 'Panamakanalen sparer skip for veien rundt Sør-Amerika.', source: card('geo-amerika-hvorfor-kanal'),
    words: /\b(Mexico\w*|Guatemala|Panama\w*|Nicaragua|aztek\w*|[Mm]aya\w*|Mellom-Amerika|Cortés|Texcoco-sjøen)\b/,
    units: ['vue-amerika-for-europeerne', 'geo-amerika']},
  {id: 'karibia', name: 'Karibia', region: 'nord-amerika', countries: ['cub', 'jam', 'hti', 'dom', 'pri', 'bhs', 'tto'], at: [-75.4, 20.4], subject: 'musikkhistorie',
    why: 'Reggae er en musikkform fra Jamaica, utviklet fra 1960-årene.', source: snl('reggae'),
    words: /\b(Cuba\w*|Haiti\w*|Jamaica\w*|Karibi\w*|karibisk\w*|Puerto Rico|Bahamas|reggae)\b/,
    units: ['vh-oppdagelsesreisene', 'geo-amerika', 'mus-jazz-populaer']},
  // Sør-Amerika
  {id: 'colombia', name: 'Colombia, Venezuela og Guyana', short: 'Colombia', region: 'sor-amerika', countries: ['col', 'ven', 'guy', 'sur', 'guf'], at: [-69.6, 5.8], subject: 'litteratur',
    why: 'Colombianeren Gabriel García Márquez skrev «Hundre års ensomhet».', source: snl('Gabriel_Garc%C3%ADa_M%C3%A1rquez', 'Gabriel García Márquez'),
    words: /\b(Colombia\w*|colombiansk\w*|Venezuela|Guyana|Surinam|García Márquez|Amazonas|Sør-Amerika\w*)\b/,
    units: ['geo-amerika', 'lit-verdensklassikere']},
  {id: 'andes', name: 'Peru, Bolivia og Ecuador', short: 'Peru', region: 'sor-amerika', countries: ['per', 'bol', 'ecu'], at: [-73.6, -10.4], subject: 'biologi',
    why: 'Fuglelivet på Galápagos, som hører til Ecuador, ble viktig for ideene til Darwin.', source: card('bio-evolusjon-darwin'),
    words: /\b(Peru\w*|Bolivia|Ecuador|[Ii]nka\w*|Andes\w*|Cuzco|Galápagos\w*|quechua|Atahualpa|Sør-Amerika\w*)\b/,
    units: ['vue-amerika-for-europeerne', 'bio-evolusjon', 'geo-amerika']},
  {id: 'brasil', name: 'Brasil', region: 'sor-amerika', countries: ['bra'], at: [-52, -9.6], subject: 'geografi',
    why: 'Amazonas er verdens vannrikeste elv.', source: card('geo-amerika-amazonas'),
    words: /\b(Brasil\w*|brasiliansk\w*|Rio de Janeiro|Amazonas\w*|Sør-Amerika\w*|regnskog\w*)\b/,
    units: ['geo-amerika', 'geo-klima-vegetasjon', 'bio-livets-mangfold']},
  {id: 'argentina', name: 'Argentina og Chile', short: 'Argentina', region: 'sor-amerika', countries: ['arg', 'chl', 'ury', 'pry'], at: [-66, -33.6], subject: 'romfart',
    why: 'I Atacamaørkenen i Chile står ALMA, 66 radioteleskoper som ser ut i universet.', source: snl('ALMA_-_observatorium', 'ALMA'),
    words: /\b(Argentina|Chile\w*|Uruguay|Paraguay|Patagonia|Kapp Horn|Magellan\w*|Atacama\w*|Andes\w*|Sør-Amerika\w*)\b/,
    units: ['rom-teleskop-sonder', 'geo-amerika', 'rom-galaksene']},
  // Oseania
  {id: 'australia', name: 'Australia', region: 'oseania', countries: ['aus'], at: [134, -25.4], subject: 'biologi',
    why: 'Great Barrier Reef er bygd av levende koraller og er over 2000 kilometer langt.', source: card('geo-oseania-polar-barrier-reef-hvor'),
    words: /\b(Australia\w*|australsk\w*|aborigin\w*|Great Barrier Reef|Oseania)\b/,
    units: ['geo-oseania-polar', 'bio-livets-mangfold', 'bio-okologi']},
  {id: 'newzealand', name: 'New Zealand', region: 'oseania', countries: ['nzl'], at: [172.4, -42.4], subject: 'samfunn',
    why: 'Kvinner fikk stemmerett i New Zealand alt i 1893.', source: snl('New_Zealand'),
    words: /\b(New Zealand\w*|maori\w*|Polynesia|polynes\w*|Oseania)\b/,
    units: ['geo-oseania-polar', 'sam-demokrati-rettigheter', 'sam-valg-partier']},
  {id: 'stillehavet', name: 'Øyene i Stillehavet', short: 'Stillehavsøyene', region: 'oseania', countries: ['png', 'slb', 'vut', 'ncl', 'fji'], at: [146.4, -6.6], subject: 'sprak',
    why: 'I Papua Ny-Guinea snakkes det rundt 840 språk.', source: snl('Papua_Ny-Guinea'),
    words: /\b(Papua\w*|Fiji|Stillehavet|Polynesia\w*|polynes\w*|Melanesia|Mikronesia|Marianegropen|Oseania)\b/,
    units: ['geo-oseania-polar', 'spr-sprakfamilier', 'spr-samisk-og-truede-sprak']}
].map(land => ({...land, words: everyLetter(land.words)}));

// Lands that share a border on the map. The list follows the borders in the knowledge package, which are worked out from
// the same map, and a test compares the two. French Guiana is counted with its neighbours in South America.
const BORDERS = `
  ostafrika–sorafrika, ostafrika–sentralafrika, sentralafrika–sorafrika, maghreb–sahel, canada–usa, mexico–usa, kina–sentralasia, kina–russland,
  russland–sentralasia, pakistan–sentralasia, indonesia–stillehavet, argentina–brasil, andes–argentina, horn–sentralafrika, horn–ostafrika,
  horn–sahel, horn–maghreb, egypt–maghreb, egypt–horn, sahel–sentralafrika, osteuropa–russland, norden–osteuropa, norden–russland, norden–norge,
  norge–russland, japan–russland, kina–mongolia, mongolia–russland, mellomeuropa–norden, mellomeuropa–russland, andes–brasil, brasil–colombia,
  andes–colombia, colombia–mexico, frankrike–mellomeuropa, frankrike–italia, frankrike–iberia, sahel–vestafrika, sentralafrika–vestafrika,
  egypt–levanten, arabia–levanten, levanten–tyrkia, iran–levanten, indokina–indonesia, indokina–kina, japan–kina, india–indokina, india–pakistan,
  india–kina, kina–pakistan, iran–pakistan, iran–sentralasia, iran–tyrkia, sentralasia–tyrkia, mellomeuropa–osteuropa, balkan–mellomeuropa,
  italia–mellomeuropa, balkan–osteuropa, balkan–tyrkia, balkan–italia`;
const pairs = text => text.trim().split(/,\s*/).map(pair => pair.split('–'));
export const LAND_WAYS = pairs(BORDERS);
// Ways over water, each between coasts that face each other or have long been tied together by ships, and where the line on
// the map starts and ends.
export const CROSSINGS = [
  {a: 'norge', b: 'britene', from: [4.8, 60], to: [-1.6, 57.8]},
  {a: 'norden', b: 'canada', from: [-22.6, 65], to: [-39, 65.6]},
  {a: 'britene', b: 'frankrike', from: [-1.4, 50.7], to: [-0.8, 49.4]},
  {a: 'britene', b: 'usa', from: [-5.4, 50.2], to: [-71, 41.6]},
  {a: 'iberia', b: 'maghreb', from: [-4.8, 36.5], to: [-4.4, 35.2]},
  {a: 'italia', b: 'maghreb', from: [12.8, 37.5], to: [10.8, 36.4]},
  {a: 'balkan', b: 'egypt', from: [25.4, 35], to: [28, 31.2]},
  {a: 'arabia', b: 'horn', from: [42.8, 16], to: [39.6, 15.6]},
  {a: 'arabia', b: 'india', from: [59, 21.6], to: [70, 21.4]},
  {a: 'india', b: 'ostafrika', from: [75, 12.4], to: [40, -4]},
  {a: 'vestafrika', b: 'brasil', from: [-13, 8.6], to: [-35.2, -6]},
  {a: 'karibia', b: 'usa', from: [-81.4, 23.1], to: [-81, 25.3]},
  {a: 'karibia', b: 'mexico', from: [-84.6, 22], to: [-87.2, 20.8]},
  {a: 'karibia', b: 'colombia', from: [-71.6, 17.8], to: [-72.6, 12]},
  {a: 'russland', b: 'usa', from: [-171, 66], to: [-167, 65.6]},
  {a: 'indonesia', b: 'australia', from: [125, -9.2], to: [130, -12.6]},
  {a: 'australia', b: 'stillehavet', from: [142.6, -11], to: [142.8, -9.1]},
  {a: 'australia', b: 'newzealand', from: [150.6, -36], to: [172, -41]},
  {a: 'newzealand', b: 'stillehavet', from: [174, -35.6], to: [177.4, -18.6]}
];
const next = new Map(LANDS.map(land => [land.id, []]));
for (const [a, b] of [...LAND_WAYS, ...CROSSINGS.map(way => [way.a, way.b])]) { next.get(a).push(b); next.get(b).push(a); }
/** The lands one can go to from here, over land or water. */
export const neighbours = id => next.get(id) || [];
export const bySea = (a, b) => CROSSINGS.some(way => way.a === a && way.b === b || way.a === b && way.b === a);

const byId = new Map(LANDS.map(land => [land.id, land]));
export const landById = id => byId.get(id) || null;
export const regionById = id => REGIONS.find(region => region.id === id) || null;
const inRegion = new Map(REGIONS.map(region => [region.id, LANDS.filter(land => land.region === region.id)]));
export const landsIn = region => inRegion.get(region) || [];
export const shortName = land => land.short || land.name;
/** What a whole region is worth: books every round, and points when the game ends. */
export const regionWorth = region => landsIn(region).length > 4 ? {books: 2, points: 3} : {books: 1, points: 2};
