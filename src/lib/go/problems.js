// The problems. The learner is always Black and always plays first. Each has exactly one right first move, and the
// tests read every one of them to the end with solver.js: the right move works even when the other side has the better
// ko threats, and every other move fails even when Black has them.
//   goal    «ta»: capture one of the marked white groups. «redd»: keep the marked black group from being captured
//   marks   one stone in each group in question
//   answer  the only right first move
//   moves   how many moves the learner plays before the problem is done; White answers in between
//   free, deep  for problems on an open board: see solver.js
import {position} from './positions.js';
import {BLACK, WHITE, groupsOf} from './rules.js';
import {reach} from './solver.js';

export const TIERS = [
  {id: 1, title: 'Fang og redd', line: 'Atari, fangst og å komme seg unna.'},
  {id: 2, title: 'Grep', line: 'Stige, nett og steiner som ofres.'},
  {id: 3, title: 'Liv og død', line: 'To øyne, og hvordan man hindrer dem.'},
  {id: 4, title: 'Hardt', line: 'Trekk som ser gale ut, og er riktige.'}
];

const LIST = [
  // ---------- 1 ----------
  {id: 'fang', tier: 1, goal: 'ta', marks: 'D5', answer: 'E5', moves: 1, open: 2, draw: '......... ......... ...XX.... ..XOOX... ..XO.OO.. ...X.X.O. ....X..O. ......... .........',
    hint: 'De tre hvite steinene har én frihet igjen.', why: '{E5} var den siste friheten. Hadde Hvit spilt der først, var steinene koblet til gruppen ved siden av.'},
  {id: 'strekk', tier: 1, goal: 'redd', marks: 'E5', answer: 'E4', moves: 1, open: 2, turn: 1, draw: '......... ......... ......... ....O.... ...OXO... ......... ......... ......... .........',
    hint: 'Steinen står i atari. Hvor får den flere friheter?', why: 'Med {E4} har de to steinene tre friheter. Ett trekk er nok til å komme seg ut av atari når det er åpent på den siden.'},
  {id: 'forbind', tier: 1, goal: 'redd', marks: 'B2', answer: 'D2', moves: 1, open: 2, turn: 4, draw: '.OOOX.... OXX.X.... OOO......',
    hint: 'Det står svarte steiner like ved.', why: '{D2} kobler de to steinene til resten. Grupper som henger sammen, deler friheter.'},
  {id: 'mot-steinen', tier: 1, goal: 'redd', marks: 'D2', answer: 'D4', moves: 1, open: 2, draw: '..XOX.... ..OXO.... ..OX.....',
    hint: 'Å strekke seg langs kanten hjelper ikke. Er en av de hvite selv i atari?', why: '{D4} fanger den hvite steinen over, og da har de svarte luft igjen. Å fange en stein som angriper, er ofte bedre enn å flykte.'},
  {id: 'dobbel', tier: 1, goal: 'ta', marks: 'D5 E4', answer: 'E5', moves: 2, open: 2, draw: '......... ......... ......... ...X..... ...O..... ...XOX... ......... ......... .........',
    hint: 'Ett punkt tar en frihet fra begge steinene.', why: '{E5} setter to steiner i atari på én gang. Hvit rekker bare å redde den ene. Det kalles dobbel atari.'},
  {id: 'riktig-side', tier: 1, goal: 'ta', marks: 'C4', answer: 'C3', moves: 2, open: 3, turn: 2, draw: '......... ......... ......... ......... ..XX..... .XO.X.... ......... ......... .........',
    hint: 'Steinen har to friheter. Hvilken vil du la den få bruke?', why: 'Fra {C3} må steinen flykte inn mellom dine egne steiner. Fra den andre siden hadde den kommet ut i det åpne.'},
  {id: 'mot-kanten', tier: 1, goal: 'ta', marks: 'D2', answer: 'E2', moves: 2, open: 2, turn: 5, draw: '......... ......... ......... ......... ......... ......... ...X..... ..XO..O.. .........',
    hint: 'Kanten av brettet tar friheter for deg.', why: 'Driv steiner mot kanten, ikke mot midten. Der finnes det færre friheter, og steinen blir fanget.'},
  // ---------- 2 ----------
  {id: 'stige', tier: 2, goal: 'ta', marks: 'E5', answer: 'F5', moves: 4, open: 2, draw: '......... ......... ......... ....X.... ...XO.... ...X..... ......... ......... .........',
    hint: 'Hold den i atari hele veien, og la den aldri få tre friheter.', why: 'Dette er en stige. Hvit får to friheter for hvert trekk og aldri tre, helt til kanten stopper den. Den som flykter i en stige som virker, mister bare mer.'},
  {id: 'stige-vei', tier: 2, goal: 'ta', marks: 'E5', answer: 'E4', moves: 3, open: 2, draw: '......... ......... ......... ....XX... ...XO.... ...X..... ...O..... ....O.... .........',
    hint: 'Det går en stige i to retninger. I den ene står det hvite steiner i veien.', why: 'De hvite steinene på {D3} og {E2} hjelper den som flykter dit. Fra {E4} går stigen den andre veien, der ingenting er i veien. Se alltid hvor stigen ender før du begynner.'},
  {id: 'nett', tier: 2, goal: 'ta', marks: 'E5', answer: 'F4', moves: 3, open: 3, turn: 3, draw: '......... ......... ......... ....XX... ...XO.... ...X..... ......O.. ......... .........',
    hint: 'En stige går ikke, for en hvit stein står i veien. Kan du sperre uten å sette i atari?', why: '{F4} er et nett. Steinen har fortsatt to friheter, men begge veiene ut er stengt.'},
  {id: 'nett-to', tier: 2, goal: 'ta', marks: 'E5', answer: 'D6', moves: 3, open: 3, turn: 6, draw: '......... ....O.... ......... .....X... ....OOX.. ....XX... ...X...O. ......... .........',
    hint: 'Atari slipper dem ut. Se etter et punkt på skrå foran dem.', why: '{D6} stenger begge utganger på én gang. Et nett er tryggere enn en stige, for det avhenger ikke av resten av brettet.'},
  {id: 'tilbakefangst', tier: 2, goal: 'ta', marks: 'C2', answer: 'E2', moves: 2, draw: '.XXXX.... XXOOOX... XOO..X... XO.OXX...',
    hint: 'Hva skjer hvis du lar Hvit ta én stein?', why: 'Tar Hvit steinen din, står hele gruppen igjen med én frihet, akkurat der steinen din sto. Det kalles tilbakefangst.'},
  {id: 'siste-frihet', tier: 2, goal: 'ta', marks: 'E6', answer: 'E4', moves: 1, open: 3, turn: 2, draw: '......... ......... ...XXX... ..XOOOX.. ..XOXOX.. ...X.OX.. ....XX... ......... .........',
    hint: 'Den svarte steinen i midten er i atari. Hva om den får følge?', why: 'Med {E4} mister Hvit den siste friheten sin. Steinen i midten så fanget ut, men det var de hvite som sto i atari.'},
  {id: 'langs-kanten', tier: 2, goal: 'ta', marks: 'A3', answer: 'E1', moves: 1, turn: 4, draw: 'XXXXXX... OOOOOX... O...OX... OXXX.X...',
    hint: 'De tre svarte steinene inne hos Hvit trenger en vei hjem.', why: '{E1} kobler steinene til veggen utenfor langs kanten. Da er Hvit delt opp innenfra og får aldri to øyne.'},
  // ---------- 3 ----------
  {id: 'tre-ta', tier: 3, goal: 'ta', marks: 'A2', answer: 'B1', moves: 1, draw: 'XXXXX.... OOOOX.... ...OX....',
    hint: 'Hvor måtte Hvit spille for å få to øyne?', why: 'Tre punkter på rad blir to øyne for den som får midten. Når Svart tar {B1}, er det bare plass til ett. Motstanderens beste punkt er ofte ditt eget.'},
  {id: 'tre-lev', tier: 3, goal: 'redd', marks: 'A2', answer: 'B1', moves: 1, turn: 1, draw: 'OOOOO.... XXXXO.... ...XO....',
    hint: 'Del rommet i to.', why: '{B1} gir ett øye på hver side. En gruppe med to øyne kan aldri fanges, for Hvit kan ikke fylle begge på én gang.'},
  {id: 'hjorne', tier: 3, goal: 'ta', marks: 'A3', answer: 'A1', moves: 1, turn: 2, draw: 'XXXX..... OOOX..... .OOX..... ..OX.....',
    hint: 'Tre punkter i en krok har også et midtpunkt.', why: '{A1} er punktet som rører begge de andre. Der ville Hvit fått to øyne, og derfor spiller Svart der.'},
  {id: 'fire-ta', tier: 3, goal: 'ta', marks: 'A3', answer: 'C1', moves: 1, turn: 6, draw: 'XXXXXX... OOOOOX... OO.OOX... O...OX...',
    hint: 'Fire punkter i en T. Ett av dem rører alle de andre.', why: '{C1} rører alle de tre andre punktene. Uten det får ikke Hvit to øyne, uansett hva som skjer etterpå.'},
  {id: 'fire-lev', tier: 3, goal: 'redd', marks: 'A3', answer: 'C1', moves: 1, draw: 'OOOOOO... XXXXXO... XX.XXO... X...XO...',
    hint: 'Samme form som i sted, men nå er det du som skal leve.', why: 'Med {C1} blir det et øye på hver side. Det samme punktet redder gruppen og dreper den, og det er bare et spørsmål om hvem som kommer først.'},
  {id: 'fem', tier: 3, goal: 'ta', marks: 'A3', answer: 'B1', moves: 1, turn: 3, draw: 'XXXXX.... OOOOX.... ..OOX.... ...OX....',
    hint: 'Fem punkter ser romslig ut. Hvilket har flest naboer?', why: 'Selv med fem punkter kan rommet være for tett. {B1} har tre naboer, og uten det punktet blir det bare ett øye.'},
  {id: 'ta-steinen', tier: 3, goal: 'redd', marks: 'A3', answer: 'A1', moves: 1, turn: 5, draw: 'OOOOO.... XXX.O.... .XXXO.... .OX.O....',
    hint: 'Den hvite steinen i hjørnet er i atari.', why: '{A1} fanger steinen, og da er det ett øye der den sto og ett over. Hadde Hvit fått {A1}, var det bare ett igjen.'},
  {id: 'ta-to', tier: 3, goal: 'redd', marks: 'C3', answer: 'B1', moves: 1, turn: 7, draw: 'OOOOO.... .XXXO.... XXOXO.... ..OXO....',
    hint: 'To hvite steiner inne hos deg har én frihet igjen.', why: '{B1} fanger de to steinene. Det gir ett øye der de sto og ett i hjørnet.'},
  // ---------- 4 ----------
  {id: 'ofre-to', tier: 4, goal: 'ta', marks: 'B2', answer: 'B1', moves: 2, draw: 'XXXXX.... OOO.X.... OOOOX.... ..XOX....',
    hint: 'Én stein kan bli til to som ofres.', why: 'Hvit må ta de to steinene. Da er det to punkter igjen, og Svart spiller inn på nytt. To punkter blir aldri mer enn ett øye.'},
  {id: 'ofre-tre', tier: 4, goal: 'ta', marks: 'B3', answer: 'C1', moves: 2, turn: 2, draw: 'XXXXX.... .OOOX.... OO.OX.... XX.OX....',
    hint: 'Gjør offeret større, så det blir igjen en form du kjenner.', why: 'Hvit tar tre steiner og sitter igjen med tre punkter på rad. Da er midten, {B1}, nok til å hindre to øyne.'},
  {id: 'ofre-krok', tier: 4, goal: 'ta', marks: 'A3', answer: 'B1', moves: 2, turn: 1, draw: 'XXXXX.... OOO.X.... XOOOX.... X..OX....',
    hint: 'Hvilken form er igjen når Hvit har tatt steinene dine?', why: 'Hvit tar tre steiner og får tre punkter i en krok. Svart spiller i kroken, {A1}, og gruppen har bare ett øye.'},
  {id: 'falskt', tier: 4, goal: 'ta', marks: 'B2', answer: 'A2', moves: 2, turn: 4, draw: 'XXXXXX... .XOOOX... .OO.OX... XOO.OX...',
    hint: 'Hvit har ett øye til høyre. Hvordan hindrer du et til i hjørnet?', why: 'Tar Hvit steinene, spiller Svart på {A2} igjen. Punktet i hjørnet så ut som et øye, men det var falskt.'},
  {id: 'koble-inn', tier: 4, goal: 'ta', marks: 'B3', answer: 'A2', moves: 1, turn: 6, draw: 'XXXXXX... XOOOOX... .O..OX... XXX.OX...',
    hint: 'Du trenger ikke angripe rommet. Redd det som allerede står der.', why: '{A2} kobler de tre steinene langs kanten til resten. Da kan ikke Hvit ta dem, og rommet som er igjen, er for lite.'},
  {id: 'trang-dor', tier: 4, goal: 'redd', marks: 'B3', answer: 'A3', moves: 1, turn: 3, draw: 'OOOOO.... .XXXO.... OX.XO.... .XXOO....',
    hint: 'Du har ett øye i midten. Den hvite steinen ved kanten vil hjem.', why: '{A3} stenger steinen inne. Den kan ikke reddes, og hjørnet blir det andre øyet ditt.'},
  {id: 'smalt', tier: 4, goal: 'redd', marks: 'A3', answer: 'B1', moves: 1, turn: 5, draw: 'OOOOO.... XXXXO.... X.XXO.... ..OXO....',
    hint: 'Fang steinen på en måte som deler rommet.', why: '{B1} fanger steinen og skiller {C1} fra resten. Da er det to øyne. Alle andre trekk lar Hvit spille der selv.'},
  {id: 'ofre-krok-to', tier: 4, goal: 'ta', marks: 'A3', answer: 'B1', moves: 2, turn: 7, draw: 'XXXXXX... OOOO.X... OXOOOX... X..OOX...',
    hint: 'To løse steiner kan bindes sammen til et offer.', why: '{B1} binder de to steinene sammen. Når Hvit tar alle tre, er kroken igjen, og Svart spiller på {B1} en gang til.'}
];

