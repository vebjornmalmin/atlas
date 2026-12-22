import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import 'fake-indexeddb/auto';
import {openDatabase, get} from '../src/lib/storage.js';
import {loadRecord, mergeGames, readRecord, recordId, saveRecord} from '../src/lib/games/record.js';
import {gameChests, readWins} from '../src/lib/games/rewards.js';
import {gameById} from '../src/lib/games/registry.js';
import {openQuestions, waitingQuestion} from '../src/lib/leksikon/guard.js';
import {fold, wordsOf} from '../src/lib/leksikon/normalize.js';
import {checkRiddle, createEvidence} from '../src/lib/gate/check.js';
import {GAME, finish, guess, isOver, keep, mend, opening, openState, readResult, readRun, readView, resumeLine, setView, shareText, show, shown, skip, start, statistics, winKey} from '../src/lib/gate/engine.js';
import {pageFor, sourcesFor} from '../src/lib/gate/facts.js';
import {createGuesses, KINDS} from '../src/lib/gate/guesses.js';
import {createAtlas, direction, kilometres, nearness} from '../src/lib/gate/near.js';
import {CLUES, dateLabel, dayOf, numberFor, riddleIdFor, untilTomorrow} from '../src/lib/gate/schedule.js';
import {gateStatus, statusOf, todayLine} from '../src/lib/gate/status.js';
import {NAMES, RIDDLES, riddleById} from '../src/lib/gate/riddles/index.js';
import {ORDER} from '../src/lib/gate/riddles/order.js';

const data = JSON.parse(readFileSync(new URL('../public/knowledge/foundation.json', import.meta.url)));
const evidence = createEvidence(data), guesses = createGuesses(data, RIDDLES, NAMES), atlas = createAtlas(data);
const answerId = riddle => riddle.page.startsWith('unit:') ? `gate:${riddle.id}` : riddle.page;
const entryOf = name => guesses.entries.find(entry => entry.name === name);
const noon = new Date(2026, 11, 22, 12), today = numberFor(noon);
let base = 0;
const fresh = () => openDatabase(`gate-${base++}`);
const emptied = () => readRecord(null, GAME, readRun).record;

// ---------- The riddles ----------

test('every riddle follows the rules: six clues, facts from the package, no names or years too early, and narrower at the end', () => {
  const wrong = RIDDLES.flatMap(riddle => checkRiddle(riddle, evidence).errors.map(error => `${riddle.id}: ${error}`));
  assert.deepEqual(wrong, []);
});

test('the checker finds a clue that gives the answer away, an early name, an invented year and a clue out of order', () => {
  const good = riddleById.get('skrik'), errors = change => checkRiddle({...good, ...change}, evidence).errors.join('\n');
  const clue = (at, text) => ({clues: good.clues.map((old, i) => i === at ? text : old)});
  assert.equal(errors({}), '');
  assert.match(errors(clue(3, 'Jeg heter det samme som et høyt skrik i naturen.')), /røper navnet/);
  assert.match(errors(clue(0, 'Jeg er laget av Edvard Munch, og jeg er ganske kjent.')), /for tidlig/);
  assert.match(errors(clue(1, 'Jeg ble laget en gang på slutten av året 1893, sier de.')), /for tidlig/);
  assert.match(errors(clue(4, 'Jeg ble malt i 1777 og henger i et museum et sted.')), /1777 står ikke/);
  assert.match(errors(clue(4, 'Jeg ble malt av Rembrandt van Rijn i et rom i Leiden.')), /står ikke i grunnlaget/);
  assert.match(errors({clues: [...good.clues].reverse()}), /for tidlig|smalere/);
  assert.match(errors({years: [1700, 1701]}), /året 1700/);
  assert.match(errors({clues: good.clues.slice(1)}), /5 ledetråder/);
});

