// Where the reader is in the encyclopedia: the pages opened one after another, and where the first one was opened from.
// The trail is kept with the rest of the remembered place, so «Tilbake» works after the app has been closed.
const MAX_TRAIL = 40;
export const LISTS = {'liste:a-aa': 'A–Å', 'liste:leseliste': 'Leseliste', 'liste:lest': 'Lest', 'liste:dagen': 'På denne dagen'};
export const isList = id => Object.hasOwn(LISTS, id);
export const emptyTrail = () => ({pages: [], from: null});

const text = (value, max = 200) => typeof value === 'string' ? value.slice(0, max) : '';
const number = value => Number.isFinite(value) && value > 0 ? Math.round(value) : 0;
const VIEWS = ['today', 'atlas', 'spill', 'quizoff', 'me'];

/** The saved trail, checked part by part. */
export function readTrail(saved) {
  const pages = (Array.isArray(saved?.pages) ? saved.pages : []).map(page => ({id: text(page?.id), y: number(page?.y), card: text(page?.card)})).filter(page => page.id).slice(-MAX_TRAIL);
  const from = saved?.from && VIEWS.includes(saved.from.view) ? {view: saved.from.view, tab: text(saved.from.tab, 40), y: number(saved.from.y), session: saved.from.session === true} : null;
  return {pages, from: pages.length ? from : null};
}

export const topPage = trail => trail?.pages.at(-1) || null;

/** Opens a page. `y` is how far down the page it was opened from had been scrolled. The same page twice is not a step. */
export function openPage(trail, id, {y = 0, from = null, card = ''} = {}) {
  if (topPage(trail)?.id === id) return {...trail, pages: [...trail.pages.slice(0, -1), {...topPage(trail), card}]};
  if (!trail.pages.length) return {pages: [{id, y: 0, card}], from: from ? {...from, y: number(from.y)} : null};
  return {...trail, pages: [...trail.pages.slice(0, -1), {...topPage(trail), y: number(y)}, {id, y: 0, card}].slice(-MAX_TRAIL)};
}
/** One step back: {trail, y}, or {trail, from} when the encyclopedia is left. */
export function goBack(trail, depth = trail.pages.length - 1) {
  if (depth <= 0) return {trail: emptyTrail(), from: trail.from, y: trail.from?.y || 0};
  const pages = trail.pages.slice(0, depth);
  return {trail: {...trail, pages}, y: pages.at(-1).y};
}

/** What the back button says: the name of the page or part of the app it leads to. */
export function backLabel(trail, titleOf) {
  const before = trail.pages.at(-2);
  if (before) return LISTS[before.id] || titleOf(before.id) || 'Tilbake';
  const {view, tab, session} = trail.from || {};
  if (view === 'today') return session ? 'Økten' : 'I dag';
  if (view === 'spill') return 'Spill';
  if (view === 'quizoff') return 'Quiz-off';
  if (view === 'me') return 'Deg';
  return {sok: 'Søket', kart: 'Kart', emner: 'Emner', samlingen: 'Samlingen', tid: 'Tid'}[tab] || 'Atlas';
}
