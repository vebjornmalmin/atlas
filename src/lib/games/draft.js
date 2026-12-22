// A typed answer that has not been sent yet, kept on this device so it is there again after the app was closed.
const KEY = 'atlas-game-draft';
export function readDraft(storage, id) {
  try { const saved = JSON.parse(storage.getItem(KEY)); return saved?.id === id && typeof saved.text === 'string' ? saved.text.slice(0, 200) : ''; } catch { return ''; }
}
export function saveDraft(storage, id, text) {
  try { if (text) storage.setItem(KEY, JSON.stringify({id, text})); else storage.removeItem(KEY); } catch { /* The answer is still in the field. */ }
}
