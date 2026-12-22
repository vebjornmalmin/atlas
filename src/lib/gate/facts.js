// What is shown after the answer besides the explanation: the page to read more on, and the sources. The riddle itself is
// written in full in the app, so it can be played and explained also when the package no longer has the page.
import {wordsOf} from '../leksikon/normalize.js';

/** The page a riddle leads to: its own, otherwise the first topic it builds on that still exists, or ''. */
export function pageFor(riddle, data) {
  const units = new Set((data?.curriculum?.units || []).map(unit => unit.id)), entities = new Set((data?.entities || []).map(entity => entity.id));
  const there = id => id.startsWith('unit:') ? units.has(id.slice(5)) : entities.has(id);
  if (there(riddle.page)) return riddle.page;
  const unit = riddle.from.find(id => units.has(id));
  return unit ? `unit:${unit}` : riddle.from.find(id => entities.has(id)) || '';
}

/** The sources of the pages the riddle builds on, with those that name the answer first. */
export function sourcesFor(riddle, data, limit = 8) {
  const units = new Map((data?.curriculum?.units || []).map(unit => [unit.id, unit])), entities = new Map((data?.entities || []).map(entity => [entity.id, entity])), sources = new Map((data?.sources || []).map(source => [source.id, source]));
  const words = [riddle.name, ...(riddle.accept || [])].flatMap(wordsOf).filter(word => word.length > 3);
  const found = [...new Set(riddle.from.flatMap(id => units.get(id)?.sourceIds || entities.get(id)?.sourceIds?.slice(0, 2) || []))].map(id => sources.get(id)).filter(Boolean);
  const named = source => { const title = wordsOf(source.title).join(' '); return words.some(word => title.includes(word)); };
  return [...found.filter(named), ...found.filter(source => !named(source))].slice(0, limit);
}
