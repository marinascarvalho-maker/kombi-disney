import '@fontsource/nunito/latin-400.css'
import '@fontsource/nunito/latin-700.css'
import '@fontsource/nunito/latin-800.css'
import '@fontsource/fredoka/latin-600.css'
import '@fontsource/fredoka/latin-700.css'
import './styles.css'
import { decryptJson } from './lib/crypto.js'
import { buildIcs, downloadText, eventsFromDay, eventsFromReminders } from './lib/ics.js'
import { asset } from './lib/text.js'
import { orlandoNow, orlandoWallToDate, tripPhase } from './lib/time.js'
import { METEO_TTL, parseForecast, readMeteoCache, writeMeteoCache } from './lib/weather.js'
import { clockLabel, pageTitle, renderApp, renderFatal } from './render.js'

const VIEWS = ['hoje', 'lugares', 'chegar', 'lembretes', 'pessoas', 'casa']
const state = {
  data: null,
  chegar: null,
  chegarFilter: 'todas',
  chegarQuery: '',
  chegarCopied: '',
  icons: {},
  view: 'hoje',
  progGeral: false,
  lemTab: 'lembretes',
  dayIndex: 0,
  filter: 'todos',
  personId: '',
  now: new Date(),
  simulated: null,
  privado: null,
  weather: null,
  done: new Set(),
  malaDone: new Set(),
  privDone: new Set(),
  xl: false,
  unlockError: '',
  unlocking: false,
  installEvent: null,
  installHidden: false,
  copied: '',
  housePlaceId: 'magic-kingdom',
  standalone: false,
  focusPlace: '',
  deferred: false,
}

let renderKey = ''
let touch = null
let ignoreClick = false

function lsGet(key) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
function lsSet(key, value) {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* armazenamento bloqueado */
  }
}
function lsDel(key) {
  try {
    localStorage.removeItem(key)
  } catch {
    /* armazenamento bloqueado */
  }
}
function ssGet(key) {
  try {
    return sessionStorage.getItem(key)
  } catch {
    return null
  }
}
function ssSet(key, value) {
  try {
    sessionStorage.setItem(key, value)
  } catch {
    /* armazenamento bloqueado */
  }
}
function ssDel(key) {
  try {
    sessionStorage.removeItem(key)
  } catch {
    /* armazenamento bloqueado */
  }
}
function loadSet(key) {
  try {
    const value = JSON.parse(lsGet(key) || '[]')
    return new Set(Array.isArray(value) ? value : [])
  } catch {
    return new Set()
  }
}
function saveSet(key, set) {
  lsSet(key, JSON.stringify([...set]))
}

function focusDay(data, todayISO) {
  const phase = tripPhase(todayISO, data.viagem.inicio, data.viagem.fim)
  if (phase.phase === 'durante') {
    const index = data.dias.findIndex((day) => day.data === todayISO)
    if (index >= 0) return index
  }
  if (phase.phase === 'depois') return data.dias.length - 1
  return 0
}

function clampDay() {
  const max = Math.max(0, state.data.dias.length - 1)
  if (state.dayIndex > max) state.dayIndex = max
  if (state.dayIndex < 0) state.dayIndex = 0
}

