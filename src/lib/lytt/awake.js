// Keeps the screen on while something is being read, since a locked phone may put the app to sleep in the middle of it. The
// first time it has to be asked for from a tap. The phone takes the lock away whenever the app is hidden, so it is asked for again when the app is back.
export function createAwake({nav = globalThis.navigator, doc = globalThis.document, onchange = () => {}} = {}) {
  const supported = Boolean(nav?.wakeLock?.request);
  let wanted = false, lock = null, asking = false, state = supported ? 'off' : 'none';
  const set = next => { if (state !== next) { state = next; onchange(state); } };
  async function ask() {
    if (!supported || !wanted || lock || asking || doc?.visibilityState === 'hidden') return;
    asking = true;
    try {
      const own = await nav.wakeLock.request('screen');
      if (!wanted) { void own.release(); return; }
      lock = own; set('on');
      own.addEventListener?.('release', () => { if (lock === own) { lock = null; set('off'); } });
    } catch { set('refused'); } finally { asking = false; }
  }
  const visible = () => { if (doc.visibilityState === 'visible') void ask(); };
  doc?.addEventListener?.('visibilitychange', visible);
  return {
    get state() { return state; },
    on() { wanted = true; void ask(); },
    off() { wanted = false; const own = lock; lock = null; if (supported) set('off'); void own?.release?.().catch?.(() => {}); },
    dispose() { this.off(); doc?.removeEventListener?.('visibilitychange', visible); }
  };
}
