import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {distance, fold, readQuery, sound, stem} from '../src/lib/leksikon/normalize.js';
import {buildDocuments, GROUPS} from '../src/lib/leksikon/documents.js';
import {addSome, buildIndex, buildSlowly, createIndex, indexSize, marked, rank, search, snippet} from '../src/lib/leksikon/engine.js';
import {articleFor, createLibrary, dateLabel, hasPage, linksOf, pageTitle, topicArticle} from '../src/lib/leksikon/article.js';
import {buildNames, linkText, namesIn} from '../src/lib/leksikon/mentions.js';
import {ALPHABET, kitFor, randomPage} from '../src/lib/leksikon/kit.js';
import {buildDays, onDay} from '../src/lib/leksikon/today.js';
import {ALIASES} from '../src/lib/leksikon/aliases.js';
import {openAnswers} from '../src/lib/leksikon/cards.js';
import {openQuestions, waitingQuestion} from '../src/lib/leksikon/guard.js';
import {backLabel, emptyTrail, goBack, openPage, readTrail, topPage} from '../src/lib/leksikon/place.js';
import * as records from '../src/lib/leksikon/record.js';
import {changeRecord, loadRecord} from '../src/lib/leksikon/store.js';
import {mergeStores} from '../src/lib/safety/merge.js';

const data = JSON.parse(fs.readFileSync(new URL('../public/knowledge/foundation.json', import.meta.url)));
const media = JSON.parse(fs.readFileSync(new URL('../public/knowledge/media.json', import.meta.url)));
const documents = buildDocuments(data), index = buildIndex(documents);
const kit = kitFor(data, media), library = kit.library;
const first = query => rank(index, query).find(result => !result.doc.target)?.doc.title;

test('one word has one spelling: æ, ø and å in every way they are written, and accents', () => {
  for (const [a, ...others] of [['Håkon', 'Haakon', 'hakon', 'HÅKON'], ['Økonomi', 'oekonomi', 'okonomi'], ['Færøyene', 'Faeroeyene', 'faroyene'], ['Zürich', 'zurich'], ['Curaçao', 'curacao'], ['Čáhci', 'cahci']])
    for (const other of others) assert.equal(fold(other), fold(a), `${other} is ${a}`);
  assert.equal(fold('A\u030a'), fold('Å'), 'a letter and its mark typed apart');
});

test('inflected Norwegian forms meet in one root, and short words are left alone', () => {
  assert.equal(new Set(['krig', 'krigen', 'kriger', 'krigene', 'krigens'].map(stem)).size, 1);
  assert.equal(new Set(['konge', 'kongen', 'konger', 'kongene'].map(stem)).size, 1);
  assert.equal(stem('by'), 'by'); assert.equal(stem('1814'), '1814');
});

test('misspelled names sound alike, and edits are counted with a limit', () => {
  assert.equal(sound(fold('Nitzsche')), sound(fold('Nietzsche')));
  assert.equal(sound(fold('Dostoyevskij')), sound(fold('Dostojevskij')));
  assert.equal(distance('einstien', 'einstein', 2), 1, 'two letters swapped are one slip');
  assert.equal(distance('kort', 'langt', 1), 2);
});

test('a query is read as words and years, also before our era', () => {
  assert.deepEqual(readQuery('Hvem var Karl Marx?').words, ['karl', 'marx']);
  assert.deepEqual(readQuery('hva er').words, ['hva', 'er'], 'small words count when there is nothing else');
  for (const text of ['400 f.Kr.', '400 fkr', '400 før Kristus', '400 f. Kr', '400 fvt']) assert.deepEqual(readQuery(text).before, [-400], text);
  assert.deepEqual(readQuery('3 000 f.Kr.').before, [-3000]);
  assert.deepEqual(readQuery('1814').years, [1814]);
  assert.deepEqual(readQuery('   ').words, []);
});

