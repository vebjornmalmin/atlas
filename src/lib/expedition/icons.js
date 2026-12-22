// Small drawings for the stops and the traveller, on a 24 × 24 grid with a stroke, like the icons in the tab bar.
export const STOP_KINDS = {
  question: {name: 'Spørsmål', icon: 'M8.6 9a3.5 3.5 0 1 1 5 3.2c-1.1.6-1.6 1.2-1.6 2.3M12 18v.01', text: 'Riktig svar gir 2 mynter.'},
  hard: {name: 'Hardt spørsmål', icon: 'M12 3.5 14.4 9l6 .5-4.6 3.9 1.4 5.8L12 16l-5.2 3.2 1.4-5.8L3.6 9.5l6-.5Z', text: 'Riktig svar gir 4 mynter, og du får velge en gjenstand.'},
  rest: {name: 'Hvilested', icon: 'M4 19 12 5l8 14M12 5v0M9.5 19 12 13l2.5 6M3 19h18', text: 'Hvil og få proviant, eller ta igjen kort du har bommet på.'},
  market: {name: 'Marked', icon: 'M4 9h16l-1.5-4h-13ZM4 9c0 3 4 3 4 0 0 3 4 3 4 0 0 3 4 3 4 0 0 3 4 3 4 0M6 12v7h12v-7', text: 'Bruk mynter på gjenstander og proviant.'},
  find: {name: 'Funn', icon: 'M5 11h14v8H5ZM5 11c0-4 2-5 7-5s7 1 7 5M12 10.5v4', text: 'Velg én av to gjenstander, uten spørsmål.'},
  event: {name: 'Hendelse', icon: 'M12 4v16M12 6h6l2 2-2 2h-6M12 11H7l-2 2 2 2h5', text: 'Noe skjer på veien. Du velger hva du gjør.'},
  guardian: {name: 'Vokter', icon: 'M12 3.5c2.5 1.6 5 2.3 7.5 2.3 0 6.7-2.3 11.2-7.5 14.7-5.2-3.5-7.5-8-7.5-14.7 2.5 0 5-.7 7.5-2.3ZM9 12l2.2 2.2L15 10.3', text: 'Flere spørsmål om ett emne.'},
  unknown: {name: 'Ukjent stopp', icon: 'M8 12h.01M12 12h.01M16 12h.01', text: 'Du ser hva det er når du kommer nærmere.'}
};
/** Filled drawings, 40 × 32, with the foot at the bottom. */
export const TRAVELLERS = {
  camel: 'M6 31V20c-1.5-1-2-3-1.5-5C6 9 9.5 12 11 8.5c1.5-3.5 5-3.5 6 .5 1.5 3 4-1 6-2 2.5-1 4.5 1.5 5 4 1.5 1.5 3 .5 3-2V5.5C31 2 33 1 35.5 1.5c2 .3 3 1.5 3 2.5l-3 1.2c-.5 3 0 7-1.5 10.3-1.2 2.5-3 3.5-5 4V31h-2.5v-9.5h-15V31H9v-8.5L8.5 31Z',
  boat: 'M3 21h34c-1.5 5-4.5 8.5-9 8.5H11C6.5 29.5 4 26 3 21ZM18.5 19V2c7 3 11 9 12 15.5ZM16.5 18.5V6C11 9 8 13.5 7 18.5Z',
  galley: 'M2 19c2 1.5 4 2 7 2h22c3 0 5-2 7-6 .5 7-3 13-9 13H11C6 28 3 25 2 19ZM18 19V4h2v15ZM9 5c6 1.5 14 1.5 21 0 .5 4 .5 7-1 11-6 1-13 1-19 0-1.5-4-1.5-7-1-11Z',
  rocket: 'M20 0c5 4 7 9.5 7 15 0 2.5-.5 5-1 7l5 4v5l-7-3h-8l-7 3v-5l5-4c-.5-2-1-4.5-1-7 0-5.5 2-11 7-15Zm0 9a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z'
};
export const FOOD = 'M4 13c0-4 3.5-7 8-7s8 3 8 7c0 1.5-1 2.5-2 2.5V19H6v-3.5c-1 0-2-1-2-2.5ZM9 9.5v3M12 9v3.5M15 9.5v3';
export const COIN = 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16ZM12 8v8M9.8 10h4.4M9.8 14h4.4';
export const BAG_ICON = 'M6 9h12l1.5 10h-15ZM9 9V7.5a3 3 0 0 1 6 0V9';