function render({ force = false, anchorDays = false } = {}) {
  if (!state.data) {
    document.getElementById('app').innerHTML = renderFatal('Sem internet e sem cópia salva neste celular.')
    document.title = 'Kombi Disney'
    return
  }
  if (!force && document.activeElement?.id === 'codigo') {
    state.deferred = true
    return
  }
  state.deferred = false
  const search = document.getElementById('busca-chegar')
  const searchFocused = document.activeElement?.id === 'busca-chegar'
  const selStart = searchFocused ? search.selectionStart : null
  const selEnd = searchFocused ? search.selectionEnd : null
  const key = [state.view, state.progGeral ? 1 : 0, state.dayIndex, state.lemTab, state.filter, state.chegarFilter, state.personId, state.privado ? 1 : 0].join('|')
  const scroller = document.querySelector('.content')
  const keep = key === renderKey && scroller
  const y = keep || anchorDays ? scroller?.scrollTop || 0 : 0
  const daysBar = anchorDays ? document.querySelector('.days-wrap') : null
  const beforeTop = daysBar ? daysBar.getBoundingClientRect().top : null
  document.getElementById('app').innerHTML = renderApp(state)
  renderKey = key
  const next = document.querySelector('.content')
  if ((keep || anchorDays) && next) next.scrollTop = y
  if (anchorDays && beforeTop != null && next) {
    const afterBar = document.querySelector('.days-wrap')
    if (afterBar) {
      const afterTop = afterBar.getBoundingClientRect().top
      next.scrollTop += afterTop - beforeTop
    }
  }
  if (searchFocused) {
    const nextSearch = document.getElementById('busca-chegar')
    if (nextSearch) {
      nextSearch.focus()
      if (selStart != null) nextSearch.setSelectionRange(selStart, selEnd)
    }
  }
  if (!keep) {
    const chip = document.querySelector('.days [aria-pressed="true"]')
    const row = chip?.parentElement
    if (chip && row) {
      row.scrollLeft = chip.offsetLeft - row.clientWidth / 2 + chip.offsetWidth / 2
    }
  }
  if (state.focusPlace) {
    const id = state.focusPlace
    state.focusPlace = ''
    requestAnimationFrame(() => {
      document.getElementById(`place-${id}`)?.scrollIntoView({ block: 'start' })
    })
  }
  document.title = pageTitle(state)
}

function toggleSet(set, id, key) {
  if (set.has(id)) set.delete(id)
  else set.add(id)
  saveSet(key, set)
  render({ force: true })
}

function shiftDay(delta) {
  const next = state.dayIndex + delta
  if (next < 0 || next >= state.data.dias.length) return
  state.dayIndex = next
  state.view = 'hoje'
  render({ force: true, anchorDays: true })
}

let unlockGen = 0
async function unlock(code, remember) {
  const trimmed = String(code || '').trim()
  const gen = ++unlockGen
  if (!trimmed) {
    state.unlockError = 'Digite o código da família.'
    render({ force: true })
    return
  }
  state.unlocking = true
  state.unlockError = ''
  render({ force: true })
  await new Promise((resolve) => setTimeout(resolve, 40))
  try {
    const res = await fetch(asset('privado.enc.json'))
    if (!res.ok) throw new Error('arquivo')
    const data = await decryptJson(await res.json(), trimmed)
    if (gen !== unlockGen) return
    if (!data?.casa?.endereco) throw new Error('formato')
    state.privado = data
    state.unlockError = ''
    ssSet('kombi-sessao', trimmed)
    if (remember) lsSet('kombi-codigo', trimmed)
    else lsDel('kombi-codigo')
  } catch (error) {
    if (gen !== unlockGen) return
    state.privado = null
    state.unlockError = error?.name === 'OperationError'
      ? 'Esse código não abriu. Tenta de novo.'
      : 'Não consegui abrir o cofre. Confere a internet e tenta de novo.'
  } finally {
    if (gen === unlockGen) {
      state.unlocking = false
      render({ force: true })
    }
  }
}

async function silentUnlock() {
  const code = ssGet('kombi-sessao') || lsGet('kombi-codigo')
  if (!code) return
  if (state.view === 'casa') {
    state.unlocking = true
    render({ force: true })
  }
  try {
    const res = await fetch(asset('privado.enc.json'))
    if (!res.ok) throw new Error('arquivo')
    const data = await decryptJson(await res.json(), code)
    if (!data?.casa?.endereco) throw new Error('formato')
    state.privado = data
  } catch (error) {
    state.privado = null
    if (error?.name === 'OperationError' || error?.message === 'formato') {
      ssDel('kombi-sessao')
      lsDel('kombi-codigo')
    }
  } finally {
    state.unlocking = false
    render({ force: true })
  }
}

function lock() {
  state.privado = null
  state.copied = ''
  state.unlockError = ''
  ssDel('kombi-sessao')
  lsDel('kombi-codigo')
  render({ force: true })
}

async function copyText(text, onDone) {
  if (!text) return
  try {
    await navigator.clipboard.writeText(text)
    onDone('copiado')
  } catch {
    const el = document.querySelector('.addr')
    if (el) {
      const range = document.createRange()
      range.selectNodeContents(el)
      const sel = getSelection()
      sel.removeAllRanges()
      sel.addRange(range)
    }
    onDone('selecionado')
  }
  render({ force: true })
}