// What people really type, with the page that has to come first.
const EXPECTED = [
  ['Norge', 'Norge'], ['norge', 'Norge'], ['usa', 'USA'], ['Amerika', 'Amerika'], ['de forente stater', 'USA'], ['england', 'Storbritannia'], ['holland', 'Nederland'], ['oslo', 'Oslo'], ['christiania', 'Oslo'], ['roma', 'Roma'], ['bergen', 'Bergen'], ['tromso', 'Tromsø'], ['more og romsdal', 'Møre og Romsdal'],
  ['vikingtiden', 'Vikingtiden'], ['vikingene', 'Vikingtiden'], ['viking', 'Vikingtiden'], ['svartedauden', 'Høymiddelalderen og Svartedauden'], ['svartedauen', 'Høymiddelalderen og Svartedauden'], ['Haakon Haakonsson', 'Høymiddelalderen og Svartedauden'], ['håkon håkonsson', 'Høymiddelalderen og Svartedauden'],
  ['1814', '1814 og Grunnloven'], ['17. mai', '1814 og Grunnloven'], ['1905', 'Unionen med Sverige og 1905'], ['eidsvoll', 'Eidsvoll'], ['grunnloven', '1814 og Grunnloven'], ['andre verdenskrig', 'Andre verdenskrig'], ['2. verdenskrig', 'Andre verdenskrig'], ['1. verdenskrig', 'Første verdenskrig'], ['første verdenskrigen', 'Første verdenskrig'],
  ['kald krig', 'Den kalde krigen'], ['kalde krigen', 'Den kalde krigen'], ['holocaust', 'Holocaust'], ['berlinmuren', 'Murens fall og Sovjetunionens oppløsning'], ['fransk revolusjon', 'Opplysningstiden og revolusjonene'], ['den franske revolusjonen', 'Opplysningstiden og revolusjonene'], ['reformasjon', 'Reformasjonen'], ['martin luther', 'Reformasjonen'], ['martin luther king', 'Martin Luther King Jr.'], ['napoleon', 'Opplysningstiden og revolusjonene'], ['muhammed', 'Islam'], ['louis pasteur', 'Bakteriene oppdages'], ['kants', 'Fornuft, erfaring og den moderne filosofien'], ['mozart', 'Wienerklassisismen i dybden'], ['bach', 'Klassisk musikk'], ['leonardo da vinci', 'Renessansen'], ['sokrates', 'Antikkens store tenkere'], ['newton', 'Newton og det mekaniske universet'], ['vulkan', 'Jorda: plater, vulkaner og jordskjelv'], ['cæsar', 'Romerriket'], ['caesar', 'Romerriket'], ['renesansen', 'Renessansen'],
  ['einstein', 'Albert Einstein'], ['einstien', 'Albert Einstein'], ['marie curie', 'Marie Curie'], ['hvem var marie curie', 'Marie Curie'], ['karl marx', 'Karl Marx'], ['karl marks', 'Karl Marx'], ['nietzsche', 'Friedrich Nietzsche'], ['nitzsche', 'Friedrich Nietzsche'], ['dostojevskij', 'Fjodor Dostojevskij'], ['dostoyevsky', 'Fjodor Dostojevskij'],
  ['shakespeare', 'William Shakespeare'], ['shakespear', 'William Shakespeare'], ['ibsen', 'Henrik Ibsen'], ['henrik ibsen', 'Henrik Ibsen'], ['hamsun', 'Knut Hamsun'], ['monet', 'Claude Monet'], ['van gogh', 'Vincent van Gogh'], ['munch', 'Edvard Munch'],
  ['skrik', 'Skrik'], ['et dukkehjem', 'Et dukkehjem'], ['dukkehjem', 'Et dukkehjem'], ['krig og fred', 'Krig og fred'], ['frankenstein', 'Frankenstein'], ['kapitalen', 'Kapitalen'],
  ['økonomi', 'Økonomi'], ['oekonomi', 'Økonomi'], ['okonomi', 'Økonomi'], ['inflasjon', 'Inflasjon, rente og sentralbanken'], ['oljefondet', 'Norsk økonomi og Oljefondet'], ['religion', 'Religion og myter'], ['norrøn mytologi', 'Norrøn mytologi og religion'], ['odin', 'Norrøn mytologi og religion'], ['islam', 'Islam'], ['buddhisme', 'Buddhismen'],
  ['evolusjon', 'Evolusjon'], ['darwin', 'Evolusjon'], ['dna', 'Arv og DNA'], ['fotosyntese', 'Økologi'], ['solsystemet', 'Solsystemet'], ['månelandingen', 'Sputnik til Månen'], ['penicillin', 'penicillin'], ['antibiotika', 'Antibiotika'], ['relativitetsteorien', 'Relativitet og kvanter'],
  ['kildekritikk', 'Kildekritikk'], ['mikrohistorie', 'Mikrohistorie'], ['fredsprisen', 'Nobels fredspris'], ['nynorsk', 'Bokmål, nynorsk og dialekter'], ['alfabet', 'Alfabetet'], ['samene', 'Samisk historie'], ['fn', 'FN og NATO'], ['eu', 'EU og EØS']
];
test('realistic searches find the right page first', () => {
  const wrong = EXPECTED.map(([query, title]) => [query, title, first(query)]).filter(([, title, found]) => found !== title);
  assert.deepEqual(wrong, []);
});