test('there is more than a year of riddles, spread over every subject, kind, time and part of the world', () => {
  assert.ok(ORDER.length >= 400, `${ORDER.length}`);
  const domains = data.curriculum.domains.map(domain => domain.id), count = key => RIDDLES.reduce((sums, riddle) => ({...sums, [key(riddle)]: (sums[key(riddle)] || 0) + 1}), {});
  const subjects = count(riddle => riddle.fields[0]), kinds = count(riddle => riddle.kind);
  for (const id of domains) assert.ok(subjects[id] >= 15, `${id}: ${subjects[id] || 0}`);
  for (const kind of Object.keys(KINDS)) assert.ok(kinds[kind] >= 10, `${kind}: ${kinds[kind] || 0}`);
  const placed = RIDDLES.filter(riddle => riddle.place && riddle.place !== 'norway'), regions = new Map();
  for (const riddle of placed) for (const id of atlas.regions(riddle.place)) regions.set(id, (regions.get(id) || 0) + 1);
  for (const [id, least] of [['asia', 30], ['africa', 15], ['americas', 25], ['europe', 90]]) assert.ok((regions.get(id) || 0) >= least, `${id}: ${regions.get(id)}`);
  const years = RIDDLES.filter(riddle => riddle.years).map(riddle => riddle.years[0]);
  for (const [from, to, least] of [[-5000, 499, 35], [500, 1499, 25], [1500, 1799, 35], [1800, 1899, 45], [1900, 2100, 70]]) assert.ok(years.filter(year => year >= from && year <= to).length >= least, `${from}: ${years.filter(year => year >= from && year <= to).length}`);
});

test('the order holds every riddle once, and days beside each other are not alike', () => {
  assert.deepEqual([...ORDER].sort(), RIDDLES.map(riddle => riddle.id).sort());
  assert.equal(new Set(ORDER).size, ORDER.length);
  const row = ORDER.map(id => riddleById.get(id));
  assert.ok(row.filter((riddle, at) => at && riddle.fields[0] === row[at - 1].fields[0]).length <= 3);
  // The same page or the same main name is never asked for twice within the first year.
  assert.equal(new Set(RIDDLES.map(answerId)).size, RIDDLES.length);
  assert.equal(new Set(RIDDLES.map(riddle => `${riddle.kind}:${fold(riddle.name)}`)).size, RIDDLES.length);
});

test('days that have been are never moved: the list only grows at the end', () => {
  // The first 410 places as they were published. A changed fingerprint means that somebody gets another riddle for a day that has passed.
  assert.equal(createHash('sha256').update(ORDER.slice(0, 410).join('\n')).digest('hex'), '9eec51d15f383cb271ce256cd129f5646ad9d3a930d096db13c05ec5a108fb16');
});

test('no answer is about the Holocaust, terror or a prophet speaking', () => {
  for (const riddle of RIDDLES) { assert.ok(!riddle.from.includes('mh-holocaust'), riddle.id); assert.ok(!/^(Jesus|Muhammed|Moses|Gud|Allah|Buddha)$/.test(riddle.name), riddle.id); }
});

test('the other names that can be guessed have a kind, a subject and years that stand in the package', () => {
  const domains = new Set(data.curriculum.domains.map(domain => domain.id));
  for (const item of NAMES) {
    assert.ok(item.name && KINDS[item.kind], item.name);
    assert.ok(item.fields.length && item.fields.every(field => domains.has(field)), item.name);
    const texts = item.from.map(id => evidence.textOf(id));
    assert.ok(texts.every(Boolean), `${item.name}: ${item.from}`);
    for (const year of item.years || []) { const text = texts.join(' '), value = Math.abs(year), century = Math.floor(value / 100) * 100; assert.ok(text.includes(String(value)) || [0, 99].includes(value % 100) && text.includes(String(century)), `${item.name}: ${year}`); }
    if (item.place) assert.ok(atlas.has(item.place), `${item.name}: ${item.place}`);
  }
});

// ---------- The day ----------

test('the date alone decides, whatever the time of day and through summer time', () => {
  assert.equal(numberFor(new Date(2026, 11, 1)), 1);
  assert.equal(numberFor(new Date(2026, 11, 1, 23, 59, 59)), 1);
  assert.equal(numberFor(new Date(2026, 11, 2, 0, 0, 1)), 2);
  assert.equal(numberFor(new Date(2026, 10, 30, 23, 59)), 0);
  let expected = 1;
  for (let at = new Date(2026, 11, 1, 3); at < new Date(2028, 11, 1); at = new Date(at.getFullYear(), at.getMonth(), at.getDate() + 1, 3)) { assert.equal(numberFor(at), expected); const day = dayOf(expected++); assert.deepEqual([day.year, day.month, day.day], [at.getFullYear(), at.getMonth() + 1, at.getDate()]); }
  assert.equal(dateLabel(22, noon), '22. desember');
  assert.equal(dateLabel(32, noon), '1. januar 2027');
  assert.equal(untilTomorrow(new Date(2026, 11, 22, 23, 59, 30)), 30000);
});

