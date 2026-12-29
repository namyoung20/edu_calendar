// 오프라인 사용을 위한 서비스 워커
const PREFIX = 'edu-cal|' + self.registration.scope + '|';
const CACHE = PREFIX + 'v1';
const CORE = ['./', 'index.html', 'manifest.json', 'settings.json', 'default-tasks.json', 'icon-192.png', 'icon-512.png', 'xlsx.full.min.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, {cache:'reload'})))).then(() => self.skipWaiting())); });
// 이 앱의 예전 저장본만 지움 (같은 계정의 다른 앱은 건드리지 않음)
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.pathname.endsWith('/admin.html')) return; // 관리자 화면은 저장하지 않음
  const fresh = req.mode === 'navigate' || /\/(index\.html|[^/]+\.json)$/.test(url.pathname);
  if (fresh){ // 화면·지역 설정·일정은 항상 최신을 먼저, 안 되면 저장본
    e.respondWith(fetch(req).then(r => { if (r.ok){ const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); } return r; })
      .catch(() => caches.open(CACHE).then(c => c.match(req, {ignoreSearch:true}).then(r => r || (req.mode === 'navigate' ? c.match('index.html') : Response.error())))));
  } else { // 그 밖의 파일은 저장본 먼저
    e.respondWith(caches.open(CACHE).then(c => c.match(req)).then(hit => hit || fetch(req).then(r => { if (r.ok || r.type === 'opaque'){ const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); } return r; })));
  }
});
