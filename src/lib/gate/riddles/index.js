// All the riddles, one file per subject, and the other names that can be guessed. Loaded only when the game is opened.
import biologi, {names as n1} from './biologi.js';
import geografi, {names as n2} from './geografi.js';
import ideer, {names as n3} from './ideer.js';
import kunst, {names as n4} from './kunst-musikk.js';
import litteratur, {names as n5} from './litteratur.js';
import medisin, {names as n6} from './medisin.js';
import moderne, {names as n7} from './moderne-historie.js';
import musikk, {names as n8} from './musikkhistorie.js';
import natur, {names as n9} from './naturvitenskap.js';
import norge, {names as n10} from './norgeshistorie.js';
import okonomi, {names as n11} from './okonomi.js';
import religion, {names as n12} from './religion.js';
import romfart, {names as n13} from './romfart.js';
import samfunn, {names as n14} from './samfunn.js';
import sprak, {names as n15} from './sprak.js';
import teknologi, {names as n16} from './teknologi.js';
import utenfor, {names as n17} from './verden-utenfor-europa.js';
import verden, {names as n18} from './verdenshistorie.js';

export const RIDDLES = [biologi, geografi, ideer, kunst, litteratur, medisin, moderne, musikk, natur, norge, okonomi, religion, romfart, samfunn, sprak, teknologi, utenfor, verden].flat();
export const NAMES = [n1, n2, n3, n4, n5, n6, n7, n8, n9, n10, n11, n12, n13, n14, n15, n16, n17, n18].flat();
export const riddleById = new Map(RIDDLES.map(riddle => [riddle.id, riddle]));