test('the same day gives the same riddle, and after the last one the list starts again', () => {
  assert.equal(riddleIdFor(1, ORDER), ORDER[0]);
  assert.equal(riddleIdFor(ORDER.length, ORDER), ORDER.at(-1));
  assert.equal(riddleIdFor(ORDER.length + 1, ORDER), ORDER[0]);
  assert.equal(riddleIdFor(0, ORDER), ''); assert.equal(riddleIdFor(-5, ORDER), '');
  for (const n of [1, 22, 200, 409]) assert.equal(riddleIdFor(n, [...ORDER, 'ny-gate']), riddleIdFor(n, ORDER));
});

test('a riddle can be played, explained and compared also when the package no longer has its pages', () => {
  const bare = {...data, entities: [], relationships: [], curriculum: {domains: [], units: []}, sources: [], targets: []};
  const small = createGuesses(bare, RIDDLES, NAMES), none = createAtlas(bare);
  for (const riddle of RIDDLES) {
    assert.equal(pageFor(riddle, bare), ''); assert.deepEqual(sourcesFor(riddle, bare), []);
    assert.equal(small.read(riddle.name, riddle.kind).entry?.id, answerId(riddle), riddle.id);
  }
  assert.ok(nearness(small.entries[0], small.entries[1], none).length >= 1);
  const munch = riddleById.get('skrik'), without = {...data, entities: data.entities.filter(entity => entity.id !== 'the-scream')};
  assert.equal(pageFor(munch, data), 'the-scream'); assert.equal(pageFor(munch, without), 'unit:kul-norsk-kunst');
});

test('every riddle has a page and sources in the package of today', () => {
  for (const riddle of RIDDLES) { assert.equal(pageFor(riddle, data), riddle.page, riddle.id); const sources = sourcesFor(riddle, data); assert.ok(sources.length && sources.every(source => source.url && source.title), riddle.id); }
});

// ---------- Guessing ----------

test('every answer is understood by its name, by its other names and with a slip in the spelling', () => {
  const missed = [];
  for (const riddle of RIDDLES) {
    const id = answerId(riddle);
    assert.equal(guesses.read(riddle.name, riddle.kind).entry?.id, id, riddle.id);
    assert.equal(guesses.read(riddle.name.toLowerCase(), riddle.kind).entry?.id, id, riddle.id);
    for (const other of riddle.accept) { const read = guesses.read(other, riddle.kind); if (read.entry?.id !== id && !read.options?.some(entry => entry.id === id)) missed.push(`${riddle.id}: ${other} → ${read.entry?.name || JSON.stringify(read.options?.map(entry => entry.name))}`); }
    const letters = [...riddle.name], at = letters.findIndex((letter, i) => i > 2 && /\p{Ll}/u.test(letter));
    if (riddle.name.length >= 8 && at > 0 && !/[ao]e/i.test([...letters.slice(0, at), ...letters.slice(at + 1)].join(''))) { const slip = [...letters.slice(0, at), ...letters.slice(at + 1)].join(''), read = guesses.read(slip, riddle.kind); if (read.entry?.id !== id && !read.options?.some(entry => entry.id === id)) missed.push(`${riddle.id}: ${slip}`); }
  }
  assert.deepEqual(missed, []);
});

test('typing finds the names, and only names of the right kind', () => {
  for (const [typed, kind, name] of [['munch', 'person', 'Edvard Munch'], ['leonardo', 'person', 'Leonardo da Vinci'], ['frankr', 'sted', 'Frankrike'], ['napol', 'person', 'Napoleon Bonaparte'], ['grekenl', 'sted', 'Hellas'], ['sherlok', 'figur', 'Sherlock Holmes'], ['mona', 'verk', 'Mona Lisa']]) {
    const found = guesses.suggest(typed, kind);
    if (typed !== 'grekenl') assert.ok(found.some(entry => entry.name === name), `${typed}: ${found.map(entry => entry.name)}`);
    assert.ok(found.length <= 5 && found.every(entry => entry.kind === kind));
  }
  assert.deepEqual(guesses.suggest('a', 'sted'), []);
  assert.deepEqual(Object.keys(guesses.entries[0]).sort(), ['alt', 'fields', 'id', 'kind', 'name', 'place', 'years']);
});

