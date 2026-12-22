// Starts that did not get all the way, and the release before this one. Works without the database.
const KEY = 'atlas-start';
export const STARTS_LIMIT = 3;

/** How many starts in a row have failed to finish, this one included. public/start.js counts; a finished start clears it. */
export const startsInRow = (storage = globalThis.localStorage) => { try { const n = Number(storage.getItem(KEY)); return Number.isInteger(n) && n > 0 ? n : 0; } catch { return 0; } };
export const startFinished = (storage = globalThis.localStorage) => { try { storage.removeItem(KEY); } catch { /* Counted again next time, and cleared then. */ } };

/** The next start opens on I dag, in case the place the learner was in is what stops the app. The answer being written is kept. */
export function forgetPlace(storage = globalThis.localStorage) {
  try {
    storage.removeItem('atlas-ui');
    globalThis.history?.replaceState(null, '', '#today');
    const journal = JSON.parse(storage.getItem('atlas-session-journal'));
    if (journal) storage.setItem('atlas-session-journal', JSON.stringify({...journal, screen: false, view: 'today', detailId: ''}));
  } catch { /* Damaged itself: then it is not read either. */ }
}

const ask = async message => {
  const worker = navigator.serviceWorker?.controller || (await navigator.serviceWorker?.getRegistration())?.active;
  if (!worker) return null;
  return new Promise(resolve => {
    const channel = new MessageChannel(), timer = setTimeout(() => resolve(null), 2000);
    channel.port1.onmessage = event => { clearTimeout(timer); resolve(event.data); };
    worker.postMessage(message, [channel.port2]);
  });
};
/** {using: 'latest' | 'previous', previous: whether there is one to go back to}, or null without a service worker. */
export const releaseInfo = () => ask({type: 'RELEASE'}).catch(() => null);
export const useRelease = which => ask({type: 'USE_RELEASE', which}).catch(() => null);

/** Looks for a newer release while the rescue screen is up: a fault in this one may already be mended. */
export async function lookForUpdate() { try { await (await navigator.serviceWorker?.getRegistration())?.update(); } catch { /* No network. */ } }
/** Lets a release that is ready take over, so «Prøv igjen» starts with it. */
export async function takeUpdate() {
  try {
    const waiting = (await navigator.serviceWorker?.getRegistration())?.waiting;
    if (!waiting) return;
    await new Promise(resolve => { setTimeout(resolve, 3000); waiting.addEventListener('statechange', () => { if (waiting.state === 'activated') resolve(); }); waiting.postMessage({type: 'ACTIVATE'}); });
  } catch { /* Then this release is tried again. */ }
}
