// Runs before the app and does not depend on it: counts starts that never finish, and offers a way out when the
// app itself does not come up. Everything else about safety lives in src/lib/safety.
(() => {
  const KEY = 'atlas-start', STORES = ['settings', 'states', 'reviews', 'sessions', 'logs'];
  let before = 0, up = false, box = null;
  const store = value => { try { value ? localStorage.setItem(KEY, String(value)) : localStorage.removeItem(KEY); } catch { /* Only the count is lost. */ } };
  try { before = Math.max(0, Math.trunc(Number(localStorage.getItem(KEY))) || 0); } catch { /* Not available. */ }
  store(before + 1);
  // Leaving the app before it has finished starting is not a failed start.
  addEventListener('visibilitychange', () => { try { if (document.visibilityState === 'hidden' && localStorage.getItem(KEY) === String(before + 1)) store(before); } catch { /* As above. */ } });

  const read = () => new Promise((resolve, reject) => {
    const request = indexedDB.open('atlas-memory');
    request.onupgradeneeded = () => request.transaction.abort();
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result, stores = {}, tx = db.transaction(STORES);
      for (const name of STORES) tx.objectStore(name).getAll().onsuccess = event => { stores[name] = event.target.result; };
      tx.oncomplete = () => { db.close(); resolve(stores); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    };
  });
  async function saveCopy(say) {
    try {
      const file = new File([JSON.stringify({format: 'atlas-backup', version: 2, databaseVersion: 1, exportedAt: new Date().toISOString(), stores: await read()})], `atlas-kopi-${new Date().toISOString().slice(0, 10)}.json`, {type: 'application/json'});
      if (navigator.canShare?.({files: [file]})) await navigator.share({files: [file]});
      else { const link = document.createElement('a'); link.href = URL.createObjectURL(file); link.download = file.name; link.click(); }
      say('Kopien er laget.');
    } catch (error) { if (error?.name !== 'AbortError') say('Historikken kunne ikke leses. Den er ikke slettet.'); }
  }
  async function otherRelease() {
    const worker = navigator.serviceWorker?.controller;
    if (!worker) return null;
    const send = message => new Promise(resolve => { const channel = new MessageChannel(); channel.port1.onmessage = event => resolve(event.data); setTimeout(resolve, 2000); worker.postMessage(message, [channel.port2]); });
    const info = await send({type: 'RELEASE'});
    const use = (text, which) => ({text, action: () => send({type: 'USE_RELEASE', which}).then(() => { store(0); location.reload(); })});
    return info?.using === 'previous' ? use('Bruk den nyeste utgaven av Atlas', 'latest') : info?.previous ? use('Bruk forrige utgave av Atlas', 'previous') : null;
  }
  async function show() {
    if (up || box) return;
    box = document.createElement('div'); box.setAttribute('role', 'alert');
    box.style.cssText = 'position:fixed;inset:0;z-index:99;overflow:auto;padding:calc(56px + env(safe-area-inset-top)) 22px 40px;background:Canvas;color:CanvasText;font:16px/1.5 -apple-system,sans-serif';
    const add = (tag, text) => { const node = document.createElement(tag); node.textContent = text; box.append(node); return node; };
    add('h1', 'Atlas kom ikke i gang').style.cssText = 'font-size:26px;line-height:1.2;margin:0 0 12px';
    add('p', 'Den bruker lenger tid enn den skal, eller noe i appen er skadet. Dette sletter ikke svarene dine.');
    const note = add('p', ''); note.setAttribute('role', 'status');
    const button = (text, action) => { const node = add('button', text); node.style.cssText = 'display:block;width:100%;min-height:48px;margin:0 0 12px;font:inherit;border:1px solid;border-radius:10px;background:transparent;color:inherit'; node.onclick = action; };
    button('Prøv igjen', () => location.reload());
    button('Lagre en kopi av svarene', () => saveCopy(text => { note.textContent = text; }));
    document.body.append(box);
    const other = await otherRelease().catch(() => null);
    if (other && box) button(other.text, other.action);
  }
  const timer = setTimeout(show, before >= 3 ? 6000 : 15000);
  addEventListener('atlas-up', () => { up = true; clearTimeout(timer); box?.remove(); box = null; });
  addEventListener('atlas-down', () => { up = false; void show(); });
  // The app's own scripts cannot be loaded or run: no reason to wait.
  const broken = () => { if (!up) setTimeout(show, 1500); };
  addEventListener('error', event => { if (event.target?.tagName === 'SCRIPT' || /\/_app\//.test(event.filename || '')) broken(); }, true);
  addEventListener('unhandledrejection', broken);
  addEventListener('securitypolicyviolation', event => { if (/^script/.test(event.effectiveDirective)) broken(); });
})();
