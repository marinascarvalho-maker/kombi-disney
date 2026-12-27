import '@fontsource/nunito/latin-400.css'
import '@fontsource/nunito/latin-700.css'
import '@fontsource/nunito/latin-800.css'
import '@fontsource/fredoka/latin-600.css'
import '@fontsource/fredoka/latin-700.css'
import './styles.css'
import './familia.css'
import { buildIcs, downloadText, eventsFromDay, eventsFromReminders } from './lib/ics.js'
import { centerActiveTab, scrollPageToTop } from './lib/scroll.js'
import { asset } from './lib/text.js'
import { bindAppHeight } from './lib/viewport.js'
import { orlandoNow, orlandoWallToDate, tripPhase } from './lib/time.js'
import { METEO_TTL, parseForecast, readMeteoCache, writeMeteoCache } from './lib/weather.js'
import { clockLabel, pageTitle, renderApp, renderFatal } from './render.js'
import { renderMuralLightbox } from './mural.js'
import { familiaPageTitle, looksTabButton, renderLooks, renderLooksLightbox } from './familia-looks.js'
import { WISHLIST_PESSOAS, filtroWishlistOk, renderWishlist, wishlistTabButton } from './familia-wishlist.js'

const VIEWS = ['hoje', 'mural', 'lugares', 'chegar', 'lembretes', 'pessoas', 'casa', 'dicas', 'looks', 'wishlist']
const MEMBROS = ['todos', 'marina', 'gama', 'malu', 'mila', 'celina']
const state = {
  data: null,
  mural: null,
  muralDia: 'todos',
  muralFoto: '',
  muralFotoAlt: '',
  muralGaleria: [],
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
  dicasFilter: 'todas',
  personId: '',
  now: new Date(),
  simulated: null,
  privado: null,
  weather: null,
  done: new Set(),
  malaDone: new Set(),
  privDone: new Set(),
  dicaDone: new Set(),
  dicaSabor: {},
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
  looks: null,
  looksMode: 'dia',
  looksMember: 'todos',
  looksFoto: '',
  looksFotoAlt: '',
  looksGaleria: [],
  comprasDone: new Set(),
  comprasOff: new Set(),
  comprasOpen: false,
  wishlist: null,
  wishlistDone: new Set(),
  wishlistExtra: [],
  wishlistNome: '',
  wishlistPessoa: 'Marina',
  wishlistFilter: 'todos',
  menuOpen: false,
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
function loadWishlistExtra() {
  try {
    const value = JSON.parse(lsGet('kombi-familia-wishlist-extra') || '[]')
    if (!Array.isArray(value)) return []
    return value
      .filter((item) => item && typeof item.id === 'string' && typeof item.item === 'string')
      .map((item) => ({
        id: item.id,
        item: String(item.item).trim().slice(0, 80),
        pessoa: WISHLIST_PESSOAS.includes(item.pessoa) ? item.pessoa : 'Geral',
        manual: true,
      }))
      .filter((item) => item.id && item.item)
  } catch {
    return []
  }
}
function saveWishlistExtra() {
  lsSet('kombi-familia-wishlist-extra', JSON.stringify(state.wishlistExtra))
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
  state.deferred = false
  const search = document.getElementById('busca-chegar')
  const searchFocused = document.activeElement?.id === 'busca-chegar'
  const selStart = searchFocused ? search.selectionStart : null
  const selEnd = searchFocused ? search.selectionEnd : null
  const wishNome = document.getElementById('wishlist-nome')
  const wishFocused = document.activeElement?.id === 'wishlist-nome'
  const wishSelStart = wishFocused ? wishNome.selectionStart : null
  const wishSelEnd = wishFocused ? wishNome.selectionEnd : null
  const wishPessoaFocused = document.activeElement?.id === 'wishlist-pessoa'
  const key = [state.view, state.progGeral ? 1 : 0, state.dayIndex, state.lemTab, state.filter, state.chegarFilter, state.dicasFilter, state.personId, state.privado ? 1 : 0, state.looksMode, state.looksMember, state.comprasOpen ? 1 : 0, state.wishlistFilter, state.muralDia, state.muralFoto].join('|')
  const scroller = document.querySelector('.content')
  const keep = key === renderKey && scroller
  const y = keep || anchorDays ? scroller?.scrollTop || 0 : 0
  const windowY = window.scrollY || 0
  const windowX = window.scrollX || 0
  const daysBar = anchorDays ? document.querySelector('.days-wrap') : null
  const beforeTop = daysBar ? daysBar.getBoundingClientRect().top : null
  const familiaView = state.view === 'looks' || state.view === 'wishlist'
  const paintState = familiaView ? { ...state, view: 'hoje', progGeral: false } : state
  document.getElementById('app').innerHTML = renderApp(paintState)
  enhanceFamilia()
  renderKey = key
  const next = document.querySelector('.content')
  if ((keep || anchorDays) && next) next.scrollTop = y
  if (keep || anchorDays) window.scrollTo(windowX, windowY)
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
  if (wishFocused) {
    const nextNome = document.getElementById('wishlist-nome')
    if (nextNome) {
      nextNome.focus()
      if (wishSelStart != null) nextNome.setSelectionRange(wishSelStart, wishSelEnd)
    }
  } else if (wishPessoaFocused) {
    document.getElementById('wishlist-pessoa')?.focus()
  }
  if (!keep) {
    const chip = document.querySelector('.days [aria-pressed="true"]')
    const row = chip?.parentElement
    if (chip && row) {
      row.scrollLeft = chip.offsetLeft - row.clientWidth / 2 + chip.offsetWidth / 2
    }
  }
  if (state.view === 'looks' && state.looksMode === 'membro') {
    const chip = document.querySelector('.looks-membros [aria-pressed="true"]')
    const row = chip?.parentElement
    if (chip && row) {
      row.scrollLeft = Math.max(0, chip.offsetLeft - row.clientWidth / 2 + chip.offsetWidth / 2)
    }
  }
  if (state.focusPlace) {
    const id = state.focusPlace
    state.focusPlace = ''
    requestAnimationFrame(() => {
      document.getElementById(`place-${id}`)?.scrollIntoView({ block: 'start' })
    })
  }
  if (!keep) centerActiveTab()
  document.title = state.view === 'wishlist'
    ? 'Wishlist de Compras · Kombi Disney'
    : state.view === 'mural'
      ? 'Mural de Fotos e Diário de Viagem · Kombi Disney · Família'
      : familiaPageTitle(state, pageTitle(state).replace('Kombi Disney', 'Kombi Disney · Família'))
}

function enhanceFamilia() {
  const shell = document.querySelector('.app-shell')
  shell?.classList.add('familia-app')
  const tabbar = document.querySelector('.tabbar')
  if (tabbar && !tabbar.querySelector('[data-nav="looks"]')) {
    tabbar.insertAdjacentHTML('beforeend', looksTabButton(state.view === 'looks'))
  }
  if (tabbar && !tabbar.querySelector('[data-nav="wishlist"]')) {
    tabbar.insertAdjacentHTML('beforeend', wishlistTabButton(state.view === 'wishlist'))
  }
  const menuList = document.querySelector('.menu-list')
  if (menuList && !menuList.querySelector('[data-nav="looks"]')) {
    menuList.insertAdjacentHTML('beforeend', looksTabButton(state.view === 'looks'))
  }
  if (menuList && !menuList.querySelector('[data-nav="wishlist"]')) {
    menuList.insertAdjacentHTML('beforeend', wishlistTabButton(state.view === 'wishlist'))
  }
  if (state.view === 'looks' || state.view === 'wishlist') {
    document.querySelectorAll('.tabbar button, .menu-list button').forEach((btn) => {
      if (btn.dataset.nav === state.view) btn.setAttribute('aria-current', 'page')
      else btn.removeAttribute('aria-current')
    })
    const sheet = document.querySelector('.sheet')
    if (sheet) sheet.innerHTML = state.view === 'wishlist' ? renderWishlist(state) : renderLooks(state)
    shell?.setAttribute('data-view', state.view)
  }
  syncLooksLightbox()
  syncMuralLightbox()
}

function syncMuralLightbox() {
  document.querySelector('.mural-lightbox')?.remove()
  const lightbox = renderMuralLightbox(state)
  if (lightbox) document.body.insertAdjacentHTML('beforeend', lightbox)
}

function looksScroller() {
  return document.querySelector('.content')
}

function readLooksScroll() {
  const scroller = looksScroller()
  return {
    content: scroller?.scrollTop || 0,
    windowY: window.scrollY || 0,
    windowX: window.scrollX || 0,
  }
}

function restoreLooksScroll(pos) {
  const scroller = looksScroller()
  if (scroller) scroller.scrollTop = pos.content
  window.scrollTo(pos.windowX, pos.windowY)
}

function syncLooksLightbox() {
  document.querySelector('.looks-lightbox')?.remove()
  const lightbox = renderLooksLightbox(state)
  if (lightbox) document.body.insertAdjacentHTML('beforeend', lightbox)
}

function openLooksFoto(path, alt, galeria) {
  const pos = readLooksScroll()
  state.looksFoto = path
  state.looksFotoAlt = alt || 'Foto do look'
  state.looksGaleria = galeria
  syncLooksLightbox()
  restoreLooksScroll(pos)
  document.querySelector('.looks-lightbox-close')?.focus({ preventScroll: true })
  restoreLooksScroll(pos)
}

function closeLooksFoto() {
  const pos = readLooksScroll()
  const foto = state.looksFoto
  state.looksFoto = ''
  state.looksFotoAlt = ''
  state.looksGaleria = []
  syncLooksLightbox()
  restoreLooksScroll(pos)
  const trigger = [...document.querySelectorAll('[data-looks-foto]')].find((el) => el.dataset.looksFoto === foto)
  trigger?.focus({ preventScroll: true })
  restoreLooksScroll(pos)
}

function shiftLooksFoto(delta) {
  const pos = readLooksScroll()
  const galeria = state.looksGaleria || []
  if (galeria.length > 1) {
    const atual = Math.max(0, galeria.indexOf(state.looksFoto))
    const next = (atual + Number(delta) + galeria.length) % galeria.length
    state.looksFoto = galeria[next]
    state.looksFotoAlt = `Foto ${next + 1} de ${galeria.length}`
  }
  syncLooksLightbox()
  restoreLooksScroll(pos)
}

function closeMuralFotoState() {
  state.muralFoto = ''
  state.muralFotoAlt = ''
  state.muralGaleria = []
}

function openMuralFoto(path, alt, galeria) {
  state.muralFoto = path
  state.muralFotoAlt = alt || 'Foto do mural'
  state.muralGaleria = galeria
  render({ force: true })
  document.querySelector('.mural-lightbox-close')?.focus({ preventScroll: true })
}

function closeMuralFoto() {
  const foto = state.muralFoto
  closeMuralFotoState()
  render({ force: true })
  const trigger = [...document.querySelectorAll('[data-mural-foto]')].find((el) => el.dataset.muralFoto === foto)
  trigger?.focus({ preventScroll: true })
}

function shiftMuralFoto(delta) {
  const galeria = state.muralGaleria || []
  if (galeria.length > 1) {
    const atual = Math.max(0, galeria.indexOf(state.muralFoto))
    const next = (atual + Number(delta) + galeria.length) % galeria.length
    state.muralFoto = galeria[next]
    state.muralFotoAlt = `Foto ${next + 1} de ${galeria.length}`
  }
  render({ force: true })
  document.querySelector('.mural-lightbox-close')?.focus({ preventScroll: true })
}

function toggleSet(set, id, key) {
  if (set.has(id)) set.delete(id)
  else set.add(id)
  saveSet(key, set)
  render({ force: true })
}

function compraPadrao(id) {
  for (const grupo of state.looks?.compras || []) {
    const item = (grupo.itens || []).find((entry) => entry.id === id)
    if (item) return Boolean(item.resolvido)
  }
  return false
}

function toggleWishlist(id) {
  if (state.wishlistDone.has(id)) state.wishlistDone.delete(id)
  else state.wishlistDone.add(id)
  saveSet('kombi-familia-wishlist-feitos', state.wishlistDone)
  render({ force: true })
}

function addWishlistItem() {
  const nome = String(state.wishlistNome || '').trim().slice(0, 80)
  if (!nome) {
    document.getElementById('wishlist-nome')?.focus()
    return
  }
  const pessoa = WISHLIST_PESSOAS.includes(state.wishlistPessoa) ? state.wishlistPessoa : 'Geral'
  state.wishlistExtra.push({
    id: `extra-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    item: nome,
    pessoa,
    manual: true,
  })
  saveWishlistExtra()
  state.wishlistNome = ''
  render({ force: true })
  document.getElementById('wishlist-nome')?.focus()
}

function removeWishlistItem(id) {
  const before = state.wishlistExtra.length
  state.wishlistExtra = state.wishlistExtra.filter((item) => item.id !== id)
  if (state.wishlistExtra.length === before) return
  saveWishlistExtra()
  if (state.wishlistDone.has(id)) {
    state.wishlistDone.delete(id)
    saveSet('kombi-familia-wishlist-feitos', state.wishlistDone)
  }
  render({ force: true })
}

function toggleCompra(id) {
  const marcado = state.comprasDone.has(id) || (!state.comprasOff.has(id) && compraPadrao(id))
  if (marcado) {
    state.comprasDone.delete(id)
    state.comprasOff.add(id)
  } else {
    state.comprasOff.delete(id)
    state.comprasDone.add(id)
  }
  saveSet('kombi-familia-compras', state.comprasDone)
  saveSet('kombi-familia-compras-off', state.comprasOff)
  state.comprasOpen = true
  render({ force: true })
}

function shiftDay(delta) {
  const next = state.dayIndex + delta
  if (next < 0 || next >= state.data.dias.length) return
  state.dayIndex = next
  state.view = 'hoje'
  render({ force: true })
  scrollPageToTop()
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
  const endereco = state.chegar?.origem?.endereco || '16284 St Martin St, Clermont, FL 34714, USA'
  await copyText(endereco, (result) => {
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
  const target = event.target.closest('button[data-nav], button[data-day], [data-delta], [data-filter], [data-chegar-filter], [data-dicas-filter], [data-prog], [data-person], [data-done], [data-mala], [data-pdone], [data-dica-item], [data-dica-sabor], [data-lem], [data-ics], [data-install], [data-dismiss-install], [data-reload], [data-xl], [data-copy], [data-copy-endereco], [data-focus-place], [data-looks-mode], [data-looks-member], [data-looks-foto], [data-looks-foto-nav], [data-looks-close], [data-compra], [data-wishlist], [data-wishlist-remove], [data-wishlist-filter], [data-menu-open], [data-menu-close], [data-mural-dia], [data-mural-foto], [data-mural-foto-nav], [data-mural-close]')
  if (!target || !state.data) {
    if (target?.hasAttribute('data-reload')) location.reload()
    return
  }
  if (target.hasAttribute('data-menu-open')) {
    state.menuOpen = true
    render({ force: true })
    document.querySelector('.menu-close')?.focus()
    return
  }
  if (target.hasAttribute('data-menu-close')) {
    state.menuOpen = false
    render({ force: true })
    document.querySelector('.menu-btn')?.focus()
    return
  }
  if (target.hasAttribute('data-looks-close')) {
    closeLooksFoto()
    return
  }
  if (target.hasAttribute('data-mural-close')) {
    closeMuralFoto()
    return
  }
  if (target.dataset.muralFotoNav) {
    shiftMuralFoto(target.dataset.muralFotoNav)
    return
  }
  if (target.dataset.muralFoto) {
    openMuralFoto(
      target.dataset.muralFoto,
      target.dataset.muralAlt || 'Foto do mural',
      String(target.dataset.muralGaleria || target.dataset.muralFoto)
        .split('|')
        .map((item) => item.trim())
        .filter(Boolean),
    )
    return
  }
  if (target.dataset.muralDia) {
    state.view = 'mural'
    state.muralDia = target.dataset.muralDia === 'todos' || state.data.dias.some((day) => day.data === target.dataset.muralDia)
      ? target.dataset.muralDia
      : 'todos'
    render({ force: true })
    return
  }
  if (target.dataset.looksFotoNav) {
    shiftLooksFoto(target.dataset.looksFotoNav)
    return
  }
  if (target.dataset.looksFoto) {
    openLooksFoto(
      target.dataset.looksFoto,
      target.dataset.looksAlt || 'Foto do look',
      String(target.dataset.looksGaleria || target.dataset.looksFoto)
        .split('|')
        .map((item) => item.trim())
        .filter(Boolean),
    )
    return
  }
  if (target.dataset.looksMode) {
    state.view = 'looks'
    state.looksMode = target.dataset.looksMode === 'membro' ? 'membro' : 'dia'
    render({ force: true })
    return
  }
  if (target.dataset.looksMember) {
    state.view = 'looks'
    state.looksMode = 'membro'
    state.looksMember = MEMBROS.includes(target.dataset.looksMember) ? target.dataset.looksMember : 'todos'
    render({ force: true })
    return
  }
  if (target.dataset.compra) {
    toggleCompra(target.dataset.compra)
    return
  }
  if (target.dataset.wishlistRemove) {
    removeWishlistItem(target.dataset.wishlistRemove)
    return
  }
  if (target.dataset.wishlist) {
    toggleWishlist(target.dataset.wishlist)
    return
  }
  if (target.dataset.wishlistFilter) {
    state.view = 'wishlist'
    state.wishlistFilter = filtroWishlistOk(target.dataset.wishlistFilter)
    render({ force: true })
    return
  }
  if (target.dataset.nav) {
    const fromMenu = Boolean(target.closest('.menu-drawer'))
    if (VIEWS.includes(target.dataset.nav)) state.view = target.dataset.nav
    if (target.dataset.lem) state.lemTab = target.dataset.lem
    if (target.dataset.nav === 'hoje') state.progGeral = false
    if (target.dataset.nav === 'dicas' && target.dataset.dicasFilter) state.dicasFilter = target.dataset.dicasFilter
    if (target.dataset.nav !== 'looks') {
      state.looksFoto = ''
      state.looksFotoAlt = ''
      state.looksGaleria = []
    }
    if (target.dataset.nav !== 'mural') closeMuralFotoState()
    state.menuOpen = false
    render({ force: true })
    if (fromMenu) scrollPageToTop()
    centerActiveTab()
    return
  }
  if (target.dataset.dicasFilter) {
    state.dicasFilter = target.dataset.dicasFilter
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
    render({ force: true })
    scrollPageToTop()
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
  if (target.dataset.dicaItem) {
    toggleSet(state.dicaDone, target.dataset.dicaItem, 'kombi-dica-itens')
    return
  }
  if (target.dataset.dicaSabor) {
    const dicaId = target.dataset.dicaSabor
    const saborId = target.dataset.saborId || ''
    state.dicaSabor = { ...state.dicaSabor, [dicaId]: state.dicaSabor[dicaId] === saborId ? '' : saborId }
    lsSet('kombi-dica-sabor', JSON.stringify(state.dicaSabor))
    render({ force: true })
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
  if (target.hasAttribute('data-reload')) location.reload()
}

function onSubmit(event) {
  if (!(event.target instanceof HTMLFormElement)) return
  event.preventDefault()
  if (event.target.id === 'wishlist-form') addWishlistItem()
}

function onChange(event) {
  if (event.target?.id === 'wishlist-pessoa') {
    state.wishlistPessoa = WISHLIST_PESSOAS.includes(event.target.value) ? event.target.value : 'Geral'
    return
  }
  if (event.target?.name !== 'destino-casa') return
  state.housePlaceId = event.target.value
  render({ force: true })
}

function onTouchStart(event) {
  touch = null
  if (state.menuOpen || state.view !== 'hoje' || state.progGeral) return
  if (event.target.closest('.days, .tabbar, .tabbar-wrap, .menu-layer, input, textarea, select, a, button')) return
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

async function refreshLooks() {
  try {
    const res = await fetch(asset('looks-familia.json'), { cache: 'no-store' })
    if (!res.ok) return
    const data = await res.json()
    if (!data?.dias?.length || !data.membros?.length) return
    const before = JSON.stringify(state.looks)
    state.looks = data
    if (before !== JSON.stringify(data)) render()
  } catch {
    /* fica com a cópia que já está na tela */
  }
}

async function refreshWishlist() {
  try {
    const res = await fetch(asset('wishlist-familia.json'), { cache: 'no-store' })
    if (!res.ok) return
    const data = await res.json()
    if (!Array.isArray(data?.itens) || !data.itens.length) return
    const before = JSON.stringify(state.wishlist)
    state.wishlist = data
    if (before !== JSON.stringify(data)) render()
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
  document.body.addEventListener('click', (event) => {
    const lightbox = event.target.closest('.looks-lightbox')
    if (!lightbox) return
    if (event.target.closest('[data-looks-foto-nav]')) {
      onClick(event)
      return
    }
    if (event.target === lightbox || event.target.closest('[data-looks-close]')) {
      closeLooksFoto()
    }
  })
  document.body.addEventListener('click', (event) => {
    const lightbox = event.target.closest('.mural-lightbox')
    if (!lightbox) return
    if (event.target.closest('[data-mural-foto-nav]')) {
      onClick(event)
      return
    }
    if (event.target === lightbox || event.target.closest('[data-mural-close]')) {
      closeMuralFoto()
    }
  })
  document.body.addEventListener('toggle', (event) => {
    if (event.target?.matches?.('[data-compras-box]')) state.comprasOpen = event.target.open
  }, true)
  root.addEventListener('submit', onSubmit)
  root.addEventListener('change', onChange)
  root.addEventListener('input', (event) => {
    if (event.target?.id === 'wishlist-nome') {
      state.wishlistNome = event.target.value
      return
    }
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
    if (event.key === 'Escape' && state.menuOpen) {
      state.menuOpen = false
      render({ force: true })
      document.querySelector('.menu-btn')?.focus()
      return
    }
    if (!state.data || state.menuOpen || state.view !== 'hoje') return
    const tag = document.activeElement?.tagName
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
    if (event.key === 'ArrowRight') shiftDay(1)
    if (event.key === 'ArrowLeft') shiftDay(-1)
  })
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && state.looksFoto) {
      closeLooksFoto()
    }
    if (event.key === 'Escape' && state.muralFoto) {
      closeMuralFoto()
    }
    if (state.muralFoto && (event.key === 'ArrowRight' || event.key === 'ArrowLeft')) {
      shiftMuralFoto(event.key === 'ArrowRight' ? 1 : -1)
    }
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
    if (document.visibilityState === 'visible') {
      refreshViagem()
      refreshLooks()
      refreshWishlist()
    }
  })
}

async function boot() {
  bindAppHeight()
  state.standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true
  state.done = loadSet('kombi-feitos')
  state.malaDone = loadSet('kombi-mala')
  state.privDone = loadSet('kombi-priv-feitos')
  state.dicaDone = loadSet('kombi-dica-itens')
  try {
    const sabor = JSON.parse(lsGet('kombi-dica-sabor') || '{}')
    state.dicaSabor = sabor && typeof sabor === 'object' && !Array.isArray(sabor) ? sabor : {}
  } catch {
    state.dicaSabor = {}
  }
  state.xl = lsGet('kombi-xl') === '1'
  state.installHidden = lsGet('kombi-install-off') === '1'
  state.personId = lsGet('kombi-pessoa') || ''
  state.comprasDone = loadSet('kombi-familia-compras')
  state.comprasOff = loadSet('kombi-familia-compras-off')
  state.wishlistDone = loadSet('kombi-familia-wishlist-feitos')
  state.wishlistExtra = loadWishlistExtra()
  bind()
  registerSw()
  try {
    const [viagemRes, iconsRes, chegarRes, looksRes, wishlistRes, muralRes] = await Promise.all([
      fetch(asset('viagem.json'), { cache: 'no-store' }),
      fetch(asset('icons/icons.json')),
      fetch(asset('como-chegar.json'), { cache: 'no-store' }),
      fetch(asset('looks-familia.json'), { cache: 'no-store' }),
      fetch(asset('wishlist-familia.json'), { cache: 'no-store' }),
      fetch(asset('mural.json'), { cache: 'no-store' }),
    ])
    if (!viagemRes.ok) throw new Error('roteiro')
    state.data = await viagemRes.json()
    if (!state.data?.dias?.length || !state.data.viagem?.inicio) throw new Error('formato')
    state.icons = iconsRes.ok ? await iconsRes.json() : {}
    state.chegar = chegarRes.ok ? await chegarRes.json() : null
    state.looks = looksRes.ok ? await looksRes.json() : null
    state.wishlist = wishlistRes.ok ? await wishlistRes.json() : null
    state.mural = muralRes.ok ? await muralRes.json() : null
    if (state.personId && !state.data.participantes.some((p) => p.id === state.personId)) state.personId = ''
    const params = new URLSearchParams(location.search)
    const agora = params.get('agora')
    if (/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$/.test(agora || '')) {
      state.simulated = agora
      state.now = orlandoWallToDate(agora)
    }
    const tela = params.get('tela')
    if (VIEWS.includes(tela)) state.view = tela
    const modo = params.get('modo')
    if (modo === 'membro' || modo === 'dia') state.looksMode = modo
    const membro = params.get('membro')
    if (MEMBROS.includes(membro)) state.looksMember = membro
    const wishlistPessoa = params.get('wishlist')
    if (wishlistPessoa) state.wishlistFilter = filtroWishlistOk(wishlistPessoa)
    const today = orlandoNow(state.now).iso
    state.dayIndex = focusDay(state.data, today)
    const dia = params.get('dia')
    if (dia) {
      const index = state.data.dias.findIndex((day) => day.data === dia)
      if (index >= 0) state.dayIndex = index
      if (state.view === 'mural' && (dia === 'todos' || index >= 0)) state.muralDia = dia
    }
    if (!state.data.lugares.some((p) => p.id === state.housePlaceId)) {
      state.housePlaceId = state.data.lugares[0]?.id || ''
    }
    render({ force: true })
    loadWeather()
  } catch {
    document.getElementById('app').innerHTML = renderFatal(
      'Não consegui abrir o roteiro. Conecta na internet e tenta de novo.',
    )
  }
}

boot()