test('a year before our era finds what covers it, and never the year after or a number', () => {
  const found = rank(index, '400 f.Kr.').filter(result => !result.doc.target);
  assert.ok(found.length >= 3);
  for (const {doc} of found) assert.ok(doc.type !== 'topic' || !doc.years || doc.years.from <= -400 && doc.years.to >= -400 || JSON.stringify(doc).includes('400 f.Kr') || JSON.stringify(doc).includes('400 f.Kr'), doc.title);
  assert.ok(rank(index, '1814').some(result => result.covers === undefined && /1814/.test(snippet(result.doc, result.terms))));
});

test('typing one letter at a time never throws and ends on the right page', () => {
  for (const word of ['Reformasjonen', 'Karl Marx', '400 f.Kr.', 'Ærespris', '«)(*+?[', '𝔘', '99999999999999999999']) for (let length = 1; length <= word.length; length++) assert.ok(Array.isArray(rank(index, word.slice(0, length))));
  assert.equal(first('Reformasj'), 'Reformasjonen');
  assert.deepEqual(rank(index, 'xqzwvkjh'), []);
  assert.equal(search(index, 'xqzwvkjh').total, 0);
});

test('the index is small and quick to build, and building it in pieces gives the same', async () => {
  const start = performance.now(); buildIndex(documents); const took = performance.now() - start, size = indexSize(index);
  assert.ok(size.documents > 8000 && size.words < 40000 && size.postings < 300000, JSON.stringify(size));
  assert.ok(took < 2500, `built in ${Math.round(took)} ms`);
  let pauses = 0;
  const slow = await buildSlowly(documents, {slice: 4, pause: async () => { pauses++; }});
  assert.deepEqual(indexSize(slow), size);
  assert.ok(pauses > 1, 'the work was divided');
  assert.equal(await buildSlowly(documents, {slice: 1, pause: async () => {}, cancelled: () => true}), null);
  const half = createIndex(documents); addSome(half, () => true);
  assert.deepEqual(rank(half, 'Norge'), [], 'an unfinished index finds nothing instead of something wrong');
});

test('a search is answered fast enough to follow the typing', () => {
  const start = performance.now();
  for (const [query] of EXPECTED) search(index, query);
  const each = (performance.now() - start) / EXPECTED.length;
  assert.ok(each < 60, `${each.toFixed(1)} ms per search`);
});

test('a question found only by its answer is counted, never shown, until the learner can answer it', () => {
  const card = data.targets.find(target => target.unitId === 'nh-middelalder-svartedauden' && target.answer === 'Skule Bårdsson');
  const shown = result => result.groups.flatMap(group => group.results).map(item => item.doc.target).filter(Boolean);
  const closed = search(index, 'Skule Bårdsson');
  assert.ok(!shown(closed).includes(card.id)); assert.ok(closed.hidden >= 1);
  assert.ok(!JSON.stringify(closed.groups.flatMap(group => group.results.map(item => item.doc))).includes(card.prompt));
  assert.ok(shown(search(index, 'Skule Bårdsson', {open: id => id === card.id})).includes(card.id));
  // Found by its own words the question is shown, without the answer.
  const asked = search(index, 'jarlen som gjorde opprør'), hit = asked.groups.flatMap(group => group.results).find(item => item.doc.target === card.id);
  assert.equal(hit.doc.type, 'question');
  assert.ok(!JSON.stringify(hit.doc).includes('Skule'));
  // The question that is open right now is not found at all.
  const now = search(index, 'jarlen som gjorde opprør', {closed: [card.id], open: () => true});
  assert.ok(!shown(now).includes(card.id));
});

