// A question that is open right now, in a quiz, a game or a quiz-off. Looking something up can give its answer away, so
// the encyclopedia asks first. The notice is the same for every page and every search: one that only came up for the
// right answer would be the worst hint of all.

/**
 * Every question that is open: [{key, kind, card, locked}]. There can be one in a quiz put on pause and another in a
 * paused game. `key` changes with every question, so the choice to look something up anyway holds for one at a time.
 */
export function openQuestions({session = null, current = null, revealed = false, introduction = false, game = null, quizoff = null, training = null, riddles = null, listen = null} = {}) {
  const open = [];
  if (quizoff?.inGame && ['question', 'vote'].includes(quizoff.phase)) open.push({key: `quizoff:${quizoff.code}:${quizoff.question}`, kind: 'quizoff', card: '', locked: true});
  if (session?.status === 'active' && current && !revealed && !introduction) open.push({key: `quiz:${session.sessionId}:${session.index}`, kind: 'quiz', card: current.baseId || current.id, locked: false});
  // Games report the card on the screen as `card`, and `answered` once the answer has been given.
  if (game?.card?.id && !game.answered && game.game !== 'dagens-gate') open.push({key: `spill:${game.game}:${game.card.id}:${game.step ?? ''}`, kind: 'spill', card: game.card.id, locked: false});
  // An exercise in the memory trainer reports its question in the same way.
  if (training?.card?.id && !training.answered) open.push({key: `trening:${training.key}`, kind: 'trening', card: training.card.id, locked: false});
  // A riddle can stay open for days, also while another game is played, so what is saved decides (gate/status.js). The
  // report from the game counts until that is read. Each riddle asks once.
  for (const number of riddles || (game?.game === 'dagens-gate' && game.card && !game.answered ? [game.step] : [])) open.push({key: `gate:${number}`, kind: 'gate', card: '', locked: false});
  // A round by ear, also one that is paused or put away: its card is open until the voice has begun on the answer.
  if (listen?.card?.id && !listen.answered) open.push({key: `lytt:${listen.card.id}`, kind: 'lytt', card: listen.card.id, locked: false});
  return open;
}

/** The first one the learner has not chosen to look past, or null. A quiz-off can never be looked past. */
export const waitingQuestion = (open, passed) => open.find(question => question.locked || !passed.includes(question.key)) || null;

export const GUARD_TEXT = {
  quiz: {title: 'Du har et åpent spørsmål', text: 'Det du slår opp nå, kan røpe svaret.', back: 'Tilbake til spørsmålet'},
  spill: {title: 'Du har et åpent spørsmål i spillet', text: 'Det du slår opp nå, kan røpe svaret.', back: 'Tilbake til spillet'},
  trening: {title: 'Du har et åpent spørsmål i øvingen', text: 'Det du slår opp nå, kan røpe svaret.', back: 'Tilbake til øvingen'},
  gate: {title: 'Du har en åpen gåte', text: 'Det du slår opp nå, kan røpe svaret på Dagens gåte.', back: 'Tilbake til gåten'},
  lytt: {title: 'Du har et åpent spørsmål i Lytt', text: 'Det du slår opp nå, kan røpe svaret.', back: 'Tilbake til runden'},
  quizoff: {title: 'Quiz-off pågår', text: 'Oppslagene åpner igjen når alle har svart.', back: 'Tilbake til Quiz-off'}
};