test('an unclear guess is asked about instead of being counted', () => {
  assert.ok(guesses.read('Roosevelt', 'person').options.length >= 2);
  assert.ok(guesses.read('Armstrong', 'person').options.length >= 2);
  assert.equal(guesses.read('Edvard Munk', 'person').spelled, false);
  assert.equal(guesses.read('Edvard Munch', 'person').spelled, true);
  assert.equal(guesses.read('Frankrike', 'person').other?.name, 'Frankrike');
  assert.deepEqual(guesses.read('qwzxqwzx', 'person'), {});
  assert.deepEqual(guesses.read('   ', 'person'), {});
});

test('a wrong guess tells about subject, time and place', () => {
  const texts = (guessed, answer) => nearness(entryOf(guessed), entryOf(answer), atlas).map(item => `${item.level} ${item.text}`);
  assert.deepEqual(texts('Napoleon Bonaparte', 'Julius Cæsar'), ['2 Samme fag', '0 Svaret er mye tidligere', texts('Napoleon Bonaparte', 'Julius Cæsar')[2]]);
  assert.match(texts('Napoleon Bonaparte', 'Julius Cæsar')[2], /^1 Naboland, mot (øst|sørøst)$/);
  assert.match(texts('Edvard Munch', 'Edvard Grieg').join(), /2 Samme fag.*Samme land/);
  assert.match(texts('Norge', 'Sverige')[1] || '', /Naboland, mot (øst|sørøst)/);
  const oslo = {lat: 59.9, lon: 10.7}, rome = {lat: 41.9, lon: 12.5};
  assert.ok(Math.abs(kilometres(oslo, rome) - 2005) < 30); assert.equal(direction(oslo, rome), 'sør'); assert.equal(direction(rome, oslo), 'nord');
  for (const item of guesses.entries.slice(0, 400)) for (const near of nearness(item, guesses.entries[5], atlas)) assert.ok([0, 1, 2].includes(near.level) && near.text);
});

// ---------- Playing ----------

const munch = {id: 'edvard-munch', name: 'Edvard Munch'}, right = {id: 'x', name: 'Riktig'};
test('a wrong guess and a skipped clue show the next clue, and the sixth ends the riddle', () => {
  let state = start(22, 'skrik', 22, noon);
  assert.equal(shown(state), 1);
  state = guess(state, munch, false, [{key: 'fag', level: 2, text: 'Samme fag'}], noon);
  assert.equal(shown(state), 2); assert.deepEqual(state.guesses[0].clue, 1);
  assert.equal(guess(state, munch, false), state);
  for (let i = 0; i < 4; i++) state = skip(state, noon);
  assert.equal(shown(state), 6); assert.equal(isOver(state), false);
  const lost = skip(state), won = guess(state, right, true);
  assert.ok(isOver(lost) && isOver(won)); assert.equal(skip(lost), lost); assert.equal(guess(won, munch, false), won);
  assert.equal(won.marks, 'gssssr'); assert.equal(won.guesses.length, 1);
});

test('a finished riddle keeps its first result, and only a riddle solved from its own day gives a win', () => {
  const now = noon;
  let record = keep(emptied(), start(today, 'skrik', today, now), now);
  record = finish(record, guess(openState(record, today), right, true, [], now), now);
  assert.equal(record.run, null); assert.equal(readResult(record, today).clues, 1); assert.deepEqual(record.wins.map(win => win.key), [winKey(today)]);
  const again = finish(record, skip(start(today, 'skrik', today, now)), now);
  assert.equal(readResult(again, today).clues, 1); assert.equal(again.wins.length, 1);
  let old = start(3, 'mona-lisa', today, now);
  record = finish(keep(record, old, now), guess(old, right, true, [], now), now);
  assert.equal(readResult(record, 3).clues, 1); assert.equal(readResult(record, 3).own, false); assert.equal(record.wins.length, 1);
  let given = start(4, 'nattverden', 4, now); while (!isOver(given)) given = skip(given, now);
  record = finish(record, given, now);
  assert.equal(readResult(record, 4).clues, 0); assert.equal(record.wins.length, 1);
  assert.deepEqual(statistics(record), {played: 3, solved: 2, spread: [2, 0, 0, 0, 0, 0], average: 1});
});