test('no question in the package leaks its answer through a search for it', () => {
  for (const card of data.targets.filter(target => target.cardType === 'text').slice(0, 200)) {
    const found = search(index, card.answer);
    for (const {doc} of found.groups.flatMap(group => group.results)) assert.notEqual(doc.type, 'answer', `${card.id}: ${doc.id}`);
  }
});

test('only collection cards the learner has found are listed', () => {
  assert.ok(!search(index, 'Skrik', {owned: new Set()}).groups.some(group => group.id === 'kort'));
  assert.deepEqual(search(index, 'Skrik', {owned: new Set(['the-scream'])}).groups.find(group => group.id === 'kort').results.map(item => item.doc.id), ['the-scream']);
});

test('the matching words are marked in the text, also inflected and with a year', () => {
  const terms = new Set(rank(index, 'pesten 1349')[0].terms);
  assert.deepEqual(marked('I 1349 kom pesten til Bergen.', terms).filter(piece => piece.hit).map(piece => piece.text), ['1349', 'pesten']);
  assert.equal(marked('I 1349 kom pesten til Bergen.', terms).map(piece => piece.text).join(''), 'I 1349 kom pesten til Bergen.');
  assert.deepEqual(marked('Omkring 753 f.Kr. ble byen grunnlagt.', new Set(['fkr753'])).filter(piece => piece.hit).map(piece => piece.text), ['753 f.Kr.']);
});

test('everything in the package is found in some group, and the other names belong to real pages', () => {
  for (const doc of documents) { assert.ok(GROUPS[doc.group], doc.id); assert.ok(hasPage(library, doc.page), doc.page); }
  for (const id of Object.keys(ALIASES)) assert.ok(library.byId.has(id), `${id} in aliases.js`);
  for (const domain of data.curriculum.domains) assert.equal(first(domain.title), domain.title);
});

