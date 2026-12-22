// The sounds of the games: few, short and soft, made on the spot like the ones of the chests.
import {createPlayer} from '../chests/sound.js';

export const createGameSounds = options => createPlayer(({tone, hiss}) => ({
  step() { for (const delay of [0, .19, .38, .57]) hiss({delay, length: .06, gain: .1, from: 340, q: 1.6}); },
  right() { tone(523.25, {length: .32, gain: .12}); tone(783.99, {delay: .09, length: .5, gain: .1}); },
  wrong() { tone(220, {length: .34, gain: .14, type: 'triangle', to: 174.6}); },
  back() { [392, 523.25, 659.25].forEach((note, i) => tone(note, {delay: i * .08, length: .5, gain: .11})); },
  find() { hiss({length: .12, gain: .12, from: 1500, to: 3200}); [659.25, 880].forEach((note, i) => tone(note, {delay: .05 + i * .09, length: .6, gain: .1})); },
  guardian() { tone(98, {length: 1.4, gain: .26, type: 'triangle'}); tone(146.8, {delay: .05, length: 1.1, gain: .1}); },
  arrive() { [392, 493.88, 587.33, 783.99].forEach((note, i) => tone(note, {delay: i * .13, length: 1.1, gain: .12})); },
  stone() { hiss({length: .035, gain: .34, from: 2300, to: 1500, q: 1.4}); tone(310, {length: .07, gain: .2, type: 'triangle', to: 190}); },
  capture() { hiss({length: .035, gain: .3, from: 2300, to: 1500, q: 1.4}); for (const delay of [.07, .12, .18]) { hiss({delay, length: .03, gain: .2, from: 2900, to: 2100, q: 2}); tone(420, {delay, length: .05, gain: .08, type: 'triangle', to: 300}); } },
  end() { [392, 329.63].forEach((note, i) => tone(note, {delay: i * .2, length: .9, gain: .11})); }
}), options);