async function copyAddress() {
  await copyText(state.privado?.casa?.endereco || '', (result) => {
    state.copied = result
  })
}

async function copyChegar(text) {
  await copyText(text, () => {
    state.chegarCopied = text
  })
}

function onClick(event) {
  if (ignoreClick) {
    event.preventDefault()
    return
  }
  const target = event.target.closest('[data-nav], [data-day], [data-delta], [data-filter], [data-chegar-filter], [data-prog], [data-person], [data-done], [data-mala], [data-pdone], [data-lem], [data-ics], [data-lock], [data-install], [data-dismiss-install], [data-reload], [data-xl], [data-copy], [data-copy-endereco], [data-focus-place], [data-show-code], [data-unlock]')
  if (!target || !state.data) {
    if (target?.hasAttribute('data-reload')) location.reload()
    return
  }
  if (target.hasAttribute('data-show-code')) {
    const input = document.querySelector('#codigo')
    if (!input) return
    const show = input.type === 'password'
    input.type = show ? 'text' : 'password'
    target.textContent = show ? 'Esconder' : 'Mostrar'
    return
  }
  if (target.dataset.nav) {
    if (VIEWS.includes(target.dataset.nav)) state.view = target.dataset.nav
    if (target.dataset.lem) state.lemTab = target.dataset.lem
    if (target.dataset.nav === 'hoje') state.progGeral = false
    render({ force: true })
    return
  }
  if (target.dataset.prog) {
    state.view = 'hoje'
    state.progGeral = target.dataset.prog === 'geral'
    render({ force: true })
    return
  }
  if (target.dataset.lem) {
    state.view = 'lembretes'
    state.lemTab = target.dataset.lem
    render({ force: true })
    return
  }
  if (target.hasAttribute('data-day')) {
    state.dayIndex = Number(target.dataset.day)
    clampDay()
    state.view = 'hoje'
    state.progGeral = false
    render({ force: true, anchorDays: true })
    return
  }
  if (target.dataset.delta) {
    shiftDay(Number(target.dataset.delta))
    return
  }
  if (target.dataset.filter) {
    state.filter = target.dataset.filter
    state.view = 'lugares'
    render({ force: true })
    return
  }
  if (target.dataset.chegarFilter) {
    state.chegarFilter = target.dataset.chegarFilter
    state.view = 'chegar'
    render({ force: true })
    return
  }
  if (target.hasAttribute('data-person')) {
    const id = target.dataset.person
    state.personId = id && state.data.participantes.some((p) => p.id === id) ? id : ''
    lsSet('kombi-pessoa', state.personId)
    render({ force: true })
    return
  }
  if (target.dataset.done) {
    toggleSet(state.done, target.dataset.done, 'kombi-feitos')
    return
  }
  if (target.dataset.mala) {
    toggleSet(state.malaDone, target.dataset.mala, 'kombi-mala')
    return
  }
  if (target.dataset.pdone) {
    toggleSet(state.privDone, target.dataset.pdone, 'kombi-priv-feitos')
    return
  }
  if (target.dataset.ics === 'lembretes') {
    downloadText('kombi-lembretes.ics', buildIcs(eventsFromReminders(state.data.lembretes)))
    return
  }
  if (target.dataset.ics === 'dia') {
    const day = state.data.dias[state.dayIndex]
    if (day) downloadText(`kombi-${day.data}.ics`, buildIcs(eventsFromDay(day), day.titulo))
    return
  }
  if (target.dataset.ics === 'priv' && state.privado) {
    downloadText('kombi-familia.ics', buildIcs(eventsFromReminders(state.privado.lembretes_privados), 'Kombi Disney família'))
    return
  }
  if (target.hasAttribute('data-lock')) {
    lock()
    return
  }
  if (target.hasAttribute('data-copy')) {
    copyAddress()
    return
  }
  if (target.hasAttribute('data-copy-endereco')) {
    copyChegar(target.getAttribute('data-copy-endereco') || '')
    return
  }
  if (target.hasAttribute('data-xl')) {
    state.xl = !state.xl
    lsSet('kombi-xl', state.xl ? '1' : '')
    render({ force: true })
    return
  }
  if (target.hasAttribute('data-install') && state.installEvent) {
    state.installEvent.prompt()
    state.installEvent = null
    render({ force: true })
    return
  }
  if (target.hasAttribute('data-dismiss-install')) {
    state.installHidden = true
    lsSet('kombi-install-off', '1')
    render({ force: true })
    return
  }
  if (target.dataset.focusPlace) {
    state.view = 'lugares'
    state.filter = 'todos'
    state.focusPlace = target.dataset.focusPlace
    render({ force: true })
    return
  }
  if (target.hasAttribute('data-unlock')) {
    const form = document.getElementById('unlock-form')
    if (!form) return
    const data = new FormData(form)
    unlock(String(data.get('codigo') || ''), data.get('lembrar') === 'on')
    return
  }
  if (target.hasAttribute('data-reload')) location.reload()
}

