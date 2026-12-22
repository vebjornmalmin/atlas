import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {cardinal, decimal, ordinal, periodWords, roman, yearWords} from '../src/lib/lytt/numbers.js';
import {spoken, spokenAnswer} from '../src/lib/lytt/spoken.js';
import {sentencesOf} from '../src/lib/lytt/sentences.js';
import {findPlace, markOf, scriptFor, sectionStart, topicOf} from '../src/lib/lytt/script.js';
import {minutesFor, partsOf, wordsIn, worthHearing} from '../src/lib/lytt/parts.js';
import {roundSteps, newRound} from '../src/lib/lytt/round.js';
import {worksByEar} from '../src/lib/lytt/questions.js';
import {kitFor} from '../src/lib/leksikon/kit.js';
import {articleFor} from '../src/lib/leksikon/article.js';

const data = JSON.parse(fs.readFileSync(new URL('../public/knowledge/foundation.json', import.meta.url)));
const core = data.targets.filter(target => target.unitId);
const unit = id => data.curriculum.units.find(item => item.id === id);
// Every text Atlas can read aloud from the topics, sentence by sentence.
const written = [...new Set([...data.curriculum.units.flatMap(item => [item.title, item.summary, ...item.lesson, ...item.keyPoints]), ...core.filter(worksByEar).flatMap(target => [target.prompt, String(target.answer), target.explanation || ''])].flatMap(sentencesOf))];
const CLEAN = /^[\p{L}\s.,;:?!'’-]*$/u;

test('whole numbers in words', () => {
  for (const [value, words] of [[0, 'null'], [1, 'en'], [7, 'sju'], [21, 'tjueen'], [40, 'førti'], [99, 'nittini'], [100, 'hundre'], [101, 'hundre og en'], [270, 'to hundre og sytti'], [1000, 'tusen'], [1303, 'tusen tre hundre og tre'],
    [2469, 'to tusen fire hundre og sekstini'], [2300, 'to tusen tre hundre'], [2024, 'to tusen og tjuefire'], [11000, 'elleve tusen'], [300000, 'tre hundre tusen'], [368208, 'tre hundre og sekstiåtte tusen to hundre og åtte'], [1000000, 'en million'], [2500000, 'to millioner fem hundre tusen'], [-18, 'minus atten']]) assert.equal(cardinal(value), words);
  assert.equal(cardinal(1, {neuter: true}), 'ett'); assert.equal(cardinal(21, {neuter: true}), 'tjueett');
});
test('years are said the way people say them', () => {
  for (const [value, words] of [[1814, 'atten fjorten'], [1905, 'nitten hundre og fem'], [1500, 'femten hundre'], [1945, 'nitten førtifem'], [1030, 'ti tretti'], [1066, 'ti sekstiseks'], [1000, 'tusen'], [1006, 'tusen og seks'], [793, 'sju hundre og nittitre'], [2000, 'to tusen'], [2026, 'to tusen og tjueseks'], [3200, 'tre tusen to hundre']]) assert.equal(yearWords(value), words);
});
test('ordinals, decimals, periods and Roman numerals', () => {
  for (const [value, words] of [[1, 'første'], [2, 'andre'], [7, 'sjuende'], [13, 'trettende'], [20, 'tjuende'], [21, 'tjueførste'], [30, 'trettiende'], [31, 'trettiførste'], [76, 'syttisjette']]) assert.equal(ordinal(value), words);
  assert.equal(decimal('53', '5'), 'femtitre komma fem'); assert.equal(decimal('9', '46'), 'ni komma førtiseks'); assert.equal(decimal('0', '04'), 'null komma null fire');
  assert.equal(periodWords(1800, 'tallet'), 'atten hundretallet'); assert.equal(periodWords(1840, 'tallet'), 'atten førtitallet'); assert.equal(periodWords(1960, 'årene'), 'nitten sekstiårene'); assert.equal(periodWords(80, 'årene'), 'åttiårene'); assert.equal(periodWords(400, 'tallet'), 'fire hundretallet');
  assert.deepEqual(['II', 'IV', 'XI', 'XIV', 'MCMXIV', 'IIII', 'ABC', ''].map(roman), [2, 4, 11, 14, 1914, 0, 0, 0]);
});

// Sentences from the pack as they stand, and what the voice is given.
const HEARD = [
  ['Ved Kieltraktaten 14. januar 1814 måtte kong Frederik 6. avstå Norge.', 'Ved Kieltraktaten fjortende januar atten fjorten måtte kong Frederik den sjette avstå Norge.'],
  ['Bronsealderen (omkring 1700–500 f.Kr.) har navn etter bronsen.', 'Bronsealderen, omkring sytten hundre til fem hundre før Kristus, har navn etter bronsen.'],
  ['Jernalderen (omkring 500 f.Kr.–1050) utvant jern.', 'Jernalderen, omkring fem hundre før Kristus til ti femti, utvant jern.'],
  ['Rundt 400 f.Kr.', 'Rundt fire hundre før Kristus.'],
  ['Den virket der helt til 529 e.Kr., da keiseren stengte den.', 'Den virket der helt til fem hundre og tjueni etter Kristus, da keiseren stengte den.'],
  ['I 508/507 f.Kr. ble Athen et demokrati.', 'I fem hundre og åtte eller fem hundre og sju før Kristus ble Athen et demokrati.'],
  ['Han ble drept 15. mars 44 f.Kr.', 'Han ble drept femtende mars førtifire før Kristus.'],
  ['Gotikken (ca. 1140–1500) ga høye kirker.', 'Gotikken, cirka elleve førti til femten hundre, ga høye kirker.'],
  ['Skrevet på 1100- og 1200-tallet.', 'Skrevet på elleve hundretallet og tolv hundretallet.'],
  ['Et av 1900-tallets viktigste verk.', 'Et av nitten hundretallets viktigste verk.'],
  ['I 1970- og 80-årene kom sulten.', 'I nitten syttiårene og åttiårene kom sulten.'],
  ['I folkeavstemningen 13. august stemte 368 208 ja og bare 184 nei.', 'I folkeavstemningen trettende august stemte tre hundre og sekstiåtte tusen to hundre og åtte ja og bare hundre og åttifire nei.'],
  ['Galdhøpiggen (2469 moh.) er høyest.', 'Galdhøpiggen, to tusen fire hundre og sekstini meter over havet, er høyest.'],
  ['Den er 1303 meter på det dypeste.', 'Den er tusen tre hundre og tre meter på det dypeste.'],
  ['Omtrent 1250 eksemplarer ble solgt.', 'Omtrent tusen to hundre og femti eksemplarer ble solgt.'],
  ['Lyset går 300 000 km/s, og lyd 340 m/s.', 'Lyset går tre hundre tusen kilometer i sekundet, og lyd tre hundre og førti meter i sekundet.'],
  ['Den laveste temperaturen er −89,2 °C.', 'Den laveste temperaturen er minus åttini komma to grader celsius.'],
  ['Fra 0° ved ekvator til 66,5° nord.', 'Fra null grader ved ekvator til sekstiseks komma fem grader nord.'],
  ['Mehmet II erobret byen, og Konstantin XI falt.', 'Mehmet den andre erobret byen, og Konstantin den ellevte falt.'],
  ['Kong Leopold 2.s private eiendom.', 'Kong Leopold den andres private eiendom.'],
  ['Den svenske kongen Gustav 2. Adolf falt.', 'Den svenske kongen Gustav den andre Adolf falt.'],
  ['Pogromen 9.–10. november 1938.', 'Pogromen niende til tiende november nitten trettiåtte.'],
  ['Bouvetøya, Peter I Øy og Dronning Maud Land.', 'Bouvetøya, Peter den førstes øy og Dronning Maud Land.'],
  ['Den 14. Dalai Lama flyktet.', 'Den fjortende Dalai Lama flyktet.'],
  ['Edvard I. Moser og J.C. Dahl.', 'Edvard I. Moser og J.C. Dahl.'],
  ['Vann, H₂O, og CO₂ i havet.', 'Vann, H to O, og C O to i havet.'],
  ['Ioner, som ammonium, NH₄⁺.', 'Ioner, som ammonium, N H fire pluss.'],
  ['Masse kan bli til energi: E = mc².', 'Masse kan bli til energi: E er lik m c i andre.'],
  ['Dette er Ohms lov, I = U/R.', 'Dette er Ohms lov, I er lik U delt på R.'],
  ['Effekten er 230 V · 10 A = 2300 W.', 'Effekten er to hundre og tretti volt ganger ti ampere er lik to tusen tre hundre watt.'],
  ['I «Vildanden» (1884) vil Gregers fram med sannheten.', 'I Vildanden, atten åttifire, vil Gregers fram med sannheten.'],
  ['George Orwells «1984» (1949) advarte.', 'George Orwells nitten åttifire, nitten førtini, advarte.'],
  ['John Cage skrev «4\'33» i 1952.', 'John Cage skrev fire minutter og trettitre sekunder i nitten femtito.'],
  ['Forlaget «Garman & Worse» besto.', 'Forlaget Garman og Worse besto.'],
  ['Kopernikus\' bok kom i 1543.', 'Kopernikus bok kom i femten førtitre.'],
  ['I mars 2020 ble covid-19 en pandemi.', 'I mars to tusen og tjue ble covid nitten en pandemi.'],
  ['Blodtypene i AB0-systemet.', 'Blodtypene i A B null-systemet.'],
  ['Gutenbergs 42-linjede bibel.', 'Gutenbergs førtito-linjede bibel.'],
  ['Han ga ordre klokken 04.21.', 'Han ga ordre klokken fire tjueen.'],
  ['Den ene er 1 når alt er likt.', 'Den ene er en når alt er likt.'],
  ['Atlas har 1 land og 21 år.', 'Atlas har ett land og tjueett år.'],
  ['Høyre–venstre-aksen – den viktigste – består.', 'Høyre-venstre-aksen, den viktigste, består.'],
  ['ILO-konvensjon 169 gjelder.', 'I L O-konvensjon hundre og sekstini gjelder.']
];
test('real sentences are said right', () => { for (const [text, words] of HEARD) assert.equal(spoken(text), words, text); });
test('nothing is made of nothing, and normal text is left alone', () => {
  assert.equal(spoken(''), ''); assert.equal(spoken(null), ''); assert.equal(spoken(undefined), '');
  for (const text of ['Hvem var hun?', 'Rock\'n\'roll og jazz i Chang\'an.', 'Vest- og Mellom-Europa.', 'FN, NATO og EØS samarbeider.', 'Nei; ja: kanskje.']) assert.equal(spoken(text), text);
});

test('no digit or sign is left in any text Atlas can read aloud', () => {
  assert.ok(written.length > 10000);
  const wrong = written.filter(text => !CLEAN.test(spoken(text)) || /\s[,.;:?!]|,,|, ,| {2}|^[,.]/.test(spoken(text)));
  assert.deepEqual(wrong.slice(0, 5), []);
});
test('words that are not numbers or signs are never changed', () => {
  // Every word of the text is still there and in the same order; only what stands for something else is written out.
  const plain = written.filter(text => !/[\d=·²°&%/+₂₄()→]|Kr\.|ca\.|moh\.|\b[IVX]{1,4}\b|CRISPR|GULag|ILO|ATP|UV|RCA|IMF|['’–]/.test(text)), words = text => text.match(/\p{L}+/gu) || [];
  assert.ok(plain.length > 6000);
  for (const text of plain) assert.deepEqual(words(spoken(text)), words(text));
});
test('every number in the topics keeps its value', () => {
  // Read back: the words of each plain year are the year. A count is only a count when the text says what it counts.
  const counts = [];
  for (const text of written) for (const match of text.matchAll(/(?<![\d,.–/-])(?<!\d )(1[0-9]\d\d)(?![\d,–/-]|\.\d| \d{3}(?!\d))/g)) if (Number(match[1]) % 100 && !spoken(text).includes(yearWords(match[1]))) counts.push(match[0] + text.slice(match.index + 4, match.index + 16));
  assert.ok(counts.length < 10, counts.join(' | '));
  for (const item of counts) assert.match(item, /^\d{4} (meter|kilometer|eksemplarer)/, item);
});

test('sentences end where they end', () => {
  for (const [text, count] of [['Kong Oscar 2. i 1905 nektet. Så gikk han.', 2], ['I 753 f.Kr. Rundt 509 f.Kr. ble kongen kastet.', 2], ['Kongen Gustav 2. Adolf falt ved Lützen.', 1], ['Etter Håkon 6. Hun valgte selv.', 2], ['Maleren J.C. Dahl og George W. Bush.', 1],
    ['A binder T og C binder G. Utstrukket er det langt.', 2], ['Koker ved 100 °C. Den fjerde er plasma.', 2], ['Gotikken (ca. 1140–1500) ga høye kirker. De er mange.', 2], ['Det var 19. Så ble det 11.', 2], ['Hva? Ja! «Nei.» Så.', 4], ['En sonde, Voyager 1. Andøya er i nord.', 2], ['Den 14. Dalai Lama er i India.', 1], ['', 0]]) assert.equal(sentencesOf(text).length, count, text);
  // Nothing is lost on the way.
  for (const item of data.curriculum.units) for (const text of item.lesson) assert.equal(sentencesOf(text).join(' '), text.replace(/\s+/g, ' ').trim());
  assert.ok(Math.max(...written.map(text => text.length)) < 400, 'every sentence is short enough to be said in one go');
});

test('an answer is a year, a count or a text by what the card asks for', () => {
  assert.equal(spokenAnswer({answer: '1814', answerFormat: 'year'}), 'atten fjorten');
  assert.equal(spokenAnswer({answer: '1814', answerFormat: 'number'}), 'tusen åtte hundre og fjorten');
  assert.equal(spokenAnswer({answer: '2469', answerFormat: 'number', numberUnit: 'moh.'}), 'to tusen fire hundre og sekstini meter over havet');
  assert.equal(spokenAnswer({answer: '9,8', answerFormat: 'number', numberUnit: 'm/s²'}), 'ni komma åtte meter per sekund i andre');
  assert.equal(spokenAnswer({answer: '150', answerFormat: 'number', numberUnit: 'millioner km'}), 'hundre og femti millioner kilometer');
  assert.equal(spokenAnswer({}), '');
});

test('a topic reads the same from I dag as from its article, and leaves out what is folded there', () => {
  const kit = kitFor(data, []);
  for (const item of data.curriculum.units) {
    const own = scriptFor([topicOf(data, item.id)]).map(line => line.text), article = articleFor(kit.library, `unit:${item.id}`);
    assert.deepEqual(own, scriptFor([article]).map(line => line.text), item.id);
    assert.ok(worthHearing(article)); assert.ok(!partsOf(article).some(part => ['fordypning', 'tidslinje', 'bilder', 'kilder'].includes(part.id)));
  }
  assert.equal(topicOf(data, 'finnes-ikke'), null); assert.deepEqual(scriptFor([null]), []); assert.deepEqual(partsOf(null), []);
});
test('every page of the encyclopedia can be read without a stray sign', () => {
  const kit = kitFor(data, []);
  let pages = 0;
  for (const id of kit.library.byId.keys()) {
    const article = articleFor(kit.library, id);
    if (!article || !worthHearing(article)) continue;
    pages++;
    for (const line of scriptFor([article])) assert.match(line.say, CLEAN, `${id}: ${line.text}`);
  }
  assert.ok(pages > 300);
});

test('skipping by section and finding the place again', () => {
  const lines = scriptFor(['nh-1814', 'vh-romerriket'].map(id => topicOf(data, unit(id) ? id : data.curriculum.units[0].id)));
  const second = sectionStart(lines, 0, 1);
  assert.ok(second > 0 && lines[second].kind === 'heading');
  assert.equal(sectionStart(lines, second + 3, -1), second, 'first to the start of this part');
  assert.equal(sectionStart(lines, second, -1), 0, 'then to the one before');
  assert.equal(sectionStart(lines, lines.length - 1, 1), -1);
  const at = second + 2, place = {section: lines[at].section, mark: markOf(lines[at].text)};
  assert.equal(findPlace(lines, place), at);
  // The text has changed since: the section still holds, and after that the beginning.
  assert.equal(findPlace(lines, {...place, mark: 'borte'}), second);
  assert.equal(findPlace(lines, {section: 'x#y', mark: 'borte'}), 0); assert.equal(findPlace(lines, null), 0);
  assert.equal(findPlace([lines[0], {...lines[1], text: 'Ny setning.'}, ...lines.slice(2)], place), at);
});
test('the time it takes is counted from the words', () => {
  assert.equal(minutesFor(10), 1); assert.equal(minutesFor(1450), 10);
  assert.ok(wordsIn(topicOf(data, data.curriculum.units[0].id)) > 100);
});

test('every card that works by ear can be said from question to explanation', () => {
  const byId = new Map(core.map(target => [target.id, target])), ear = core.filter(worksByEar);
  assert.ok(ear.length > 1600);
  assert.equal(new Set(ear.map(target => target.unitId)).size, data.curriculum.units.length, 'every topic has some');
  assert.equal(new Set(ear.map(target => target.domainId)).size, data.curriculum.domains.length, 'every subject has some');
  for (const target of ear) for (const step of roundSteps(newRound({ids: [target.id], at: '2026-12-22T10:00:00.000Z'}), byId)) if (step.say) assert.match(step.say, CLEAN, target.id);
  assert.ok(!ear.some(target => /dette bildet/.test(target.prompt) || target.timeline || target.pairs?.length || target.media));
});
