// The opponent thinks here, away from the screen.
import {createEngine} from './engine.js';
const engine = createEngine(message => postMessage(message));
onmessage = event => { void engine.handle(event.data); };
