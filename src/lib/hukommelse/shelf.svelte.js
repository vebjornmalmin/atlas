// The record and the analysis on the screen. Every change is written first and shown when it is stored.
import {changeRecord} from './store.js';
import {emptyRecord} from './record.js';
import {analyse} from './analysis.js';
import {createWorkshop} from './exercises.js';

/** `database()` gives the connection that is open right now; the phone can close it while the app is away. */
export function createMemory(database, {onchange = () => {}, onfail = () => {}} = {}) {
  let record = $state.raw(emptyRecord()), ready = $state(false), locked = $state(false), queue = Promise.resolve();
  const run = task => (queue = queue.then(task, task).then(() => true, failure => { onfail(failure); return false; }));
  const change = step => run(async () => { ({record, locked} = await changeRecord(database(), step)); if (!locked) onchange(record); });
  void change(value => value).then(() => { ready = true; });
  let last = null, bench = null;
  const same = (a, b) => a && Object.keys(b).every(key => a[key] === b[key]);
  return {
    get record() { return record; },
    get ready() { return ready; },
    get locked() { return locked; },
    /** Resolves to true once the change is stored, and false when it was not. */
    change,
    /** Worked out once for each set of answers, however many places ask. */
    analysis(input) {
      const now = Math.floor(Date.now() / 60000);
      if (!last || last.now !== now || !same(last.input, input)) last = {input, now, result: analyse({...input, now: new Date()})};
      return last.result;
    },
    workshop(input) { if (!same(bench?.input, input)) bench = {input, value: createWorkshop(input)}; return bench.value; }
  };
}
