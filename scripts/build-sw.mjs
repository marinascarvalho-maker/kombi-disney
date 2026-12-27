import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

const dist = 'dist'

function walk(dir) {
  const out = []
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) out.push(...walk(path))
    else out.push(path)
  }
  return out
}

const files = walk(dist)
  .map((path) => relative(dist, path).split(sep).join('/'))
  .filter((rel) => rel !== 'sw.js')
  .sort()

const hash = createHash('sha256')
for (const rel of files) {
  hash.update(rel)
  hash.update(readFileSync(join(dist, rel)))
}
const id = hash.digest('hex').slice(0, 12)
const assets = JSON.stringify(['./', ...files.map((rel) => `./${rel}`)])

const source = `/* Gerado por scripts/build-sw.mjs. Não edite à mão. */
const CACHE = 'kombi-v7-${id}'
const ASSETS = ${assets}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE)
    for (let i = 0; i < ASSETS.length; i += 24) {
      const chunk = ASSETS.slice(i, i + 24)
      await Promise.all(chunk.map(async (url) => {
        try { await cache.add(url) } catch { /* um arquivo a menos não derruba o app */ }
      }))
    }
    await self.skipWaiting()
  })())
})

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys()
    await Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))
    await self.clients.claim()
  })())
})

function fetchWithTimeout(request, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms)
    fetch(request, { cache: 'no-store' }).then((response) => {
      clearTimeout(timer)
      resolve(response)
    }, (error) => {
      clearTimeout(timer)
      reject(error)
    })
  })
}

async function matchAny(request) {
  const cache = await caches.open(CACHE)
  const url = typeof request === 'string' ? request : request.url
  return (await cache.match(url, { ignoreSearch: true, ignoreVary: true }))
    || (await cache.match(request, { ignoreSearch: true, ignoreVary: true }))
}

async function networkFirst(request) {
  const cache = await caches.open(CACHE)
  try {
    const response = await fetchWithTimeout(request, 3000)
    if (response && response.ok) await cache.put(request, response.clone())
    if (response) return response
  } catch { /* cai no cache */ }
  const cached = await matchAny(request)
  if (cached) return cached
  if (request.mode === 'navigate') {
    const path = new URL(request.url).pathname
    if (path.endsWith('/familia.html') || path.endsWith('/familia')) {
      const familia = await matchAny(new URL('./familia.html', self.registration.scope).href)
      if (familia) return familia
    }
    const index = await matchAny(new URL('./index.html', self.registration.scope).href)
    const root = await matchAny(new URL('./', self.registration.scope).href)
    if (index) return index
    if (root) return root
  }
  return new Response('offline', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return
  const fresh = url.pathname.endsWith('viagem.json')
    || url.pathname.endsWith('como-chegar.json')
    || url.pathname.endsWith('looks-familia.json')
    || url.pathname.endsWith('wishlist-familia.json')
    || url.pathname.endsWith('mural.json')
    || url.pathname.endsWith('mural/acervo/manifest.json')
    || url.pathname.endsWith('index.html')
    || url.pathname.endsWith('familia.html')
    || url.pathname.endsWith('apresentacao-kombi-disney.html')
    || url.pathname.endsWith('sw.js')
    || url.pathname.endsWith('/')
  if (url.hostname === 'api.open-meteo.com' || fresh) {
    event.respondWith(networkFirst(request))
    return
  }
  if (url.origin !== self.location.origin) return
  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request))
    return
  }
  event.respondWith((async () => {
    const cached = await matchAny(request)
    if (cached) return cached
    try {
      const response = await fetch(request)
      if (response && response.ok) {
        const cache = await caches.open(CACHE)
        await cache.put(request, response.clone())
      }
      return response
    } catch {
      return new Response('offline', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
    }
  })())
})
`

writeFileSync(join(dist, 'sw.js'), source)
console.log(`Service worker kombi-v7-${id} com ${files.length} arquivos.`)
