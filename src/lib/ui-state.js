// Where the learner was in the app, kept on this device so that closing and reopening returns there.
// Only navigation and choices live here; answers, progress and the active session are stored in
// IndexedDB and the session journal. After a long break the app opens on I dag again, but keeps
// the tabs, timeline view and quiz choices the learner had picked. A quiz-off saved on the phone
// (client.js) reopens its tab on its own, however long the break.
import {emptyTrail, readTrail} from './leksikon/place.js';

const KEY = 'atlas-ui';
export const UI_FRESH_HOURS = 12;
const VIEWS = ['today', 'atlas', 'spill', 'quizoff', 'me'];
const ATLAS_TABS = ['tid', 'kart', 'emner', 'samlingen'];
const ME_TABS = ['fremgang', 'okten', 'innstillinger'];
const PROGRESS_TABS = ['overview', 'memory', 'levels', 'topics', 'history'];

export const uiDefaults = () => ({
  view: 'today', atlasTab: 'tid', meTab: 'fremgang', progressTab: 'overview',
  query: '',
  // The encyclopedia: the pages opened one after another, what its lists show, and the open question the learner chose to look past.
  trail: emptyTrail(), lexicon: {letter: 'A', group: '', filter: '', domain: ''}, passed: [], gameCard: null,
  quizSetup: false, quiz: {collection: '', level: 2, mode: 'mixed'},
  timeline: {zoom: '', domain: '', selectedId: ''},
  album: {set: '', card: ''},
  // The game that is open on the Spill tab. The game itself is saved with its record in the database.
  game: '',
  // The memory trainer: whether its exercise is on the screen, and the question it left open.
  training: false, trainingCard: null,
  // Lytt og gå (lib/lytt): the screen that is open over the app, and the question of a round that has not been answered yet.
  listen: {mode: '', ids: [], card: ''},
  scrollY: 0
});

const text = (value, max = 200) => typeof value === 'string' ? value.slice(0, max) : '';
const oneOf = (value, allowed, fallback) => allowed.includes(value) ? value : fallback;

/** The saved state, checked field by field so a damaged or older entry can't break the app. */
export function readUiState(storage, now = Date.now()) {
  const state = uiDefaults();
  let saved;
  try { saved = JSON.parse(storage.getItem(KEY)); } catch { saved = null; }
  if (!saved || typeof saved !== 'object') return state;
  // Before 1.11.0 quiz-off was a screen on I dag, remembered with a flag of its own.
  state.view = saved.quizoff === true && saved.view === 'today' ? 'quizoff' : oneOf(saved.view, VIEWS, state.view);
  state.atlasTab = oneOf(saved.atlasTab, ATLAS_TABS, state.atlasTab);
  state.meTab = oneOf(saved.meTab, ME_TABS, state.meTab);
  state.progressTab = oneOf(saved.progressTab, PROGRESS_TABS, state.progressTab);
  state.query = text(saved.query);
  // Before 1.16.0 one topic or one entity could be open.
  const older = text(saved.detailId, 200) || (text(saved.selectedUnit, 120) && `unit:${text(saved.selectedUnit, 120)}`);
  state.trail = readTrail(saved.trail || (older ? {pages: [{id: older}]} : null));
  const lexicon = saved.lexicon || {};
  state.lexicon = {letter: text(lexicon.letter, 2) || 'A', group: text(lexicon.group, 40), filter: text(lexicon.filter, 40), domain: text(lexicon.domain, 80)};
  state.passed = (Array.isArray(saved.passed) ? saved.passed : []).filter(key => typeof key === 'string').slice(-10);
  const card = saved.gameCard;
  state.gameCard = card && typeof card === 'object' && text(card.card?.id, 200) ? {game: text(card.game, 40), step: Number.isFinite(card.step) ? card.step : 0, answered: card.answered === true, card: {id: text(card.card.id, 200)}} : null;
  state.quizSetup = saved.quizSetup === true;
  const quiz = saved.quiz || {};
  state.quiz = {collection: text(quiz.collection, 80), level: Number.isInteger(quiz.level) && quiz.level >= 0 && quiz.level <= 5 ? quiz.level : state.quiz.level, mode: text(quiz.mode, 40) || state.quiz.mode};
  const timeline = saved.timeline || {};
  state.timeline = {zoom: text(timeline.zoom, 40), domain: text(timeline.domain, 80), selectedId: text(timeline.selectedId, 120)};
  state.album = {set: text(saved.album?.set, 80), card: text(saved.album?.card, 200)};
  state.game = text(saved.game, 40);
  state.training = saved.training === true;
  const asked = saved.trainingCard;
  state.trainingCard = asked && typeof asked === 'object' && text(asked.key, 120) && text(asked.card?.id, 200) ? {key: text(asked.key, 120), answered: asked.answered === true, card: {id: text(asked.card.id, 200)}} : null;
  const listen = saved.listen || {};
  state.listen = {mode: oneOf(listen.mode, ['home', 'read', 'round'], ''), ids: (Array.isArray(listen.ids) ? listen.ids : []).filter(id => typeof id === 'string').slice(0, 6), card: text(listen.card, 200)};
  state.scrollY = Number.isFinite(saved.scrollY) && saved.scrollY > 0 ? Math.round(saved.scrollY) : 0;
  const fresh = Number.isFinite(saved.at) && now - saved.at >= 0 && now - saved.at < UI_FRESH_HOURS * 3600e3;
  if (!fresh) Object.assign(state, {view: 'today', query: '', trail: emptyTrail(), quizSetup: false, scrollY: 0, album: {set: '', card: ''}, game: '', training: false, listen: {...state.listen, mode: '', ids: []}, timeline: {...state.timeline, selectedId: ''}});
  return state;
}

export function saveUiState(storage, state, now = Date.now()) {
  storage.setItem(KEY, JSON.stringify({...state, at: now}));
}