function onSubmit(event) {
  const form = event.target
  if (!(form instanceof HTMLFormElement) || form.id !== 'unlock-form') return
  event.preventDefault()
  const data = new FormData(form)
  unlock(String(data.get('codigo') || ''), data.get('lembrar') === 'on')
}

function onChange(event) {
  if (event.target?.name !== 'destino-casa') return
  state.housePlaceId = event.target.value
  render({ force: true })
}

function onTouchStart(event) {
  touch = null
  if (state.view !== 'hoje' || state.progGeral) return
  if (event.target.closest('.days, .tabbar, input, textarea, select, a, button')) return
  const point = event.changedTouches[0]
  touch = { x: point.clientX, y: point.clientY }
}

function onTouchEnd(event) {
  if (!touch) return
  const point = event.changedTouches[0]
  const dx = point.clientX - touch.x
  const dy = point.clientY - touch.y
  touch = null
  if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy) * 1.3) return
  ignoreClick = true
  setTimeout(() => {
    ignoreClick = false
  }, 400)
  shiftDay(dx < 0 ? 1 : -1)
}

function timeoutSignal(ms) {
  if (typeof AbortSignal?.timeout === 'function') return AbortSignal.timeout(ms)
  const controller = new AbortController()
  setTimeout(() => controller.abort(), ms)
  return controller.signal
}

async function loadWeather() {
  const endpoint = state.data.clima?.previsao_ao_vivo?.endpoint
  if (!endpoint || !safeEndpoint(endpoint)) return
  const cache = readMeteoCache(endpoint)
  if (cache && Date.now() - cache.at < METEO_TTL) {
    state.weather = { daily: cache.daily, fresh: true, failed: false }
    render()
    return
  }
  if (cache) state.weather = { daily: cache.daily, fresh: false, failed: false }
  try {
    const res = await fetch(endpoint, { signal: timeoutSignal(8000) })
    if (!res.ok) throw new Error('meteo')
    const daily = parseForecast(await res.json())
    if (!daily) throw new Error('meteo')
    writeMeteoCache(endpoint, daily)
    state.weather = { daily, fresh: true, failed: false }
  } catch {
    if (!state.weather) state.weather = { daily: null, fresh: false, failed: true }
  }
  render()
}

function safeEndpoint(value) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && url.hostname === 'api.open-meteo.com'
  } catch {
    return false
  }
}

async function refreshViagem() {
  try {
    const res = await fetch(asset('viagem.json'), { cache: 'no-store' })
    if (!res.ok) return
    const data = await res.json()
    if (!data?.dias?.length || !data.viagem?.inicio) return
    const before = JSON.stringify([state.data.app?.versao_dados, state.data.dias, state.data.lembretes])
    const after = JSON.stringify([data.app?.versao_dados, data.dias, data.lembretes])
    state.data = data
    if (state.personId && !data.participantes.some((p) => p.id === state.personId)) state.personId = ''
    clampDay()
    if (before !== after) render()
  } catch {
    /* fica com a cópia que já está na tela */
  }
}