test('every topic, entity and subject gives a readable article without broken links', () => {
  assert.equal(library.units.size, data.curriculum.units.length);
  const ids = [...library.byId.keys(), ...[...library.domains.keys()].map(id => `fag:${id}`)], known = new Set(data.sources.map(source => source.url));
  for (const id of ids) {
    const article = articleFor(library, id);
    assert.ok(article?.title, id); assert.ok(article.eyebrow, id); assert.ok(article.lead.map(part => part.text).join('').trim().length > 3, `${id} has an introduction`);
    assert.equal(new Set(article.sections.map(section => section.id)).size, article.sections.length, `${id} has each part once`);
    for (const link of linksOf(article)) assert.ok(hasPage(library, link), `${id} → ${link}`);
    assert.ok(!linksOf(article).includes(id), `${id} does not link to itself`);
    for (const section of article.sections.filter(part => part.type === 'sources' && part.id === 'kilder')) for (const source of section.sources) assert.ok(known.has(source.url), source.url);
    JSON.stringify(article, (key, value) => { if (typeof value === 'string') assert.ok(!/undefined|NaN|\[object/.test(value) && value !== 'null', `${id} ${key}: ${value}`); return value; });
  }
  assert.equal(articleFor(library, 'finnes-ikke'), null);
  assert.equal(articleFor(library, 'fag:finnes-ikke'), null);
});

test('a topic article says exactly what the package says', () => {
  const whole = parts => parts.map(part => part.text).join('');
  for (const unit of data.curriculum.units) {
    const article = topicArticle(library, unit.id), part = type => article.sections.find(section => section.type === type);
    assert.deepEqual(part('text').paragraphs.map(whole), unit.lesson, unit.id);
    assert.deepEqual(part('points').points.map(whole), unit.keyPoints, unit.id);
    const cards = part('cards').groups.flatMap(group => group.cards), timed = article.sections.find(section => section.type === 'timeline')?.cards || [];
    assert.deepEqual([...cards.map(card => card.id), ...timed].sort(), [...unit.cardIds].sort(), `${unit.id} has every question once`);
    for (const card of cards) assert.equal(whole(card.explanation), library.targets.get(card.id).explanation);
    assert.ok(article.sections.at(-1).sources.length, `${unit.id} has sources`);
    const years = article.sections.find(section => section.type === 'timeline')?.items.map(item => item.year) || [];
    assert.deepEqual(years, [...years].sort((a, b) => a - b));
  }
});

test('links are made from names that stand alone, and only the first time', () => {
  const names = buildNames(data), ids = text => namesIn(names, text).map(item => item.id);
  assert.deepEqual(ids('Sør-Sudan og Paris'), ['geo-ssd', library.byId.get('paris').id]);
  assert.deepEqual(ids('Sola skinte over Norgesveien.'), []);
  assert.deepEqual(ids('Norges konge'), ['norway']);
  assert.deepEqual(ids('i reformasjonen'), ['unit:vh-reformasjonen']);
  const parts = linkText(names, 'Norge og Norge.');
  assert.deepEqual(parts, [{text: 'Norge', page: 'norway'}, {text: ' og Norge.'}]);
});

test('dates are written in Norwegian, and only as exact as the register', () => {
  assert.equal(dateLabel('1859-08-04'), '4. august 1859'); assert.equal(dateLabel('1967-00-00'), '1967'); assert.equal(dateLabel(''), ''); assert.equal(dateLabel(null), '');
});

test('A–Å has every page once, under a letter that exists', () => {
  assert.equal(new Set(kit.entries.map(entry => entry.id)).size, library.byId.size);
  for (const entry of kit.entries) assert.ok(ALPHABET.includes(entry.letter), entry.title);
  assert.equal(kit.entries.find(entry => entry.title === 'Knut Hamsun').letter, 'H');
  assert.equal(kit.entries.find(entry => entry.title === 'Østfold').letter, 'Ø');
});

test('a random page exists, is not one just read, and never fails on a strange generator', () => {
  for (const rng of [() => 0, () => .5, () => .999999, () => 1]) assert.ok(hasPage(library, randomPage(library, {rng})));
  const all = [...library.units.keys()].map(id => `unit:${id}`), only = all.pop();
  assert.equal(randomPage(library, {rng: () => 0, avoid: all}), only);
});

test('«på denne dagen» quotes the topics word for word and covers most of the year', () => {
  const days = buildDays(data), texts = new Set();
  for (const unit of data.curriculum.units) for (const text of [...unit.lesson, ...unit.keyPoints]) texts.add(text);
  const all = [...texts].join('\n') + data.entities.map(entity => `${entity.summary}\n${entity.label}`).join('\n');
  assert.ok(days.size > 330, `${days.size} days`);
  for (const rows of days.values()) for (const row of rows) { assert.ok(hasPage(library, row.page)); assert.ok(all.includes(row.text), row.text); }
  const may = onDay(days, new Date(2027, 4, 17));
  assert.equal(may.label, '17. mai'); assert.ok(may.events.some(event => event.year === 1814));
  assert.deepEqual(onDay(new Map(), new Date(2028, 1, 29)), {label: '29. februar', events: [], born: []});
});

test('an answer stands open only when it is known and not due', () => {
  const now = new Date('2026-12-22T12:00:00Z'), evidence = new Map([['a', {correct: true, due: '2027-01-01T00:00:00Z'}], ['b', {correct: true, due: '2026-12-01T00:00:00Z'}], ['c', {correct: false, due: null}], ['d', {correct: true, due: '2027-01-01T00:00:00Z'}]]);
  const reviews = [{targetId: 'reg', correct: true, timestamp: '2026-12-20T00:00:00Z'}, {targetId: 'hint', correct: true, usedHint: true, timestamp: '2026-12-20T00:00:00Z'}];
  const open = openAnswers({evidence, reviews, closed: ['d'], now});
  assert.deepEqual(['a', 'b', 'c', 'd', 'reg', 'hint', 'new'].map(open), [true, false, false, false, true, false, false]);
});

test('an open question asks before anything is looked up, and the notice is the same for every page', () => {
  const session = {status: 'active', sessionId: 's', index: 2}, current = {id: 'core:x', prompt: 'p'};
  assert.deepEqual(openQuestions({session, current}), [{key: 'quiz:s:2', kind: 'quiz', card: 'core:x', locked: false}]);
  assert.deepEqual(openQuestions({session, current, revealed: true}), []);
  assert.deepEqual(openQuestions({session, current, introduction: true}), []);
  assert.deepEqual(openQuestions({session: {...session, status: 'completed'}, current}), []);
  assert.equal(openQuestions({session, current: {id: 'y:recognition', baseId: 'y'}})[0].card, 'y');
  const game = {game: 'g', step: 3, card: {id: 'c'}};
  assert.equal(openQuestions({game})[0].kind, 'spill');
  assert.deepEqual(openQuestions({game: {...game, answered: true}}), []);
  assert.deepEqual(openQuestions({game: {game: 'g', card: null}}), []);
  assert.deepEqual(openQuestions({quizoff: {inGame: true, phase: 'reveal', code: 'A', question: 1}}), []);
  assert.deepEqual(openQuestions(), []);
  // Looking past one question says nothing about another, and a quiz-off is never looked past.
  const both = openQuestions({session, current, game});
  assert.equal(waitingQuestion(both, []).kind, 'quiz');
  assert.equal(waitingQuestion(both, ['quiz:s:2']).kind, 'spill');
  assert.equal(waitingQuestion(both, both.map(question => question.key)), null);
  const live = openQuestions({quizoff: {inGame: true, phase: 'question', code: 'A', question: 1}, session, current});
  assert.equal(waitingQuestion(live, live.map(question => question.key)).kind, 'quizoff');
});

test('pages opened after one another lead back the same way, to the same spot', () => {
  let trail = openPage(emptyTrail(), 'unit:a', {y: 300, from: {view: 'today', tab: '', y: 300, session: true}});
  trail = openPage(trail, 'norway', {y: 900}); trail = openPage(trail, 'norway', {y: 10});
  assert.equal(trail.pages.length, 2, 'the same page twice is not a step');
  assert.equal(backLabel(trail, id => `T ${id}`), 'T unit:a');
  let step = goBack(trail); assert.equal(topPage(step.trail).id, 'unit:a'); assert.equal(step.y, 900);
  assert.equal(backLabel(step.trail, () => ''), 'Økten');
  step = goBack(step.trail); assert.deepEqual(step.trail, emptyTrail()); assert.equal(step.y, 300); assert.equal(step.from.session, true);
  assert.deepEqual(readTrail(JSON.parse(JSON.stringify(trail))), trail);
  for (const bad of [null, 7, {pages: 'x'}, {pages: [null, {id: 4}, {}], from: {view: 'today'}}]) assert.deepEqual(readTrail(bad), emptyTrail());
  let long = emptyTrail(); for (let at = 0; at < 100; at++) long = openPage(long, `p${at}`);
  assert.ok(long.pages.length <= 40);
});

const at = day => new Date(`2026-12-${String(day).padStart(2, '0')}T12:00:00Z`);
test('the reading list, what is read and the searches are kept, limited and can be deleted', () => {
  let record = records.emptyRecord();
  record = records.setSaved(record, 'unit:a', true, at(1)); assert.ok(records.isSaved(record, 'unit:a'));
  assert.equal(records.setSaved(record, 'unit:a', true, at(2)), record, 'nothing changes twice');
  record = records.setSaved(record, 'unit:a', false, at(1)); assert.ok(!records.isSaved(record, 'unit:a'), 'also with a clock that stands still');
  record = records.noteRead(record, 'x', {share: .4, section: 'kart'}, at(1)); record = records.noteRead(record, 'x', {share: 5, done: true}, at(2)); record = records.noteRead(record, 'x', {share: .1}, at(3));
  assert.equal(record.read.length, 1); assert.equal(records.readPlace(record, 'x').share, .1); assert.equal(records.readPlace(record, 'x').done, true, 'once finished stays finished');
  assert.equal(records.clearRead(record, at(1)).read.length, 0);
  for (let count = 0; count < 30; count++) record = records.addSearch(record, `søk ${count}`, at(4));
  assert.equal(record.searches.length, records.LIMITS.searches); assert.equal(record.searches[0].text, 'søk 29');
  record = records.addSearch(record, ' SØK  25 ', at(5)); assert.equal(record.searches.length, records.LIMITS.searches);
  assert.equal(records.addSearch(record, ' x '), record, 'one letter is not a search');
  const removed = records.removeSearch(record, 'søk 29', at(6));
  assert.ok(!JSON.stringify(removed).includes('søk 29'), 'a deleted search leaves no words behind');
  assert.ok(!records.readRecord(JSON.parse(JSON.stringify(removed))).record.searches.some(item => item.text === 'søk 29'));
  assert.equal(records.addSearch(removed, 'søk 29', at(6)).searches[0].text, 'søk 29', 'and can be searched again');
  assert.equal(records.clearSearches(record, at(1)).searches.length, 0);
});

test('a damaged record keeps what can be read, and one from a newer app is never written over', () => {
  for (const bad of [null, undefined, 3, 'x', [], {}, {saved: 'x', read: 5, searches: {}}]) assert.deepEqual(records.readRecord(bad).record, records.emptyRecord());
  const {record} = records.readRecord({version: 1, saved: [null, {id: 'a', at: 'nei'}, {id: 'b', at: at(1).toISOString()}], read: [{id: 'c', at: at(1).toISOString(), share: 'x'}], searches: [{text: '', at: at(1).toISOString()}]});
  assert.deepEqual(record.saved.map(item => item.id), ['b']); assert.equal(record.read[0].share, 0); assert.equal(record.searches.length, 0);
  assert.ok(records.readRecord({version: 99}).locked);
});

test('two phones become one: the later choice counts, and what is deleted stays deleted', () => {
  let mine = records.setSaved(records.setSaved(records.emptyRecord(), 'a', true, at(1)), 'b', true, at(1)), theirs = records.setSaved(records.setSaved(records.emptyRecord(), 'a', true, at(1)), 'c', true, at(2));
  mine = records.setSaved(mine, 'a', false, at(3)); mine = records.noteRead(mine, 'x', {share: .2}, at(5)); theirs = records.noteRead(theirs, 'x', {share: .9, done: true}, at(4));
  mine = records.addSearch(mine, 'ibsen', at(2)); theirs = records.addSearch(records.addSearch(theirs, 'ibsen', at(1)), 'monet', at(1)); mine = records.removeSearch(mine, 'ibsen', at(3));
  const merged = records.mergeRecords(mine, theirs);
  assert.deepEqual(records.readingList(merged).map(item => item.id).sort(), ['b', 'c']);
  assert.deepEqual([merged.read[0].share, merged.read[0].done], [.2, true]);
  assert.deepEqual(merged.searches.map(item => item.text), ['monet']);
  const other = records.mergeRecords(theirs, mine);
  assert.deepEqual(other, merged, 'the order does not matter'); assert.deepEqual(records.mergeRecords(merged, merged), merged);
  assert.equal(records.mergeRecords(records.clearRead(mine, at(9)), theirs).read.length, 0);
  assert.deepEqual(records.mergeRecords(mine, {id: 'leksikon', version: 9, x: 1}), {id: 'leksikon', version: 9, x: 1});
  const stores = mergeStores({settings: [mine]}, {settings: [theirs]});
  assert.deepEqual(stores.settings.find(item => item.id === 'leksikon'), merged);
});

test('the record is changed in one transaction and survives being read back', async () => {
  await import('fake-indexeddb/auto');
  const {openDatabase} = await import('../src/lib/storage.js');
  const db = await openDatabase(`leksikon-${Math.random()}`);
  assert.deepEqual(await loadRecord(db), records.emptyRecord());
  await Promise.all([changeRecord(db, record => records.setSaved(record, 'a', true, at(1))), changeRecord(db, record => records.addSearch(record, 'ibsen', at(1)))]);
  const saved = await loadRecord(db);
  assert.ok(records.isSaved(saved, 'a')); assert.equal(saved.searches.length, 1, 'two changes at once are both kept');
  await assert.rejects(changeRecord(db, () => { throw new Error('nei'); }));
  assert.deepEqual(await loadRecord(db), saved);
  db.close();
});
