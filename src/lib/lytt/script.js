// What is read aloud, line by line. A line is one sentence or one heading: `text` is what stands on the screen, `say`
// what the voice is given. parts.js decides what is read at all.
import {ended, partsOf} from './parts.js';
import {sentencesOf} from './sentences.js';
import {spoken} from './spoken.js';

/** A short number for a sentence, so a place in a text can be found again after the text has been changed. */
export function markOf(text) {
  let sum = 2166136261;
  for (const char of String(text)) sum = Math.imul(sum ^ char.codePointAt(0), 16777619);
  return (sum >>> 0).toString(36);
}

/** A topic straight from the package, in the same form as its article, so I dag does not have to load the encyclopedia. */
export function topicOf(data, unitId) {
  const unit = data?.curriculum?.units.find(item => item.id === unitId);
  if (!unit) return null;
  return {id: `unit:${unit.id}`, title: unit.title, lead: [{text: unit.summary}], sections: [
    {id: 'innforing', type: 'text', title: 'Kort fortalt', paragraphs: unit.lesson || []},
    ...(unit.keyPoints?.length ? [{id: 'hovedpunkter', type: 'points', title: 'Hovedpunkter', points: unit.keyPoints}] : [])]};
}

/** One or more articles after one another as lines: {article, section, paragraph, kind, text, say}. */
export function scriptFor(articles) {
  const lines = [];
  for (const article of articles.filter(Boolean)) {
    const base = {article: article.id};
    lines.push({...base, section: `${article.id}#`, paragraph: 0, kind: 'title', text: article.title, say: ended(spoken(article.title))});
    for (const part of partsOf(article)) {
      const section = `${article.id}#${part.id === 'ingress' ? '' : part.id}`;
      if (part.title) lines.push({...base, section, paragraph: 0, kind: 'heading', text: part.title, say: ended(spoken(part.title))});
      for (const [at, paragraph] of part.paragraphs.entries()) for (const sentence of sentencesOf(paragraph)) {
        const say = spoken(sentence);
        if (/[\p{L}]/u.test(say)) lines.push({...base, section, paragraph: at + 1, kind: 'text', text: sentence, say: ended(say)});
      }
    }
  }
  return lines;
}

/** The first line of the next section, or of this one or the one before, as on a music player. */
export function sectionStart(lines, at, step) {
  const starts = lines.map((line, index) => index === 0 || line.section !== lines[index - 1].section ? index : -1).filter(index => index >= 0);
  if (step > 0) return starts.find(index => index > at) ?? -1;
  const own = starts.filter(index => index <= at).at(-1) ?? 0;
  return at - own > 1 ? own : starts.filter(index => index < own).at(-1) ?? 0;
}

/** Where a saved place is now. The sentence itself counts first, then its section, so new content never lands the listener somewhere random. */
export function findPlace(lines, place) {
  if (!place) return 0;
  const same = lines.findIndex((line, index) => index >= 0 && line.section === place.section && markOf(line.text) === place.mark);
  if (same >= 0) return same;
  const anywhere = lines.findIndex(line => markOf(line.text) === place.mark);
  if (anywhere >= 0) return anywhere;
  return Math.max(0, lines.findIndex(line => line.section === place.section));
}