/** A problem ready to show and to read: the stones, the groups in question and what the solver needs. */
function build(item) {
  const drawn = position(item.draw, {turn: item.turn || 0}), {size, stones} = drawn, attacker = item.goal === 'ta' ? BLACK : WHITE, targets = drawn.points(item.marks);
  const groups = groupsOf(stones, size), seen = new Set(targets);
  // Loose stones of the attacker inside the area may be captured, so the area goes on through them.
  const plain = position(item.draw), rows = item.draw.split(' ').length, wide = item.draw.split(' ')[0].replace(/\.+$/, '').length - 1;
  const wall = new Set(); if (!item.open) for (let i = 0; i < 81; i++) if (plain.stones[i] === attacker && (Math.floor(i / 9) === 9 - rows || i % 9 === wide)) wall.add(i);
  const inside = item.open ? [] : groupsOf(plain.stones, size).filter(g => g.color === attacker && !g.stones.some(p => wall.has(p))).flatMap(g => g.stones).map(p => drawn.at(nameAt(p)));
  return {id: item.id, tier: item.tier, goal: item.goal, moves: item.moves, size, stones, targets, attacker, learner: BLACK, answer: drawn.at(item.answer),
    marked: groups.filter(g => g.stones.some(p => seen.has(p))).flatMap(g => g.stones), hint: drawn.words(item.hint), why: drawn.words(item.why),
    open: Boolean(item.open), free: item.open || 9, deep: item.open === 2 ? 50 : item.open ? 9 : 23,
    area: item.open ? [...stones.keys()] : reach(size, stones, targets, inside)};
}
const nameAt = p => `${'ABCDEFGHJ'[p % 9]}${9 - Math.floor(p / 9)}`;
export const PROBLEMS = LIST.map(build);
export const problemById = id => PROBLEMS.find(problem => problem.id === id) || null;
export const taskOf = problem => problem.goal === 'ta' ? (problem.targets.length > 1 ? 'Svart spiller og fanger en av de merkede steinene' : problem.marked.length > 1 ? 'Svart spiller og fanger de merkede steinene' : 'Svart spiller og fanger den merkede steinen') : problem.marked.length > 1 ? 'Svart spiller og redder de merkede steinene' : 'Svart spiller og redder den merkede steinen';
/** What the learner has solved without help is kept as a best result per problem in the record. */
export const problemKey = id => `oppgave:${id}`;
