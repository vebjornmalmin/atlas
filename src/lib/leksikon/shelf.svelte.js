// The learner's record on the screen. Every change is written first and shown when it is stored.
import {changeRecord, loadRecord} from './store.js';
import {emptyRecord} from './record.js';

/** `database()` gives the connection that is open right now; the phone can close it while the app is away. */
export function createShelf(database, onfail = () => {}) {
  let record = $state.raw(emptyRecord()), ready = $state(false), queue = Promise.resolve();
  const run = task => (queue = queue.then(task, task).catch(failure => { onfail(failure); }));
  void run(async () => { record = await loadRecord(database()); ready = true; });
  return {
    get record() { return record; },
    get ready() { return ready; },
    change: change => run(async () => { record = await changeRecord(database(), change); })
  };
}
