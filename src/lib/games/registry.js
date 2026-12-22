// The games on the Spill tab, in the order they are shown. A new game is one entry here, its ID in ids.js and a folder
// of its own. Only games that can be played are listed.
//   title, line   what the start page says
//   motif         the drawing beside it, one of those in Motif.svelte
//   minutes       roughly how long one game takes
//   load()        the component, fetched when the game is opened
//   resume(run)   one line about a game in progress, for «Fortsett». Uses only what the run itself carries.
export const GAMES = [
  {
    id: 'ekspedisjonen',
    title: 'Ekspedisjonen',
    line: 'Velg en reise og finn veien fram. Svarene holder deg i gang, og det du bommer på, møter du igjen.',
    motif: 'path',
    minutes: '10–15 minutter',
    load: () => import('../expedition/Expedition.svelte'),
    resume: run => typeof run?.resume === 'string' && run.resume ? run.resume : 'Du er på reise'
  },
  {
    id: 'erobringen',
    title: 'Erobringen',
    line: 'Et strategispill på verdenskartet. Åpne biblioteker i land etter land, og hold på dem mot tre andre.',
    motif: 'globe',
    minutes: '10–20 minutter',
    load: () => import('../erobringen/Erobringen.svelte'),
    resume: run => typeof run?.resume === 'string' && run.resume ? run.resume : 'Du er midt i et spill'
  },
  {
    id: 'go',
    title: 'Go',
    line: 'Brettspillet med svarte og hvite steiner. Lær det fra bunnen av, og spill mot telefonen på 9×9 eller 13×13.',
    motif: 'stones',
    minutes: '10–30 minutter',
    load: () => import('../go/Go.svelte'),
    resume: run => typeof run?.resume === 'string' && run.resume ? run.resume : 'Du er midt i et parti'
  }
];
export const gameById = id => GAMES.find(game => game.id === id) || null;
