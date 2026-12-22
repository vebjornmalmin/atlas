// A copy of the learner's history as it is kept on the phone: a small description, and the contents as compressed
// text with a checksum. Pure except for compression and hashing, which the browser does.
import {PERSONAL_STORES} from '../storage.js';
import {CHECK_RECORD, FETCHED_RECORD, sortRecords} from './records.js';

export const KEEP = {daily: 7, weekly: 4, before: 3};
/** All copies on the phone together. */
export const MAX_BYTES = 40 * 1024 * 1024;
const CHUNK = 300;

const hex = buffer => Array.from(new Uint8Array(buffer), byte => byte.toString(16).padStart(2, '0')).join('');
export const checksum = async bytes => hex(await crypto.subtle.digest('SHA-256', bytes));
export const canCompress = () => typeof CompressionStream === 'function' && typeof DecompressionStream === 'function';
const through = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());

export const dayOf = value => { const d = new Date(value), two = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; };
/** The Monday of the week a day (YYYY-MM-DD) belongs to. */
export const weekOf = day => { const d = new Date(`${day}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7); return d.toISOString().slice(0, 10); };

/** What a copy holds, in the words the learner is shown before choosing it. */
export function summarize(stores) {
  const reviews = stores.reviews || [], chests = (stores.settings || []).find(item => item.id === 'chests');
  let last = '';
  const days = new Set();
  for (const review of reviews) { if (review.timestamp > last) last = review.timestamp; days.add(dayOf(review.timestamp)); }
  return {reviews: reviews.length, states: (stores.states || []).length, sessions: (stores.sessions || []).length, lastAnswer: last, days: days.size,
    cards: Object.keys(chests?.owned || {}).length, chests: (Array.isArray(chests?.chests) ? chests.chests : []).filter(chest => !chest?.openedAt).length};
}

/** Text in small pieces with a breath between them, so a long history does not hold up a tap. The log comes last. */
async function writeText(stores, pause) {
  const parts = ['{'];
  let history = '';
  for (const [index, name] of PERSONAL_STORES.entries()) {
    if (name === 'logs') history = parts.join('');
    parts.push(`${index ? ',' : ''}${JSON.stringify(name)}:[`);
    const rows = stores[name] || [];
    for (let from = 0; from < rows.length; from += CHUNK) {
      parts.push((from ? ',' : '') + rows.slice(from, from + CHUNK).map(row => JSON.stringify(row)).join(','));
      await pause();
    }
    parts.push(']');
  }
  parts.push('}');
  return {history, text: parts.join('')};
}

/** Fetched pictures and the time of the last content check are not the learner's and stay out of the phone's copies. */
export const ownStores = stores => ({...stores, settings: (stores.settings || []).filter(item => item.id !== FETCHED_RECORD && item.id !== CHECK_RECORD)});

/**
 * Packs the stores. Returns {meta, bytes}: `hash` covers the bytes as stored, `content` covers the history itself
 * without the log, so two copies of the same history can be told apart from two different ones.
 */
export async function packCopy(stores, {id = crypto.randomUUID(), kind = 'daily', label = '', app = '', now = new Date(), pause = async () => {}} = {}) {
  const own = ownStores(stores), encoder = new TextEncoder();
  const {history, text} = await writeText(own, pause);
  const content = await checksum(encoder.encode(history)), plain = encoder.encode(text);
  const zip = canCompress(), bytes = zip ? await through(plain, new CompressionStream('gzip')) : plain;
  return {bytes, meta: {id, version: 1, kind, label, app, at: now.toISOString(), day: dayOf(now), zip, size: bytes.byteLength, hash: await checksum(bytes), content, summary: summarize(own)}};
}

/** The stores of a copy, or an error that says what is wrong with it. Damaged records inside it are left out. */
export async function openCopy(meta, bytes) {
  if (!bytes || bytes.byteLength !== meta.size) throw new Error('Kopien er ikke hel og kan ikke brukes.');
  if (await checksum(bytes) !== meta.hash) throw new Error('Kopien er skadet og kan ikke brukes.');
  const text = new TextDecoder().decode(meta.zip ? await through(bytes, new DecompressionStream('gzip')) : bytes);
  return sortRecords(JSON.parse(text)).good;
}

const newestFirst = (a, b) => (b.n || 0) - (a.n || 0) || b.at.localeCompare(a.at);

/**
 * The ids of the copies to let go of. Kept: one a day for the last days with practice, then one a week, the last
 * ones taken before something big, the newest of all, and any copy that holds more answers than the phone does now.
 * The order copies were made in decides, not the clock, which can be moved.
 */
export function toDrop(copies, {answers = Infinity, pinned = [], maxBytes = MAX_BYTES, keep = KEEP} = {}) {
  const sorted = [...copies].sort(newestFirst), chosen = new Map(), days = new Set(), weeks = new Set();
  const choose = (copy, rank) => { if (!chosen.has(copy.id) || chosen.get(copy.id).rank > rank) chosen.set(copy.id, {copy, rank}); };
  if (sorted[0]) choose(sorted[0], 0);
  const most = Math.max(0, ...sorted.map(copy => copy.summary?.reviews || 0));
  const richest = most > answers ? sorted.find(copy => copy.summary?.reviews === most) : null;
  if (richest) choose(richest, 0);
  for (const copy of sorted) if (pinned.includes(copy.id)) choose(copy, 0);
  for (const copy of sorted.filter(item => item.kind === 'daily')) {
    if (days.has(copy.day)) continue;
    if (days.size < keep.daily) { days.add(copy.day); choose(copy, 1); continue; }
    const week = weekOf(copy.day);
    if (weeks.has(week) || weeks.size >= keep.weekly) continue;
    weeks.add(week); choose(copy, 3);
  }
  sorted.filter(item => item.kind === 'before').slice(0, keep.before).forEach(copy => choose(copy, 2));
  let total = [...chosen.values()].reduce((sum, row) => sum + row.copy.size, 0);
  for (const {copy} of [...chosen.values()].filter(row => row.rank).sort((a, b) => b.rank - a.rank || -newestFirst(a.copy, b.copy))) {
    if (total <= maxBytes) break;
    chosen.delete(copy.id); total -= copy.size;
  }
  return sorted.filter(copy => !chosen.has(copy.id)).map(copy => copy.id);
}
