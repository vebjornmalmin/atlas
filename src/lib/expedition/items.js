// The things a traveller can carry. `text` is the whole rule and is what the learner reads; engine.js follows it to the
// letter, and tests/expedition.test.mjs checks each one. Each thing is good for a certain way of travelling, and the bag
// holds five, so the question is which ones belong together.
//   price   what it costs at a market      uses   how many times per stage it can be used
//   once    used up when it is used        only   domains the route must have for the thing to turn up
export const BAG = 5;

const HISTORY = ['norgeshistorie', 'verdenshistorie', 'moderne-historie', 'verden-utenfor-europa', 'samfunn', 'ideer', 'okonomi', 'religion'];
const NATURE = ['naturvitenskap', 'biologi', 'medisin', 'teknologi', 'romfart', 'geografi'];
const ARTS = ['kunst-musikk', 'litteratur', 'musikkhistorie', 'sprak'];
export const GROUPS = {historie: HISTORY, natur: NATURE, kunst: ARTS};

export const ITEMS = [
  {id: 'kompass', name: 'Kompass', price: 4, text: 'Du ser hva stoppene rommer tre steder fram, ikke bare på det neste.'},
  {id: 'kart', name: 'Gammelt kart', price: 5, uses: 3, text: 'Fjern ett galt alternativ fra et spørsmål. Tre ganger på hver etappe.'},
  {id: 'notisbok', name: 'Notisbok', price: 6, text: 'Når du klarer et kort som kommer igjen, får du 1 proviant og 2 mynter ekstra.'},
  {id: 'bokmerke', name: 'Bokmerke', price: 4, text: 'Kort du bommer på, kommer igjen allerede på neste spørsmål, og koster ingenting hvis du bommer på nytt.'},
  {id: 'lykt', name: 'Lykt', price: 5, text: 'Det første hintet på hvert spørsmål er gratis: du får mynter og gjenstander som om du svarte uten hjelp.'},
  {id: 'fjaerpenn', name: 'Fjærpenn', price: 5, text: 'Du får oftere spørsmål der du skriver svaret, og hvert skrevne svar som er riktig, gir 2 mynter ekstra.'},
  {id: 'regnkappe', name: 'Regnkappe', price: 6, text: 'Det første gale svaret på hver etappe koster 2 proviant mindre.'},
  {id: 'amulett', name: 'Amulett', price: 7, once: true, text: 'Går du tom for proviant, får du 1 og reiser videre. Amuletten sprekker da, og du mister alle myntene. Virker ikke på den siste etappen.'},
  {id: 'vannsekk', name: 'Vannsekk', price: 5, text: 'Du har plass til 3 mer proviant, og får 1 med en gang.'},
  {id: 'telt', name: 'Telt', price: 5, text: 'Når du hviler, får du 2 proviant ekstra.'},
  {id: 'kjele', name: 'Kaffekjele', price: 5, text: 'På et hvilested rekker du to ting i stedet for én.'},
  {id: 'vekt', name: 'Skålvekt', price: 4, text: 'Alt på et marked koster 2 mynter mindre.'},
  {id: 'pung', name: 'Pengepung', price: 5, text: 'Riktige svar gir 1 mynt ekstra.'},
  {id: 'firklover', name: 'Firkløver', price: 4, text: 'Når utfallet av en hendelse er usikkert, går det alltid bra.'},
  {id: 'kronike', name: 'Krønike', price: 5, only: HISTORY, text: 'Et galt svar om historie, samfunn, økonomi, religion eller ideer koster 1 proviant mindre.'},
  {id: 'stjernetavle', name: 'Stjernetavle', price: 5, only: NATURE, text: 'Et galt svar om natur, geografi, medisin, teknikk eller romfart koster 1 proviant mindre.'},
  {id: 'sangbok', name: 'Sangbok', price: 4, only: ARTS, text: 'Et riktig svar om kunst, musikk, litteratur eller språk gir 1 proviant.'},
  {id: 'vandrestav', name: 'Vandrestav', price: 5, text: 'Du kan gå til alle stoppene på neste sted, også dem stien ikke fører til.'},
  {id: 'horn', name: 'Signalhorn', price: 6, text: 'Bommer du for mye hos en vokter, må du betale 4 proviant for å passere, ikke 6.'},
  {id: 'segl', name: 'Vokterens segl', price: 6, text: 'Hvert riktige svar hos en vokter gir 1 proviant.'},
  {id: 'terning', name: 'Terning', price: 4, uses: 1, text: 'Bytt et spørsmål med et annet før du svarer. Én gang på hver etappe.'},
  {id: 'niste', name: 'Nistepakke', price: 5, once: true, text: 'Spis når du vil, også midt i et spørsmål. Gir 4 proviant og er brukt opp.'},
  {id: 'byttevare', name: 'Byttevare', price: 4, text: 'Gjør ingen nytte på veien, men kan selges for 9 mynter på et marked.'},
  {id: 'tromme', name: 'Tromme', price: 5, text: 'Hver gang du har tre riktige på rad, får du 1 proviant.'},
  {id: 'lupe', name: 'Forstørrelsesglass', price: 5, text: 'Et riktig svar på et hardt spørsmål gir 2 mynter ekstra, og du kan velge mellom tre gjenstander.'},
  {id: 'skjold', name: 'Skjold', price: 7, text: 'Et galt svar på et hardt spørsmål eller hos en vokter koster 1 proviant mindre.'}
];
const BY_ID = new Map(ITEMS.map(item => [item.id, item]));
export const itemById = id => BY_ID.get(id) || null;
export const SELL_PRICE = 9;

/** The things that can turn up on a route; a song book is no use where nobody asks about art. */
export const itemsFor = route => ITEMS.filter(item => !item.only || item.only.reduce((sum, domain) => sum + (route.domains[domain] || 0), 0) >= 3);