function registerSw() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  const base = import.meta.env.BASE_URL || './'
  const options = { scope: base, updateViaCache: 'none' }
  const hadController = Boolean(navigator.serviceWorker.controller)
  let refreshing = false
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || refreshing) return
    refreshing = true
    location.reload()
  })
  const watch = (registration) => {
    registration.update().catch(() => {})
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') registration.update().catch(() => {})
    })
  }
  navigator.serviceWorker.register(`${base}sw.js`, options).then(watch).catch(() => {
    navigator.serviceWorker.register(`${base}sw.js`).then(watch).catch(() => {})
  })
}

function bind() {
  document.addEventListener('submit', (event) => {
    if (event.target instanceof HTMLFormElement) event.preventDefault()
  }, true)
  const root = document.getElementById('app')
  root.addEventListener('click', onClick)
  root.addEventListener('submit', onSubmit)
  root.addEventListener('change', onChange)
  root.addEventListener('input', (event) => {
    if (event.target?.id !== 'busca-chegar') return
    state.chegarQuery = event.target.value
    state.chegarCopied = ''
    render({ force: true })
  })
  root.addEventListener('touchstart', onTouchStart, { passive: true })
  root.addEventListener('touchend', onTouchEnd, { passive: true })
  root.addEventListener('focusout', () => {
    if (state.deferred) render({ force: true })
  })
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && event.target?.id === 'codigo') {
      event.preventDefault()
      const form = document.getElementById('unlock-form')
      if (!form) return
      const data = new FormData(form)
      unlock(String(data.get('codigo') || ''), data.get('lembrar') === 'on')
      return
    }
    if (!state.data || state.view !== 'hoje') return
    const tag = document.activeElement?.tagName
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
    if (event.key === 'ArrowRight') shiftDay(1)
    if (event.key === 'ArrowLeft') shiftDay(-1)
  })
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    state.installEvent = event
    if (state.data) render()
  })
  setInterval(() => {
    if (state.simulated || !state.data) return
    state.now = new Date()
    const clock = document.querySelector('[data-clock]')
    if (clock) clock.textContent = clockLabel(state)
    render()
  }, 60000)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') refreshViagem()
  })
}

async function boot() {
  state.standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true
  state.done = loadSet('kombi-feitos')
  state.malaDone = loadSet('kombi-mala')
  state.privDone = loadSet('kombi-priv-feitos')
  state.xl = lsGet('kombi-xl') === '1'
  state.installHidden = lsGet('kombi-install-off') === '1'
  state.personId = lsGet('kombi-pessoa') || ''
  bind()
  registerSw()
  try {
    const [viagemRes, iconsRes, chegarRes] = await Promise.all([
      fetch(asset('viagem.json'), { cache: 'no-store' }),
      fetch(asset('icons/icons.json')),
      fetch(asset('como-chegar.json'), { cache: 'no-store' }),
    ])
    if (!viagemRes.ok) throw new Error('roteiro')
    state.data = await viagemRes.json()
    if (!state.data?.dias?.length || !state.data.viagem?.inicio) throw new Error('formato')
    state.icons = iconsRes.ok ? await iconsRes.json() : {}
    state.chegar = chegarRes.ok ? await chegarRes.json() : null
    if (state.personId && !state.data.participantes.some((p) => p.id === state.personId)) state.personId = ''
    const params = new URLSearchParams(location.search)
    const agora = params.get('agora')
    if (/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$/.test(agora || '')) {
      state.simulated = agora
      state.now = orlandoWallToDate(agora)
    }
    const tela = params.get('tela')
    if (VIEWS.includes(tela)) state.view = tela
    const today = orlandoNow(state.now).iso
    state.dayIndex = focusDay(state.data, today)
    const dia = params.get('dia')
    if (dia) {
      const index = state.data.dias.findIndex((day) => day.data === dia)
      if (index >= 0) state.dayIndex = index
    }
    if (!state.data.lugares.some((p) => p.id === state.housePlaceId)) {
      state.housePlaceId = state.data.lugares[0]?.id || ''
    }
    render({ force: true })
    loadWeather()
    silentUnlock()
  } catch {
    document.getElementById('app').innerHTML = renderFatal(
      'Não consegui abrir o roteiro. Conecta na internet e tenta de novo.',
    )
  }
}

boot()
