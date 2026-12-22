// The topics of the day: what today's session teaches, whether it has begun or not. Cards that are only repeated, and those
// from another subject, are left out, so nothing is read aloud just before it is asked. Small, since I dag loads it.
const TEACHES = ['Unit lesson', 'Unit introduction', 'New knowledge'];
export function todaysUnits({queue = null, units = [], known = () => true} = {}) {
  const own = [...new Set((queue || []).filter(entry => TEACHES.includes(entry.reason)).map(entry => entry.unitId))];
  return (own.length ? own : units).filter(id => id && known(id)).slice(0, 3);
}
