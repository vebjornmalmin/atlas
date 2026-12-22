// Which parts of an article can be listened to, and how long they take. Kept apart from the rest so the article page can show
// the button without loading what reads it. The questions of a topic, its timeline and its pictures are left out: the first
// two hold answers the encyclopedia keeps folded, and a picture is nothing to listen to.
const WORDS_A_MINUTE = 145, WRITTEN = 5, ROWS = 4;
const textOf = parts => (Array.isArray(parts) ? parts : [parts]).map(part => typeof part === 'string' ? part : part?.text || '').join('');
export const ended = text => /[.!?:…]$/.test(text) ? text : `${text}.`;

/** The parts of an article that can be listened to: [{id, title, paragraphs: [text]}]. */
export function partsOf(article) {
  if (!article) return [];
  const parts = [], add = (id, title, paragraphs) => { const kept = paragraphs.map(text => String(text || '').trim()).filter(Boolean); if (kept.length) parts.push({id, title, paragraphs: kept}); };
  add('ingress', '', [textOf(article.lead)]);
  if (article.facts?.length) add('fakta', 'Kort om', article.facts.map(fact => ended(`${fact.label}: ${fact.values.map(value => value.text).join(', ')}`)));
  for (const section of article.sections || []) {
    if (section.type === 'text') add(section.id, section.title, section.paragraphs.map(textOf));
    else if (section.type === 'points') add(section.id, section.title, section.points.map(textOf));
    else if (section.type === 'lens') { add(section.id, section.title, [section.question]); add('innvendinger', 'Innvendinger', [section.critique]); add('blindsone', 'Det Atlas ikke ser', [section.blindspot]); }
    else if (section.type === 'written') add(section.id, 'Det emnene sier', section.topics.slice(0, WRITTEN).flatMap(topic => topic.lines.map(textOf)));
    else if (section.type === 'relations') for (const [at, group] of section.groups.entries()) if (group.text) add(`${section.id}-${at}`, group.title, group.rows.slice(0, ROWS).map(row => row.text));
  }
  return parts;
}

const wordCount = text => String(text).split(/\s+/).filter(Boolean).length;
export const wordsIn = article => partsOf(article).flatMap(part => part.paragraphs).reduce((sum, text) => sum + wordCount(text), 0);
export const minutesFor = words => Math.max(1, Math.round(words / WORDS_A_MINUTE));
/** A page with only a line or two is quicker to read than to start. */
export const worthHearing = article => wordsIn(article) >= 40;