test('a riddle begun before midnight goes on after it, and still belongs to its day', () => {
  const late = new Date(2026, 11, 22, 23, 58), after = new Date(2026, 11, 23, 0, 4), next = new Date(2026, 11, 23, 8);
  const record = keep(emptied(), start(numberFor(late), 'skrik', numberFor(late), late), late);
  assert.equal(opening(record, after), 22); assert.equal(opening(record, next), 23);
  assert.equal(statusOf(record, next).state, 'new'); assert.deepEqual(statusOf(record, next).open, [22]);
  const done = finish(record, guess(openState(record, 22), right, true, [], after), after);
  assert.equal(done.wins.length, 1); assert.equal(statusOf(done, after).state, 'new');
});

test('a clock that is moved loses nothing and gives nothing extra', async () => {
  const db = await fresh(), ahead = new Date(2027, 0, 5, 12), n = numberFor(ahead);
  let record = keep(emptied(), start(n, 'skrik', n, ahead), ahead);
  record = await saveRecord(db, finish(record, guess(openState(record, n), right, true, [], ahead), ahead), ahead);
  // Back to the right date: the riddle of today waits, and the one played ahead is done when its day comes.
  assert.equal(statusOf(record, noon).state, 'new'); assert.equal(statusOf(record, ahead).state, 'done');
  let own = start(today, 'mona-lisa', today, noon);
  record = await saveRecord(db, finish(record, guess(own, right, true, [], noon), noon), noon);
  assert.equal(gameChests(await readWins(db), noon).length, 1);
  assert.equal(gameChests(await readWins(db), new Date(2026, 11, 23, 9)).length, 2);
  // A phone set to a day before the first riddle.
  assert.equal(statusOf(record, new Date(2020, 0, 1)).state, 'none'); assert.equal(todayLine(statusOf(record, new Date(2020, 0, 1))), null);
  assert.equal(opening(keep(record, start(40, 'a', 40, ahead), ahead), noon), today);
});

test('several riddles can be in progress, and closing the app keeps each of them where it was', async () => {
  const db = await fresh();
  let record = keep(emptied(), skip(start(today, 'skrik', today, noon), noon), noon);
  record = keep(record, guess(start(5, 'mona-lisa', today, noon), munch, false, [{key: 'fag', level: 0, text: 'Et annet fag'}], noon), noon);
  await saveRecord(db, record, noon);
  const loaded = mend((await loadRecord(db, GAME, readRun)).record, id => riddleById.has(id));
  assert.equal(loaded.run.open.length, 2); assert.equal(opening(loaded, noon), 5); assert.equal(opening(show(loaded, today), noon), today); assert.equal(opening(show(loaded, 9), noon), today);
  assert.equal(shown(openState(loaded, today)), 2); assert.equal(openState(loaded, 5).guesses[0].near[0].text, 'Et annet fag');
  const status = await gateStatus(db, noon);
  assert.deepEqual([status.state, status.clues, status.open], ['open', 2, [5, today]]);
  assert.match(todayLine(status).text, /2 av 6/); assert.match(resumeLine(loaded.run, noon), /Gåten i dag · 2 av 6/);
  assert.equal(typeof gameById(GAME).resume(loaded.run), 'string'); assert.equal(gameById(GAME).tally(loaded), '');
  assert.equal((await get(db, 'settings', recordId(GAME))).run.open.length, 2);
});

test('going back from an article leads to the riddle that was on the screen, and the line on I dag to the one for today', () => {
  const kept = new Map(), storage = {getItem: key => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, value)};
  let record = finish(emptied(), guess(start(5, 'mona-lisa', today, noon), right, true, [], noon), noon);
  record = keep(record, start(8, 'skrik', today, noon), noon);
  assert.equal(readView(storage, record, noon), 8);
  setView(storage, 5); assert.equal(readView(storage, record, noon), 5);
  setView(storage, 'today'); assert.equal(readView(storage, record, noon), today);
  for (const bad of [6, 99, -1, 'tull']) { setView(storage, bad); assert.equal(readView(storage, record, noon), 8); }
  assert.equal(readView({getItem() { throw new Error('stengt'); }}, emptied(), noon), today);
});

