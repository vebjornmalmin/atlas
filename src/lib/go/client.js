// The way from the screen to the worker. Every question has a number, so a late answer to an old question is thrown
// away. A worker that stops answering is replaced once and asked again before the learner is told.
const QUIET = 20;

export class Stopped extends Error {}
export function createClient(makeWorker, {every = (work, ms) => setInterval(work, ms), clear = clearInterval} = {}) {
  let worker = null, number = 0, asked = null;
  function start() {
    worker = makeWorker();
    worker.onmessage = ({data}) => {
      if (!asked || data?.id !== asked.message.id) return;
      asked.quiet = 0;
      if (data.type === 'progress') asked.onprogress?.(data);
      else if (data.type === 'answer') settle('resolve', data);
      else if (data.type === 'failed') settle('reject', new Error(data.reason));
    };
    worker.onerror = event => { event?.preventDefault?.(); again('The worker stopped'); };
    worker.onmessageerror = worker.onerror;
  }
  function settle(how, value) { const done = asked; asked = null; clear(done.watch); done[how](value); }
  function again(reason) {
    try { worker?.terminate(); } catch { /* It is gone already. */ }
    worker = null;
    if (!asked) return;
    if (asked.tries++) { settle('reject', new Error(reason)); return; }
    asked.quiet = 0; send();
  }
  function send() { try { if (!worker) start(); worker.postMessage(asked.message); } catch (failure) { again(String(failure?.message || failure)); } }
  return {
    /** Asks, and drops what was asked before. The seconds are counted while the app is awake, so a break in the background is no failure. */
    ask(question, {onprogress} = {}) {
      if (asked) settle('reject', new Stopped('A new question'));
      return new Promise((resolve, reject) => {
        const mine = asked = {message: {...question, id: ++number}, resolve, reject, onprogress, tries: 0, quiet: 0};
        mine.watch = every(() => { if (asked === mine && ++mine.quiet > QUIET) again('No answer'); }, 1000);
        send();
      });
    },
    stop() { if (!asked) return; settle('reject', new Stopped('Stopped')); try { worker?.postMessage({type: 'stop'}); } catch { worker = null; } },
    close() { if (asked) settle('reject', new Stopped('Closed')); try { worker?.terminate(); } catch { /* It is gone already. */ } worker = null; }
  };
}
