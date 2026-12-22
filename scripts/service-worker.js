const CACHE = '__CACHE__';
const ASSETS = __ASSETS__;
// Bypass the HTTP cache so a release never stores a previous release's page next to its own assets.
self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(CACHE), whole = await cache.match('/');
  try { await cache.addAll(ASSETS.map(url => new Request(url, {cache: 'reload'}))); }
  // A download that was cut off leaves nothing behind that could be taken for a whole release.
  catch (error) { if (!whole) await caches.delete(CACHE); throw error; }
})()));

// The learner can go back to the release before this one from the rescue screen. The choice is stored, because the
// worker is stopped and started all the time, and it ends when a newer release takes over.
const CHOICE = 'atlas-choice', CHOICE_KEY = '/atlas-choice';
/** Releases on the phone that are whole: only then is their front page there. Newest last, this one left out. */
const others = async () => {
  const whole = [];
  for (const name of await caches.keys()) if (name.startsWith('atlas-release-') && name !== CACHE && await (await caches.open(name)).match('/')) whole.push(name);
  return whole;
};
const choice = async () => { const saved = await caches.has(CHOICE) && await (await caches.open(CHOICE)).match(CHOICE_KEY); return saved ? await saved.json().catch(() => ({})) : {}; };
let chosen;
const release = () => chosen ||= (async () => {
  const {name, by} = await choice();
  return name && by === CACHE && await caches.has(name) ? name : CACHE;
})().catch(() => CACHE);

self.addEventListener('activate', event => event.waitUntil((async () => {
  // The release the learner was using is the one to be able to go back to; one that did not start is let go.
  const whole = await others(), {name} = await choice().catch(() => ({}));
  const previous = whole.includes(name) ? name : whole.at(-1);
  for (const name of await caches.keys()) if (name.startsWith('atlas-release-') && name !== CACHE && name !== previous) await caches.delete(name);
  await caches.delete(CHOICE); chosen = undefined;
  await self.clients.claim();
})()));
self.addEventListener('message', event => {
  if (event.data?.type === 'ACTIVATE') self.skipWaiting();
  if (event.data?.type === 'USE_RELEASE' || event.data?.type === 'RELEASE') event.waitUntil((async () => {
    const previous = (await others()).at(-1);
    if (event.data.type === 'USE_RELEASE') {
      if (event.data.which === 'previous' && previous) await (await caches.open(CHOICE)).put(CHOICE_KEY, new Response(JSON.stringify({name: previous, by: CACHE})));
      else await caches.delete(CHOICE);
      chosen = undefined;
    }
    event.ports[0]?.postMessage({using: await release() === CACHE ? 'latest' : 'previous', previous: Boolean(previous)});
  })());
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || event.request.method !== 'GET') return;
  event.respondWith((async () => {
    const client = event.clientId ? await self.clients.get(event.clientId) : null;
    const offlineTest = url.searchParams.has('offline-test') || (client && new URL(client.url).searchParams.has('offline-test'));
    if(url.pathname==='/version.json'){
      if(offlineTest)return new Response('Offline test',{status:503});
      try{return await fetch(event.request,{cache:'no-store'});}catch{return new Response('Offline',{status:503,headers:{'X-Atlas-Offline':'1'}});}
    }
    const key = event.request.mode === 'navigate' ? '/' : url.pathname;
    const cached = await (await caches.open(await release())).match(key);
    if (offlineTest) return cached || new Response('Not available offline', {status:503});
    if (event.request.cache === 'no-store') {
      try { return await fetch(event.request); } catch { return cached || new Response('Offline', {status:503}); }
    }
    if (cached) return cached;
    try { return await fetch(event.request); } catch {
      return await caches.match(key) || new Response('Offline', {status:503});
    }
  })());
});