test('damaged and unknown parts are dropped, and the rest is kept', () => {
  const good = start(7, 'skrik', 7, noon);
  for (const bad of [null, 4, 'x', [], {}, {open: 'x'}, {open: [null, {n: 'x'}, {n: 3}, {n: 3, id: 'a', marks: 'zz'}, {n: 3, id: 'a', marks: 'gggggggg'}]}]) assert.equal(readRun(bad), null);
  const run = readRun({id: 'gate', current: 99, updatedAt: 'tull', open: [good, null, {...good, n: 8, marks: 'gr'}, {...good, n: 9, guesses: [null, {name: 'X', clue: 77}, {name: 'Y', clue: 1, near: [{text: 4}, {key: 'fag', level: 9, text: 'Samme fag'}]}]}]});
  assert.deepEqual(run.open.map(state => state.n), [7, 9]); assert.equal(run.current, 0); assert.deepEqual(run.open[1].guesses.map(item => item.name), ['Y']); assert.equal(run.open[1].guesses[0].near[0].level, 0);
  const {record} = readRecord({id: recordId(GAME), version: 1, run: {...run, open: [...run.open, {...good, n: 10, id: 'finnes-ikke'}]}, best: {7: {rank: 6, id: 'skrik', marks: 'r'}, 8: {rank: 3, marks: 5}, 11: null}}, GAME, readRun);
  const whole = mend(record, id => riddleById.has(id));
  assert.deepEqual(whole.run.open.map(state => state.n), [9]); assert.equal(readResult(whole, 8), null); assert.equal(statistics(whole).played, 1);
  assert.equal(resumeLine(null), 'Du har en åpen gåte');
});

test('two phones become one: every result, every win and the riddles in progress on both', () => {
  let mine = keep(emptied(), start(today, 'skrik', today, noon), noon), theirs = keep(emptied(), skip(start(4, 'mona-lisa', today, noon), noon), new Date(+noon + 60000));
  mine = finish(mine, guess(start(4, 'mona-lisa', today, noon), right, true, [], noon), noon);
  theirs = finish(theirs, guess(start(9, 'nattverden', 9, noon), right, true, [], noon), noon);
  theirs = keep(theirs, skip(start(6, 'guernica', today, noon), noon), new Date(+noon + 90000));
  const merged = mend(readRecord(mergeGames({...mine, version: 1}, {...theirs, version: 1}), GAME, readRun).record);
  assert.deepEqual(merged.run.open.map(state => state.n), [6, today]); assert.ok(readResult(merged, 4)?.clues && readResult(merged, 9)?.clues); assert.equal(merged.wins.length, 1);
});

test('what is shared says how it went and nothing about the answer', () => {
  for (const riddle of RIDDLES.slice(0, 60)) {
    const text = shareText({n: 22, id: riddle.id, marks: 'gsr', clues: 3, guesses: [{name: 'Edvard Munch', clue: 1}]});
    assert.equal(text, 'Dagens gåte 22 i Atlas (22. desember 2026)\nLøst på ledetråd 3 av 6\n🟨⬛🟩');
    assert.ok(!wordsOf(text).some(word => word.length > 3 && wordsOf(riddle.name).includes(word)));
  }
  assert.match(shareText({n: 1, marks: 'gggggs', clues: 0}), /Ikke løst denne gangen\n🟨🟨🟨🟨🟨⬛$/u);
});

// ---------- The encyclopedia ----------

test('the encyclopedia asks before a look-up while a riddle is open, once for each, also when another game was played since', () => {
  const paused = {game: GAME, step: 22, card: {id: 'gate:22'}, answered: false};
  assert.deepEqual(openQuestions({game: paused}).map(question => question.key), ['gate:22']);
  assert.deepEqual(openQuestions({game: paused, riddles: [22]}).map(question => question.key), ['gate:22']);
  assert.deepEqual(openQuestions({game: paused, riddles: []}), []);
  const both = openQuestions({game: {game: 'ekspedisjonen', step: 4, card: {id: 'core:a'}, answered: false}, riddles: [21, 22]});
  assert.deepEqual(both.map(question => question.kind), ['spill', 'gate', 'gate']);
  assert.equal(waitingQuestion(both, [both[0].key, 'gate:21']).key, 'gate:22'); assert.equal(waitingQuestion(both, both.map(question => question.key)), null);
});
