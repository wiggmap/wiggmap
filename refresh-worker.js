// WiggMap home migration. Never cache application shells independently of
// their JS modules. Keep old offline articles, unrelated caches and user data.
const ENTRY = /^\/(?:index\.html|(?:fr|en|es|world)(?:\.html|\/(?:index\.html)?)?)?$/
const LEGACY = new Set(['wiggmap-v1', 'wiggmap-v2', 'wiggmap-v3'])
const PUBLIC = 'wiggmap-v3'
function isEntry(url) {
  return url.origin === self.location.origin && ENTRY.test(url.pathname)
}
async function removeOldHomes() {
  for (const name of await caches.keys()) {
    if (!LEGACY.has(name)) continue
    const cache = await caches.open(name)
    for (const req of await cache.keys()) {
      if (isEntry(new URL(req.url))) await cache.delete(req, {ignoreVary: true})
    }
  }
}
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()))
self.addEventListener('activate', event => {
  // Storage may be disabled. Never forcibly navigate a tab with work in progress.
  event.waitUntil(Promise.all([removeOldHomes().catch(() => {}), self.clients.claim()]))
})

// This page has no external dependencies and never contains user-provided text.
const messages = {
  fr: ['Connexion interrompue', 'WiggMap réessaiera au retour de la connexion.', 'Réessayer'],
  en: ['Connection interrupted', 'WiggMap will retry when you’re back online.', 'Try again'],
  es: ['Conexión interrumpida', 'WiggMap volverá a intentarlo cuando se restablezca la conexión.', 'Reintentar']
}
function offline(url) {
  const lang = [url.searchParams.get('lang'), url.pathname.split('/')[1],
    self.navigator.language.slice(0, 2), 'en'].find(key => ['fr', 'es', 'en'].includes(key))
  const [title, body, retry] = messages[lang]
  return new Response(`<!doctype html><html lang="${lang}"><head>
    <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${title} · WiggMap</title>
    <style>
    body{margin:0;display:grid;place-items:center;min-height:100vh;background:#10292b;color:#fff;font:1rem/1.5 system-ui}
    main{padding:7vw}strong{color:#8fe8ce}h1{font:normal clamp(2.2rem,6vw,4rem)/1.1 Georgia,serif;margin:.7em 0 .4em}
    p{color:#dbe4e2}button{background:#ffe5bd;color:#15292b;border:0;padding:13px 22px;border-radius:32px;font:inherit;cursor:pointer;margin-top:1em}
    </style></head>
    <body><main><strong>WiggMap</strong><h1>${title}</h1><p>${body}</p><button>${retry}</button></main>
    <script>
    const retry=()=>location.reload()
    document.querySelector('button').onclick=retry
    addEventListener('online',retry,{once:true})
    // A single host may be unreachable even if navigator.onLine stays true.
    // Only reload a verified shell. Bound automatic retries across navigations.
    async function probe(){
      try{
        if(document.hidden||!navigator.onLine||Number(sessionStorage.getItem('wm:retry-until'))>Date.now())return
        const page=await fetch(location.href,{cache:'no-store'})
        if(page.ok&&(await page.text()).includes('src="/refresh-home.js"')){
          sessionStorage.setItem('wm:retry-until',String(Date.now()+60000))
          retry()
        }
      }catch{}
    }
    for(const delay of [4000,15000,45000])setTimeout(probe,delay)
    </script></body></html>`, {status:503, headers:{
      'Content-Type':'text/html; charset=utf-8', 'Cache-Control':'no-store',
      'Content-Security-Policy':"default-src 'none'; connect-src 'self'; script-src 'sha256-RETRY_HASH'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'"
    }})
}

// Keep network-first offline support for static public reading and reference data.
// Don't write private pages, arbitrary query strings or failed responses.
async function publicRead(req) {
  let res
  try { res = await fetch(req) }
  catch (error) {
    const cached = await caches.match(req, {cacheName:PUBLIC}).catch(() => null)
    if (cached) return cached
    throw error
  }
  if (res.status === 200 && !res.redirected && !/private|no-store/i.test(res.headers.get('Cache-Control') || '')) {
    const copy = res.clone()
    await caches.open(PUBLIC).then(cache => cache.put(req, copy)).catch(() => {})
  }
  return res
}
self.addEventListener('fetch', event => {
  const req = event.request
  const url = new URL(req.url)
  if (req.method !== 'GET' || url.origin !== self.location.origin) return
  if (isEntry(url)) {
    if (req.mode === 'navigate') {
      event.respondWith(fetch(req, {cache:'no-store'}).catch(() => offline(url)))
    }
    return
  }
  if (!url.search && !req.headers.has('Authorization') &&
      (/^\/(chronicles|countries|cities)\/.*\.html$/.test(url.pathname) ||
       /^\/(?:world\/)?data\/.*\.json$/.test(url.pathname))) {
    event.respondWith(publicRead(req))
  }
})
