import test from 'node:test';
import assert from 'node:assert/strict';
import {readUiState,saveUiState,uiDefaults,UI_FRESH_HOURS} from '../src/lib/ui-state.js';

const memory = () => { const data = new Map(); return {getItem: k => data.has(k) ? data.get(k) : null, setItem: (k, v) => data.set(k, String(v))}; };
const HOUR = 3600e3;
const visit = {...uiDefaults(), view: 'atlas', atlasTab: 'emner', meTab: 'innstillinger', progressTab: 'levels', query: 'Ibsen',
  trail: {pages: [{id: 'unit:nh-1814', y: 40, card: ''}, {id: 'henrik-ibsen', y: 0, card: ''}], from: {view: 'today', tab: '', y: 12, session: false}}, lexicon: {letter: 'I', group: 'person', filter: '', domain: 'norgeshistorie'}, passed: ['quiz:s:1'],
  gameCard: {game: 'ekspedisjonen', step: 4, answered: false, card: {id: 'core:x'}}, quizSetup: true, quiz: {collection: 'world-geography', level: 3, mode: 'map'}, timeline: {zoom: 'nineteenth', domain: 'verdenshistorie', selectedId: 'vh-napoleon'}, scrollY: 640};

test('reopening the app soon after returns to the same place with the same choices', () => {
  const storage = memory();
  saveUiState(storage, visit, 1000);
  assert.deepEqual(readUiState(storage, 1000 + 2 * HOUR), visit);
});

test('after a long break the app opens on I dag but keeps tabs, timeline view and quiz choices', () => {
  const storage = memory();
  saveUiState(storage, visit, 1000);
  const state = readUiState(storage, 1000 + (UI_FRESH_HOURS + 1) * HOUR);
  assert.equal(state.view, 'today');
  assert.deepEqual(state.trail, {pages: [], from: null});
  assert.equal(state.query, '');
  assert.equal(state.quizSetup, false);
  assert.equal(state.scrollY, 0);
  assert.equal(state.timeline.selectedId, '');
  assert.equal(state.atlasTab, 'emner');
  assert.equal(state.meTab, 'innstillinger');
  assert.deepEqual(state.quiz, visit.quiz);
  assert.equal(state.timeline.zoom, 'nineteenth');
  assert.equal(state.timeline.domain, 'verdenshistorie');
});

test('missing, damaged or foreign saved state falls back to the defaults', () => {
  assert.deepEqual(readUiState(memory()), uiDefaults());
  const broken = memory(); broken.setItem('atlas-ui', '{not json');
  assert.deepEqual(readUiState(broken), uiDefaults());
  const odd = memory();
  odd.setItem('atlas-ui', JSON.stringify({at: 1000, view: 'admin', atlasTab: 7, quiz: {level: 99, mode: {}}, timeline: 'x', scrollY: -5, query: {}, quizoff: 'yes'}));
  const state = readUiState(odd, 2000);
  assert.equal(state.view, 'today');
  assert.equal(state.atlasTab, 'tid');
  assert.equal(state.quiz.level, 2);
  assert.equal(state.quiz.mode, 'mixed');
  assert.deepEqual(state.timeline, {zoom: '', domain: '', selectedId: ''});
  assert.equal(state.scrollY, 0);
  assert.equal(state.query, '');
  assert.equal('quizoff' in state, false);
});

test('a clock that moved backwards does not count as a fresh visit', () => {
  const storage = memory();
  saveUiState(storage, visit, 10 * HOUR);
  assert.equal(readUiState(storage, 2 * HOUR).view, 'today');
});

test('a progress view that no longer exists opens the overview instead of an empty page', () => {
  const storage = memory();
  storage.setItem('atlas-ui', JSON.stringify({...visit, progressTab: 'library', at: 1000}));
  assert.equal(readUiState(storage, 2000).progressTab, 'overview');
});

test('the Quiz-off tab is a place to return to, and the flag from before 1.11.0 still finds it', () => {
  const storage = memory();
  saveUiState(storage, {...uiDefaults(), view: 'quizoff'}, 1000);
  assert.equal(readUiState(storage, 1000 + HOUR).view, 'quizoff');
  assert.equal(readUiState(storage, 1000 + (UI_FRESH_HOURS + 1) * HOUR).view, 'today');
  const older = memory();
  older.setItem('atlas-ui', JSON.stringify({...uiDefaults(), view: 'today', quizoff: true, at: 1000}));
  assert.equal(readUiState(older, 1000 + HOUR).view, 'quizoff');
  older.setItem('atlas-ui', JSON.stringify({...uiDefaults(), view: 'atlas', quizoff: true, at: 1000}));
  assert.equal(readUiState(older, 1000 + HOUR).view, 'atlas');
});

test('the place in Samlingen is remembered, checked, and dropped after a long break', () => {
  const storage = new Map(), store = {getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value)};
  const now = Date.now();
  saveUiState(store, {...uiDefaults(), view: 'atlas', atlasTab: 'samlingen', album: {set: 'land-asia', card: 'japan'}}, now);
  assert.deepEqual(readUiState(store, now + 1000).album, {set: 'land-asia', card: 'japan'});
  assert.equal(readUiState(store, now + 1000).atlasTab, 'samlingen');
  assert.deepEqual(readUiState(store, now + UI_FRESH_HOURS * 3600e3 + 1).album, {set: '', card: ''});
  saveUiState(store, {...uiDefaults(), album: 7}, now);
  assert.deepEqual(readUiState(store, now + 1000).album, {set: '', card: ''});
});

test('a topic or a person left open before 1.16.0 opens as a page in the encyclopedia', () => {
  const storage = memory();
  storage.setItem('atlas-ui', JSON.stringify({at: 1000, view: 'atlas', selectedUnit: 'nh-1814'}));
  assert.deepEqual(readUiState(storage, 2000).trail.pages, [{id: 'unit:nh-1814', y: 0, card: ''}]);
  storage.setItem('atlas-ui', JSON.stringify({at: 1000, view: 'atlas', selectedUnit: 'nh-1814', detailId: 'norway', gameCard: 'x', lexicon: 4}));
  const state = readUiState(storage, 2000);
  assert.deepEqual(state.trail.pages.map(page => page.id), ['norway']);
  assert.equal(state.gameCard, null);
  assert.equal(state.lexicon.letter, 'A');
});
