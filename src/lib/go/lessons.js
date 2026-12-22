// The introduction: short lessons where the learner puts down the stones. Each step is one of these:
//   place   put a stone on one of `answer`, or anywhere at all with `anywhere`
//   mark    tap every point in `answer`
//   choose  pick the right number or sentence among `options`; `right` is its place in the list
//   pass    say pass
// `claim` says what the right move does. The tests check that every answer does it, and that no other move does.
import {position} from './positions.js';

const EMPTY_BOARD = '.........';
const LESSONS_TEXT = [
  {id: 'brettet', title: 'Brettet', line: 'Steiner på linjene, én om gangen', steps: [
    {type: 'place', draw: EMPTY_BOARD, anywhere: true, text: 'Go spilles på krysningspunktene, ikke i rutene. Svart begynner, og så setter man én stein hver. Trykk på brettet, dra til steinen ligger der du vil, og sett den.', after: 'En stein som er satt, flyttes aldri. Den blir liggende til den eventuelt blir fanget.'},
    {type: 'place', draw: '...X..... ......... ......... ......... ......... .........', answer: 'C3', text: 'Punktene har navn, med bokstaver bortover og tall oppover. Bokstaven I er hoppet over. Sett en stein på C3.', after: 'C3 er bortover til C og opp til 3. Du kan også skrive punktet under Meny når du spiller.', miss: 'Det var {her}. Finn C nederst, og gå opp til 3.'},
    {type: 'choose', draw: '......... ......... ..X...... ......... ....X.... ..O...O.. ......... .........', options: ['Å ha størst del av brettet', 'Å fange flest steiner', 'Å få fem på rad'], right: 0, text: 'Hva tror du det gjelder å få til?', after: 'Den som har størst del av brettet når partiet er slutt, vinner. Å fange steiner er ett av midlene.'}
  ]},
  {id: 'friheter', title: 'Friheter', line: 'De tomme punktene ved siden av', steps: [
    {type: 'mark', draw: '....X.... ......... ......... ......... .........', answer: 'E6 D5 F5 E4', claim: {libertiesOf: 'E5'}, text: 'De tomme punktene rett ved siden av en stein kalles friheter. Trykk på alle frihetene til steinen.', after: 'Fire friheter. På skrå teller ikke, for det går ingen linje dit.', miss: 'Følg linjene ut fra steinen, ett steg.'},
    {type: 'mark', draw: 'X........', answer: 'A2 B1', claim: {libertiesOf: 'A1'}, text: 'Og en stein i hjørnet?', after: 'Bare to. Steiner i hjørnet og langs kanten er lettere å fange.', miss: 'Følg linjene ut fra steinen, ett steg.'},
    {type: 'mark', draw: '...XX.... ...XO.... ......... ......... .........', answer: 'C5 D6 E6 F5 C4 D3', claim: {libertiesOf: 'D5'}, text: 'Steiner av samme farge som ligger ved siden av hverandre, er én gruppe og deler friheter. Trykk på alle frihetene til den svarte gruppen.', after: 'Seks friheter. Den hvite steinen tar det sjuende punktet.', miss: 'Det må være et tomt punkt rett ved siden av en av de svarte steinene.'}
  ]},
  {id: 'fangst', title: 'Fangst', line: 'Når den siste friheten er borte', steps: [
    {type: 'place', draw: '....X.... ...XO.... ....X.... ......... ......... .........', answer: 'F5', claim: {takes: 1}, text: 'En gruppe uten friheter er fanget og tas av brettet. Den hvite steinen har én igjen. Fang den.', after: 'Steinen er borte, og punktet er ledig igjen.', miss: 'Der står steinen fortsatt trygt. Hvor er den siste friheten?'},
    {type: 'place', draw: '..XX..... .XOO..... ..XX..... ......... ......... .........', answer: 'E5', claim: {takes: 2}, text: 'En hel gruppe fanges på samme måte. Hvor er den siste friheten?', after: 'To steiner på én gang. Grupper lever og dør samlet.', miss: 'Se etter det tomme punktet som rører en av de hvite steinene.'},
    {type: 'place', draw: 'XX....... OOX...... .OX......', answer: 'A1', claim: {takes: 3}, text: 'Man kan ikke sette en stein der den ikke får noen friheter, med ett unntak: når den fanger. Fang de tre hvite.', after: 'A1 hadde ingen friheter, men trekket tok de hvite først. Da er det lov.', miss: 'De hvite har bare ett tomt punkt igjen, inne i hjørnet.'}
  ]},
  {id: 'atari', title: 'Atari', line: 'Én frihet igjen', steps: [
    {type: 'place', draw: '...XO.... ....X.... ......... ......... .........', answer: 'E6 F5', claim: {atari: 'E5'}, text: 'En gruppe med bare én frihet igjen står i atari. Sett den hvite steinen i atari.', after: 'Nå må Hvit gjøre noe, ellers tar du steinen i neste trekk.', miss: 'Etter ditt trekk skal steinen ha nøyaktig én frihet igjen.'},
    {type: 'place', draw: '....O.... ...OXO... ......... ......... ......... .........', answer: 'E4', claim: {saves: 'E5'}, text: 'Nå står din stein i atari. Redd den.', after: 'De to steinene har tre friheter til sammen, og Hvit når dem ikke.', miss: 'Da tar Hvit steinen på E4. Gi den flere friheter.'},
  ]},
  {id: 'forbinde', title: 'Forbinde og kutte', line: 'Samlet er man sterkere', steps: [
    {type: 'place', draw: '..OO..... .OXX.X... ..OO.X... ......... ......... .........', answer: 'E5', claim: {joins: 'D5 F5'}, text: 'De to svarte steinene til venstre har én frihet igjen. Koble dem til vennene sine.', after: 'Nå er alle fem én gruppe, med mange friheter. Hvit kan ikke ta en del av den.', miss: 'Da spiller Hvit på E5 og tar to steiner.'},
    {type: 'place', draw: '..XO..... ..XO..... ..XXOX... ....OX... ......... .........', answer: 'E5', claim: {cuts: 'D5 E4'}, text: 'De to hvite gruppene henger ikke sammen ennå. Kutt dem fra hverandre.', after: 'Nå må Hvit passe på to grupper i stedet for én. Det er ofte slik man får overtaket.', miss: 'Da spiller Hvit på E5, og de er samlet.'}
  ]},
  {id: 'oyne', title: 'Øyne og liv', line: 'Grupper som aldri kan fanges', steps: [
    {type: 'mark', draw: 'OOOOO.... XXXXO.... .X.XO....', answer: 'A1 C1', claim: {eyesOf: 'A2'}, text: 'Et tomt punkt inne i en gruppe kalles et øye. Trykk på de to øynene til den svarte gruppen.', after: 'Hvit kan ikke spille på noen av dem, for steinen ville ikke fått friheter. Å fylle begge samtidig går ikke. Derfor lever en gruppe med to øyne for alltid.', miss: 'Øynene er tomme punkter med svart rundt.'},
    {type: 'place', draw: 'OOOOO.... XXXXO.... ...XO....', answer: 'B1', claim: {lives: 'A2'}, text: 'Her er det tre tomme punkter på rad. Sett steinen som gir to øyne.', after: 'Ett øye på hver side. Gruppen lever, selv om Hvit står rundt hele.', miss: 'Da spiller Hvit på B1, og det blir bare ett øye. Prøv igjen.'},
    {type: 'place', draw: 'XXXXX.... OOOOX.... ...OX....', answer: 'B1', claim: {kills: 'A2'}, text: 'Nå er det Hvit som er innestengt, og din tur. Hindre to øyne.', after: 'Hvit får aldri mer enn ett øye her. Gruppen er død, og du trenger ikke fylle punktene for å ta den. Den telles som din når partiet er slutt.', miss: 'Da tar Hvit B1 og får to øyne.'}
  ]},
  {id: 'ko', title: 'Ko', line: 'Regelen som stopper evige gjentakelser', steps: [
    {type: 'place', draw: '.XO...... XO.O..... .XO...... ......... ......... .........', answer: 'C5', claim: {takes: 1}, text: 'Fang den hvite steinen.', after: 'Nå står din stein i atari, og Hvit kunne tatt den tilbake. Da ville brettet sett ut akkurat som før, og slik kunne det fortsatt i all evighet.', miss: 'Den hvite steinen på B5 har én frihet igjen.'},
    {type: 'choose', draw: '.XO...... X.XO..... .XO...... ......... ......... .........', options: ['Ja, med en gang', 'Ikke før det er spilt et annet sted'], right: 1, text: 'Hvit vil ta tilbake på B5. Er det lov?', after: 'Regelen heter ko: Et trekk kan ikke gi en stilling som har vært på brettet før. Hvit må spille et annet sted først, og da ser brettet annerledes ut.'},
    {type: 'place', draw: '.XO...... X.XO..... .XO...... ......... ......O.. .........', answer: 'B5', claim: {joins: 'A5 C5'}, text: 'Hvit har spilt et annet sted. Avslutt koen, så Hvit ikke kan ta steinen din.', after: 'Når punktet er fylt, er koen over. Man ofrer altså et trekk et annet sted for å vinne en ko.', miss: 'Da kan Hvit ta på B5. Punktet må fylles.'}
  ]},
  {id: 'omrade', title: 'Område', line: 'Det du har grenser rundt', steps: [
    {type: 'place', draw: '...XO.... ...XO.... ...XO.... ...XO.... ...XO.... ...XO.... ...XO.... ...XO.... ....O....', answer: 'D1', claim: {closes: 36}, text: 'Svart har nesten hele venstre side. Tett det siste hullet i grensen.', after: 'Nå er alt til venstre ditt. Steinene inne i et område trenger man ikke sette. De tomme punktene teller likevel.', miss: 'Se nederst, der grensen ennå er åpen.'},
    {type: 'mark', draw: '..XO..... O.XO..... ..XO..... ..XO..... ..XO..O.. ..XO.OXO. ..XO..... ..XO..O.. ..XO.....', answer: 'A8', claim: {dead: true}, text: 'En stein som ikke kan reddes, regnes som død selv om den ikke er fanget ennå. Trykk på den hvite steinen som er død.', after: 'Den står alene inne hos Svart og kan aldri få to øyne. Når partiet er slutt, tas den bort. G4 er like død, inne hos Hvit.', miss: 'Se etter en hvit stein alene på feil side av grensen.'},
    {type: 'choose', draw: '..XO..... ..XO..... ..XO..... ..XO..... ..XO..... ..XO..... ..XO..... ..XO..... ..XO.....', options: ['Svart', 'Hvit'], right: 1, claim: {winner: 'Hvit'}, text: 'Man får ett poeng for hver stein på brettet og ett for hvert tomt punkt man har omringet. Hvem har mest her?', after: 'Svart har 9 steiner og 18 punkter, 27 til sammen. Hvit har 9 og 45, altså 54.'}
  ]},
  {id: 'telling', title: 'Slutten og tellingen', line: 'Når ingen har mer å vinne', steps: [
    {type: 'place', draw: '...XO.... ...XO.... ...XO.... ...XO.... ...X.O... ...XO.... ...XO.... ...XO.... ...XO....', answer: 'E5', claim: {gains: 1}, text: 'Alt er avgjort, bortsett fra ett punkt mellom de to. Ta det.', after: 'Steinen gir ett poeng. Slike punkter spilles til slutt.', miss: 'Der har du allerede poenget. Se etter et tomt punkt som ingen har.'},
    {type: 'pass', draw: '...XO.... ...XO.... ...XO.... ...XO.... ...XXO... ...XO.... ...XO.... ...XO.... ...XO....', text: 'Nå er det ingenting igjen å vinne. Da sier man pass. Når begge passer etter hverandre, er partiet slutt.', after: 'Å passe koster ingenting. Er du usikker på om en gruppe lever, kan du spille videre i stedet, og det koster heller ingenting å spille inne hos deg selv.'},
    {type: 'choose', draw: '...XO.... ...XO.... ...XO.... ...XO.... ...XXO... ...XO.... ...XO.... ...XO.... ...XO....', options: ['Svart', 'Hvit'], right: 1, claim: {winner: 'Hvit'}, text: 'Hvit får 7,5 poeng ekstra fordi Svart begynner. Det kalles komi. Svart har 37 og Hvit 44. Hvem vinner?', after: 'Hvit får 51,5 mot 37. Det halve poenget er der for at det aldri skal bli uavgjort.'}
  ]},
  {id: 'apning', title: 'De første trekkene', line: 'Hjørner, sider og midten', steps: [
    {type: 'choose', draw: 'XXXX..... ...X..... ...X..... ...X.....', options: ['I hjørnet', 'Langs siden', 'Midt på brettet'], right: 0, text: 'Hvor trenger man færrest steiner for å omringe et område?', after: 'I hjørnet gjør to kanter jobben for deg. Langs siden har du én kant, og i midten ingen. Derfor begynner mange partier i hjørnene på store brett.'},
    {type: 'place', draw: EMPTY_BOARD, answer: 'C3 D3 E3 F3 G3 C4 D4 E4 F4 G4 C5 D5 E5 F5 G5 C6 D6 E6 F6 G6 C7 D7 E7 F7 G7', text: 'Sett den første steinen i et parti på 9×9. Hold deg et stykke fra kanten.', after: 'Tredje og fjerde linje og midten er vanlige steder å begynne. Nær kanten får du lite plass, og steinene er lettere å stenge inne.', miss: 'Det er lov, men helt ute ved kanten er det lite å hente så tidlig. Prøv lenger inn.'},
    {type: 'place', draw: '......... ......... ......O.. ......... ......... ......... ..X...... ......... .........', answer: 'G3 C7 F3 C6 G4 D7', text: 'Du har ett hjørne og Hvit et annet. Spill i et av hjørnene som er ledige.', after: 'Først de store, ledige stedene, så kampene. Er du i tvil: Spill der det er god plass til deg, og pass på at gruppene dine kan få to øyne.', miss: 'Det er lov, men to hjørner står tomme. Prøv et av dem, på tredje eller fjerde linje.'}
  ]}
];
export const LESSONS = LESSONS_TEXT.map(lesson => ({...lesson, steps: lesson.steps.map(step => { const drawn = position(step.draw); return {...step, size: drawn.size, stones: drawn.stones, answers: drawn.points(step.answer)}; })}));
export const lessonById = id => LESSONS.find(lesson => lesson.id === id) || null;
export const lessonKey = id => `leksjon:${id}`;
