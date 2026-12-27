import { clothingAdvice } from './lib/clothes.js'
import { distanceLine, fmtClock, nextItemIndex, currentItemIndex, openState } from './lib/hours.js'
import { attendance, findIconFile } from './lib/people.js'
import { asset, cap, esc, fillRoute, ingressoLabel, joinNames, safeIcon, safeMailto, safeTel, safeUrl, stableId, statusClass, statusLabel, titleCasePt } from './lib/text.js'
import { countdownLabel, formatLong, formatTemp, fortalezaNow, orlandoNow, reminderUrgency, tripPhase, URGENCY_LABEL } from './lib/time.js'
import { wmo } from './lib/weather.js'
import { renderMural } from './mural.js'

const LOGO = 'logo/logo-kombi-disney-v1-transparente.png'

const STICK = {
  feliz: 'icons/mickey/mickey-feliz.png',
  laco: 'icons/mickey/laco-minnie-vermelho.png',
  estrela: 'icons/mickey/estrela-amarela.png',
  coracao: 'icons/mickey/coracao-vermelho.png',
  luva: 'icons/mickey/luva-acenando.png',
  oculos: 'icons/mickey/mickey-oculos-de-sol.png',
}
const FALLBACK = [
  STICK.laco,
  STICK.coracao,
  STICK.estrela,
  STICK.luva,
  'icons/mickey/brilho.png',
  'icons/mickey/coracao-amarelo.png',
  'icons/mickey/estrela-amarela-2.png',
  'icons/mickey/laco-minnie-bolinhas.png',
]
const TABS = [
  ['hoje', 'Hoje', STICK.feliz],
  ['mural', 'Mural', STICK.coracao],
  ['dicas', 'Dicas', 'icons/mickey/brilho.png'],
  ['lugares', 'Lugares', STICK.estrela],
  ['chegar', 'Como Chegar', 'icons/mickey/mickey-bone-oculos.png'],
  ['lembretes', 'Lembretes', STICK.laco],
  ['pessoas', 'Turma', STICK.coracao],
  ['casa', 'Casa', STICK.luva],
]
const FILTERS = [
  { id: 'todos', label: 'Todos' },
  { id: 'parques', label: 'Parques', cats: ['parque'] },
  { id: 'compras', label: 'Compras', cats: ['compras'] },
  { id: 'restaurantes', label: 'Restaurantes', cats: ['comida'] },
  { id: 'passeios', label: 'Passeios', cats: ['parquinho', 'natal', 'evento', 'opcao'] },
  { id: 'missas', label: 'Missas', cats: ['missa'] },
]
const CAT = {
  parque: 'Parque',
  compras: 'Compras',
  comida: 'Restaurante',
  parquinho: 'Parquinho',
  natal: 'Natal',
  evento: 'Evento',
  opcao: 'Passeio',
  viagem: 'Viagem',
  missa: 'Missa Católica',
}
const PERIODO = {
  manhã: 'Manhã',
  tarde: 'Tarde',
  noite: 'Noite',
  'dia todo': 'Dia todo',
  antes: 'Antes',
  dia: 'De dia',
  almoço: 'Almoço',
  'fim da tarde': 'Fim da Tarde',
  'fim do dia': 'Fim do Dia',
}
const DOTS = ['#F46FB0', '#4FA8F0', '#FFD43B', '#3CC6C9', '#A98BE8', '#8ED23F']
const PEAK = 'Tempos de carro sem trânsito. No pico, conte mais 20% a 40%.'
const RANK = { atrasado: 0, hoje: 1, amanha: 2, breve: 3, livre: 4, futuro: 5 }

function img(path, alt = '') {
  const safe = safeIcon(path)
  if (!safe) return ''
  const hidden = alt ? '' : ' aria-hidden="true"'
  return `<img src="${esc(asset(safe))}" alt="${esc(alt)}"${hidden} />`
}

function catClass(categoria) {
  if (categoria === 'parque') return 'cat-parque'
  if (categoria === 'compras') return 'cat-compras'
  if (categoria === 'comida') return 'cat-comida'
  if (categoria === 'viagem') return 'cat-viagem'
  if (categoria === 'missa') return 'cat-missa'
  return 'cat-passeio'
}

function ingressoClass(text) {
  const value = String(text || '').toLowerCase()
  if (value.includes('já tem') || value.includes('inclu') || value.includes('grátis') || value.includes('gratis')) return 'chip-ok'
  if (value.includes('comprar') || value.includes('pagar')) return 'chip-buy'
  if (value.includes('reserv')) return 'chip-book'
  return 'chip-soft'
}

function mostraIngresso(ingresso) {
  if (!ingresso) return false
  return String(ingresso).trim().toLocaleLowerCase('pt-BR') !== 'já tem passagem'
}

function ingressoChip(ingresso) {
  if (!mostraIngresso(ingresso)) return ''
  return `<span class="chip ${ingressoClass(ingresso)}">${esc(ingressoLabel(ingresso))}</span>`
}

function ctx(state) {
  const orlando = orlandoNow(state.now)
  const fortaleza = fortalezaNow(state.now)
  const phase = tripPhase(orlando.iso, state.data.viagem.inicio, state.data.viagem.fim)
  const total = state.data.dias.length
  let diaNum = phase.dia || 1
  if (phase.phase === 'durante') {
    const idx = state.data.dias.findIndex((d) => d.data === orlando.iso)
    if (idx >= 0) diaNum = idx + 1
  }
  const person = state.data.participantes.find((p) => p.id === state.personId) || null
  const focus = focusIndex(state.data, phase, orlando.iso)
  return { orlando, fortaleza, phase, total, diaNum, person, focus, todayISO: orlando.iso, nowMin: orlando.minutes }
}

function focusIndex(data, phase, todayISO) {
  if (phase.phase === 'durante') {
    const i = data.dias.findIndex((d) => d.data === todayISO)
    if (i >= 0) return i
  }
  if (phase.phase === 'depois') return Math.max(0, data.dias.length - 1)
  return 0
}

export function pageTitle(state) {
  if (!state.data) return 'Kombi Disney'
  const c = ctx(state)
  if (state.view === 'lugares') return 'Lugares · Kombi Disney'
  if (state.view === 'chegar') return 'Como Chegar · Kombi Disney'
  if (state.view === 'lembretes') return 'Lembretes · Kombi Disney'
  if (state.view === 'pessoas') return 'A Turma · Kombi Disney'
  if (state.view === 'casa') return 'Casa · Kombi Disney'
  if (state.view === 'dicas') return 'Dicas da Viagem · Kombi Disney'
  if (state.view === 'mural') return 'Mural de Fotos e Diário de Viagem · Kombi Disney'
  if (state.view === 'hoje' && state.progGeral) return 'Programação Geral · Kombi Disney'
  if (c.phase.phase === 'antes') return `${titleCasePt(countdownLabel(c.phase.faltam))} · Kombi Disney`
  if (c.phase.phase === 'depois') return 'Viagem Concluída · Kombi Disney'
  return `Dia ${c.diaNum} de ${c.total} · Kombi Disney`
}

function clockText(c) {
  return `Orlando ${fmtClock(c.orlando.hhmm)} · Fortaleza ${fmtClock(c.fortaleza.hhmm)}`
}

function simText(simulated) {
  const [date, time] = String(simulated).split('T')
  const [y, m, d] = date.split('-')
  const base = `${d}/${m}/${y}`
  return time ? `${base}, ${fmtClock(time)}` : base
}

function shortDate(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || '')) return iso || ''
  const [, m, d] = iso.split('-')
  return `${Number(d)}/${m}`
}

function placeById(data, id) {
  if (!id) return null
  return data.lugares.find((p) => p.id === id) || null
}

function mapButtons(rotas, label) {
  if (!rotas) return ''
  const specs = [
    ['google', 'Google', 'Abrir no Google Maps'],
    ['waze', 'Waze', 'Abrir no Waze'],
    ['apple', 'Apple', 'Abrir no Apple Maps'],
  ]
  const links = specs
    .map(([key, name, aria]) => {
      const href = safeUrl(rotas[key])
      if (!href) return ''
      return `<a class="map-btn ${key}" href="${esc(href)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(aria)}">${name}</a>`
    })
    .join('')
  if (!links) return ''
  return `<div class="maps">${label ? `<p class="maps-label">${esc(label)}</p>` : ''}<div class="map-row">${links}</div></div>`
}

function routesFromHouse(privado, place) {
  const tpl = privado?.casa?.modelo_rotas_da_casa
  if (!tpl || place?.lat == null || place?.lng == null) return null
  const rotas = {
    google: fillRoute(tpl.google, place.lat, place.lng),
    waze: fillRoute(tpl.waze, place.lat, place.lng),
    apple: fillRoute(tpl.apple, place.lat, place.lng),
  }
  if (!rotas.google && !rotas.waze && !rotas.apple) return null
  return rotas
}

function hoursClass(kind) {
  if (kind === 'open') return 'hours-open'
  if (kind === 'closed') return 'hours-closed'
  if (kind === 'soon') return 'hours-soon'
  return 'hours-unknown'
}

function clockFromIso(value) {
  const match = /T(\d{2}):(\d{2})/.exec(String(value || ''))
  return match ? fmtClock(`${match[1]}:${match[2]}`) : ''
}

function reminderModels(data, todayISO, done) {
  return (data.lembretes || [])
    .map((item) => {
      const id = stableId('lem-', [item.data, item.texto])
      const urgency = reminderUrgency(item.data, todayISO)
      return { ...item, id, urgency, done: done.has(id) }
    })
    .sort((a, b) => {
      if (RANK[a.urgency] !== RANK[b.urgency]) return RANK[a.urgency] - RANK[b.urgency]
      return String(a.data).localeCompare(String(b.data))
    })
}

function whenLabel(item) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(item.data || '')) return cap(String(item.data || ''))
  const nice = formatLong(item.data, { weekday: false, year: false })
  const tag = URGENCY_LABEL[item.urgency] || ''
  return tag ? `${tag} · ${nice}` : cap(nice)
}

function renderChecks(items, attr) {
  if (!items.length) return '<p class="fine">Nada por aqui.</p>'
  return items
    .map((item) => {
      const whenClass = item.urgency === 'atrasado' && !item.done ? ' tag-atrasado' : ''
      return `<button type="button" class="check${item.done ? ' is-on' : ''}" ${attr}="${esc(item.id)}" aria-pressed="${item.done ? 'true' : 'false'}">
        <span class="box" aria-hidden="true">${item.done ? '✓' : ''}</span>
        <span class="check-text">
          <span class="check-when${whenClass}">${esc(whenLabel(item))}</span>
          ${item.emoji ? `${esc(item.emoji)} ` : ''}${esc(item.texto)}
        </span>
      </button>`
    })
    .join('')
}

function renderTop(state, c) {
  const who = c.person ? `Olá, ${c.person.apelido}` : 'Quem É Você?'
  const sim = state.simulated
    ? `<p class="sim">Data simulada: ${esc(simText(state.simulated))}. <a href="${esc(clearSim())}">Ver hoje de verdade</a></p>`
    : ''
  const menuOpen = Boolean(state.menuOpen)
  return `<header class="top">
    <div class="top-text">
      <p class="clock" data-clock>${esc(clockText(c))}</p>
      <button type="button" class="who" data-nav="pessoas">${esc(who)}</button>
      ${sim}
    </div>
    <button type="button" class="menu-btn" data-menu-open aria-label="Abrir Menu" aria-expanded="${menuOpen ? 'true' : 'false'}" aria-controls="menu-secoes">☰</button>
  </header>`
}

function clearSim() {
  const url = new URL(location.href)
  url.searchParams.delete('agora')
  url.searchParams.delete('tela')
  url.searchParams.delete('dia')
  return `${url.pathname}${url.search}${url.hash}`
}

function tabButtons(state) {
  return TABS.map(([id, label, icon]) => {
    const on = state.view === id ? ' aria-current="page"' : ''
    return `<button type="button" data-nav="${id}"${on}>${img(icon)}<span>${label}</span></button>`
  }).join('')
}

function renderTabs(state) {
  return `<div class="tabbar-wrap"><nav class="tabbar" aria-label="Seções">${tabButtons(state)}</nav></div>`
}

function renderMenu(state) {
  if (!state.menuOpen) return ''
  return `<div class="menu-layer">
    <button type="button" class="menu-backdrop" data-menu-close aria-label="Fechar Menu"></button>
    <aside class="menu-drawer" id="menu-secoes" role="dialog" aria-modal="true" aria-label="Menu">
      <div class="menu-head">
        <h2>Menu</h2>
        <button type="button" class="menu-close" data-menu-close aria-label="Fechar Menu">×</button>
      </div>
      <nav class="menu-list" aria-label="Seções">${tabButtons(state)}</nav>
    </aside>
  </div>`
}

function renderDayChips(state, c) {
  const chips = state.data.dias
    .map((day, i) => {
      const on = i === state.dayIndex
      const today = day.data === c.todayISO
      const label = `${today ? 'Hoje, ' : ''}${day.dia_semana}, ${formatLong(day.data, { year: false, weekday: false })}, ${day.titulo}`
      return `<button type="button" class="day-chip${today ? ' is-today' : ''}" data-day="${i}" aria-pressed="${on ? 'true' : 'false'}" aria-label="${esc(label)}">
          <span class="dow">${esc(cap(day.dia_semana))}</span>
        <span class="dn">${Number(day.data.slice(8))}</span>
      </button>`
    })
    .join('')
  return `<div class="days-wrap"><div class="days" aria-label="Dias da viagem">${chips}</div></div>`
}

function renderWeather(day, state) {
  const normal = day.clima_normal || {}
  const daily = state.weather?.daily
  const live = daily?.[day.data] || null
  const fresh = !!state.weather?.fresh && !!live
  const max = live && typeof live.max === 'number' ? live.max : normal.max_media
  const min = live && typeof live.min === 'number' ? live.min : normal.min_media
  const rainPct = live && typeof live.rain === 'number' ? live.rain : null
  const tips = clothingAdvice(state.data.mala_frio?.regra_roupa_por_temperatura, { max, min, rainPct })
  let kicker = 'Média de 11 Anos'
  if (live && fresh) kicker = 'Previsão ao Vivo'
  else if (live) kicker = 'Previsão Salva Neste Celular'
  const sky = live ? wmo(live.code) : null
  const ano = normal.ano_passado
  const sun = [clockFromIso(live?.sunrise), clockFromIso(live?.sunset)].filter(Boolean)
  const gap = daily && !live ? '<p class="fine">A previsão de 16 dias ainda não cobre este dia.</p>' : ''
  const fail = state.weather?.failed && !live ? '<p class="fine">Sem previsão ao vivo agora.</p>' : ''
  const clothes = tips.length ? `<p class="clothes">Roupa: ${esc(cap(tips.join(' + ')))}</p>` : ''
  const anoLine = ano
    ? `<p class="fine">Ano passado: máx ${esc(formatTemp(ano.max))} · mín ${esc(formatTemp(ano.min))} · ${esc(String(ano.chuva_mm))} mm</p>`
    : ''
  const recorde =
    typeof normal.min_recorde_10a === 'number'
      ? `<p class="fine">Em ${esc(String(normal.anos || 11))} anos, este dia já teve de ${esc(formatTemp(normal.min_recorde_10a))} a ${esc(formatTemp(normal.max_recorde_10a))}.</p>`
      : ''
  const rain = rainPct != null ? ` · chuva ${esc(String(Math.round(rainPct)))}%` : ''
  const skyLine = sky ? `<p>${esc(sky[1])} ${esc(sky[0])}${rain}</p>` : ''
  const sunLine = sun.length === 2 ? `<p class="fine">Nascer do sol ${esc(sun[0])} · pôr do sol ${esc(sun[1])}</p>` : ''
  return `<section class="weather" aria-label="Clima">
    <p class="kicker">${esc(kicker)}</p>
    <p class="temps"><strong>${esc(formatTemp(max))}</strong> máx · <strong>${esc(formatTemp(min))}</strong> mín</p>
    ${skyLine}
    ${clothes}
    ${anoLine}
    ${recorde}
    ${sunLine}
    ${gap}
    ${fail}
  </section>`
}

function renderPlaceBits(place, day, state, c, { dated = true } = {}) {
  if (!place) return ''
  const horas = dated ? place.horarios?.[day.data] : null
  const isToday = dated && day?.data === c.todayISO
  const st = dated
    ? horas
      ? openState(horas, c.nowMin, isToday)
      : { text: 'Horário a confirmar', kind: 'unknown' }
    : null
  const house = routesFromHouse(state.privado, place)
  const publicLabel = house ? 'Da Onde Você Está' : ''
  const dist = distanceLine(place.da_casa)
  const tel = safeTel(place.telefone_publico)
  const site = safeUrl(place.site)
  return `<p class="fine">${esc(dist)}</p>
    ${st ? `<p class="hours ${hoursClass(st.kind)}">${esc(st.text)}</p>` : ''}
    ${horas?.obs ? `<p class="fine">${esc(horas.obs)}</p>` : ''}
    ${tel ? `<p><a href="${esc(tel)}">${esc(place.telefone_publico)}</a></p>` : ''}
    ${site ? `<p><a class="text-link" href="${esc(site)}" target="_blank" rel="noopener noreferrer">Site</a></p>` : ''}
    ${mapButtons(place.rotas, publicLabel)}
    ${house ? mapButtons(house, 'Saindo da Casa') : ''}
    ${horas?.fonte ? `<details class="fonte"><summary>Fonte do Horário</summary><p class="fine">${esc(horas.fonte)}</p></details>` : ''}`
}

function isMenuUrl(url) {
  return /\/menus?\//i.test(url) || /universalorlando\.com\/.+\/dining\//i.test(url)
}

function itemLinkLabel(item, url) {
  if (item.link_rotulo) return item.link_rotulo
  if (isMenuUrl(url)) return 'Ver Cardápio Oficial'
  return 'Abrir link'
}

function renderItemLink(item) {
  const link = safeUrl(item.link)
  if (!link) return ''
  const label = itemLinkLabel(item, link)
  const menu = label === 'Ver Cardápio Oficial' || isMenuUrl(link)
  const cls = menu ? 'cardapio-btn' : 'text-link'
  return `<p><a class="${cls}" href="${esc(link)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a></p>`
}

function renderItem(item, index, day, state, c, marks) {
  const place = placeById(state.data, item.lugar)
  const mark = marks.get(index) || ''
  const who = attendance(item, day, state.personId)
  const alerta = item.categoria === 'alerta'
  const classes = ['item', alerta && 'is-alerta', mark && `is-${mark}`, who === 'in' ? 'is-in' : '', who === 'out' ? 'is-out' : '']
    .filter(Boolean)
    .join(' ')
  const ribbon = alerta
    ? '<p class="ribbon ribbon-alerta">Atenção</p>'
    : mark === 'next' ? '<p class="ribbon">A Seguir</p>' : mark === 'now' ? '<p class="ribbon">Agora</p>' : ''
  const when = item.hora ? fmtClock(item.hora) : PERIODO[item.periodo] || '—'
  const leg = state.data.status_legenda?.[item.status] || item.status
  const names = whoNames(item, state.data)
  const pastChip = mark === 'past' ? '<span class="chip chip-soft">Já Passou</span>' : ''
  const youChip =
    who === 'in' ? '<span class="chip chip-you">Você Vai</span>' : who === 'out' ? '<span class="chip chip-out">Sem Você</span>' : ''
  return `<article class="${classes}">
    ${ribbon}
    <div class="item-grid">
      <time class="when" datetime="${esc(item.hora || '')}">${esc(when)}</time>
      <div>
        <h3><span class="emo">${esc(item.emoji || '')}</span>${esc(titleCasePt(item.nome))}</h3>
        <div class="chips">
          ${item.status ? `<span class="chip ${statusClass(item.status)}" title="${esc(titleCasePt(leg))}">${esc(statusLabel(item.status))}</span>` : ''}
          ${ingressoChip(item.ingresso)}
          ${pastChip}
          ${youChip}
        </div>
        ${item.detalhe ? `<p>${esc(item.detalhe)}</p>` : ''}
        ${item.quem_texto ? `<p class="fine">${esc(item.quem_texto)}</p>` : names ? `<p class="fine">Com ${esc(names)}</p>` : ''}
        ${renderItemLink(item)}
        ${renderPlaceBits(place, day, state, c)}
      </div>
    </div>
  </article>`
}

function whoNames(item, data) {
  if (!item.quem?.length || item.quem_texto) return ''
  const names = item.quem.map((id) => data.participantes.find((p) => p.id === id)?.apelido || id)
  if (names.length > 5) return `${names.length} pessoas`
  return joinNames(names)
}

function itemMarks(day, c) {
  const marks = new Map()
  if (day.data !== c.todayISO) return marks
  const next = nextItemIndex(day.itens, c.nowMin)
  const current = currentItemIndex(day.itens, c.nowMin)
  if (next >= 0) marks.set(next, 'next')
  if (current >= 0 && current !== next) marks.set(current, 'now')
  day.itens.forEach((item, i) => {
    if (marks.has(i)) return
    const mins = item.hora && /^\d{2}:\d{2}$/.test(item.hora) ? true : false
    if (!mins) return
    const [h, m] = item.hora.split(':').map(Number)
    if (h * 60 + m < c.nowMin) marks.set(i, 'past')
  })
  return marks
}

function nextBanner(day, c) {
  if (day.data !== c.todayISO) return { html: '', name: '' }
  const idx = nextItemIndex(day.itens, c.nowMin)
  if (idx < 0) {
    const anyTimed = day.itens.some((item) => item.hora)
    if (!anyTimed) return { html: '', name: '' }
    return {
      html: '<p class="next-banner"><span>Hoje</span><strong>Os Horários de Hoje Já Passaram</strong></p>',
      name: '',
    }
  }
  const item = day.itens[idx]
  const when = item.hora ? fmtClock(item.hora) : ''
  return {
    html: `<p class="next-banner" data-next-name="${esc(item.nome)}"><span>A Seguir${when ? ` · ${esc(when)}` : ''}</span><strong>${esc(item.emoji || '')} ${esc(titleCasePt(item.nome))}</strong></p>`,
    name: item.nome,
  }
}

const APRESENTACAO = 'apresentacao-kombi-disney.html'
const APRESENTACAO_ARQUIVO = 'Apresentacao-Kombi-Disney-Orlando.html'

function renderApresentacao() {
  const href = esc(asset(APRESENTACAO))
  return `<a class="text-btn" href="${href}" target="_blank" rel="noopener">Abrir Apresentação Interativa da Viagem</a>
    <a class="text-btn" href="${href}" download="${APRESENTACAO_ARQUIVO}">Baixar Apresentação (Arquivo Offline)</a>`
}

function renderSchedule(day, state, c) {
  const look = day.look_do_dia
  const marks = itemMarks(day, c)
  const notes = (day.lembretes_do_dia || []).map((text) => `<li>${esc(text)}</li>`).join('')
  const you = c.person
    ? `<p class="you-line">Roteiro de <strong>${esc(c.person.apelido)}</strong>. Itens com “Sem Você” não incluem essa pessoa. <button type="button" class="text-btn" data-nav="pessoas">Trocar</button></p>`
    : ''
  const items = day.itens.map((item, i) => renderItem(item, i, day, state, c, marks)).join('')
  const last = state.data.dias.length - 1
  return `${look ? `<p class="look"><span>Look do Dia</span>${esc(look.emoji || '')} ${esc(titleCasePt(look.texto || ''))}</p>` : ''}
    ${renderDayChips(state, c)}
    ${renderWeather(day, state)}
    ${you}
    ${notes ? `<ul class="notes">${notes}</ul>` : ''}
    ${day.data === '2026-12-28' ? renderSnackMagic(state) : ''}
    ${items}
    <p class="fine peak">${esc(PEAK)}</p>
    <div class="day-nav">
      <button type="button" data-delta="-1" ${state.dayIndex === 0 ? 'disabled' : ''}>Dia Anterior</button>
      <button type="button" data-delta="1" ${state.dayIndex === last ? 'disabled' : ''}>Próximo Dia</button>
    </div>
    <button type="button" class="text-btn" data-ics="dia">Adicionar Este Dia ao Calendário</button>
    <button type="button" class="text-btn" data-nav="lembretes" data-lem="uteis">Como Instalar no Celular</button>
    ${renderApresentacao()}`
}

function backLabel(phase) {
  if (phase.phase === 'antes') return 'Voltar para a Contagem'
  if (phase.phase === 'depois') return 'Voltar para o Fim da Viagem'
  return 'Voltar para Hoje'
}

function renderHoje(state, c) {
  const day = state.data.dias[state.dayIndex] || state.data.dias[0]
  const onFocus = state.dayIndex === c.focus
  const banner = nextBanner(day, c)
  const phaseLine =
    c.phase.phase === 'antes'
      ? titleCasePt(countdownLabel(c.phase.faltam))
      : c.phase.phase === 'depois'
        ? 'Viagem Concluída'
        : `Dia ${c.diaNum} de ${c.total}`
  const dates = `${cap(formatLong(state.data.viagem.inicio))} a ${cap(formatLong(state.data.viagem.fim))}`

  let hero = ''
  if (c.phase.phase === 'antes' && onFocus) {
    hero = `<section class="hero hero-home">
      <p class="kicker">A Viagem Começa em</p>
      <div class="count-row">
        ${img(STICK.laco)}
        <p class="num" aria-hidden="true">${c.phase.faltam}</p>
        ${img(STICK.estrela)}
      </div>
      <h1>${esc(titleCasePt(countdownLabel(c.phase.faltam)))}</h1>
      <p class="lede">${esc(dates)}</p>
      <p class="lede">${esc(String(state.data.viagem.total_pessoas))} pessoas · Orlando</p>
    </section>`
  } else if (c.phase.phase === 'depois' && onFocus) {
    hero = `<section class="hero hero-done">
      <div class="count-row">${img(STICK.coracao)}${img(STICK.feliz)}${img(STICK.laco)}</div>
      <h1>Viagem Concluída</h1>
      <p class="lede">Foram ${c.total} dias em Orlando, com ${esc(String(state.data.viagem.total_pessoas))} pessoas. O roteiro continua aqui.</p>
    </section>`
  } else if (c.phase.phase === 'durante' && onFocus) {
    hero = `<section class="hero hero-day">
      <p class="kicker">Hoje</p>
      <h1>Dia ${c.diaNum} de ${c.total}</h1>
      <p class="lede">${esc(cap(formatLong(day.data, { year: false })))}</p>
      <p class="day-name">${esc(titleCasePt(day.titulo))}</p>
      ${banner.html}
    </section>`
  } else {
    hero = `<section class="hero hero-day">
      <p class="kicker">${esc(phaseLine)}</p>
      <h1>${esc(titleCasePt(day.titulo))}</h1>
      <p class="lede">${esc(cap(formatLong(day.data, { year: false })))}</p>
      ${day.data === c.todayISO ? banner.html : ''}
    </section>`
  }

  const slim = onFocus
    ? ''
    : `<p class="slim"><span>${esc(phaseLine)}</span><button type="button" data-day="${c.focus}">${esc(backLabel(c.phase))}</button></p>`

  const upcoming =
    c.phase.phase === 'antes' && onFocus
      ? `${renderInstall(state, false)}<h2 class="day-name">Primeiro Dia · ${esc(titleCasePt(day.titulo))}</h2>`
      : ''

  const revisit = c.phase.phase === 'depois' && onFocus ? `<h2 class="day-name">Último Dia · ${esc(titleCasePt(day.titulo))}</h2>` : ''
  const shortcut = onFocus
    ? '<p class="prog-shortcut"><button type="button" class="btn-red" data-prog="geral">Ver Programação Geral</button></p>'
    : ''
  const selector = renderProgSwitch(state)

  const poster = `<img class="poster" src="${esc(asset('kombi-disney-banner.jpg'))}" alt="Kombi Disney" />`
  if (state.progGeral) return `${poster}${selector}${renderProgramacaoGeral(state)}`
  return `${poster}${selector}${hero}${slim}${shortcut}${upcoming}${revisit}${renderSchedule(day, state, c)}`
}

function renderProgSwitch(state) {
  const geral = Boolean(state.progGeral)
  return `<div class="prog-switch" role="tablist" aria-label="Modo da Programação">
    <button type="button" role="tab" data-prog="dia" aria-selected="${geral ? 'false' : 'true'}">Por Dia</button>
    <button type="button" role="tab" data-prog="geral" aria-selected="${geral ? 'true' : 'false'}">Programação Geral</button>
  </div>`
}

function periodoBloco(periodo) {
  if (periodo === 'antes' || periodo === 'manhã') return 'Manhã'
  if (periodo === 'noite' || periodo === 'fim do dia') return 'Noite'
  return 'Tarde'
}

function renderProgramacaoGeral(state) {
  const days = state.data.dias.map((day, index) => {
    const look = day.look_do_dia
    const groups = { Manhã: [], Tarde: [], Noite: [] }
    for (const item of day.itens || []) groups[periodoBloco(item.periodo)].push(item)
    const blocks = ['Manhã', 'Tarde', 'Noite']
      .filter((name) => groups[name].length)
      .map((name) => {
        const rows = groups[name].map((item) => {
          const when = item.hora ? fmtClock(item.hora) : PERIODO[item.periodo] || name
          return `<li class="prog-item${item.categoria === 'alerta' ? ' is-alerta' : ''}">
            <time>${esc(when)}</time>
            <div>
              <p class="prog-name">${esc(item.emoji || '')} ${esc(titleCasePt(item.nome))}</p>
              <div class="chips">
                ${item.status ? `<span class="chip ${statusClass(item.status)}">${esc(statusLabel(item.status))}</span>` : ''}
                ${ingressoChip(item.ingresso)}
              </div>
              ${renderItemLink(item)}
            </div>
          </li>`
        }).join('')
        return `<h3>${name}</h3><ul class="prog-list">${rows}</ul>`
      })
      .join('')
    const lookText = look ? `${look.emoji || ''} ${titleCasePt(look.texto || '')}`.trim() : 'Livre'
    const tone = (index + 1) % 2 === 1 ? 'prog-day-odd' : 'prog-day-even'
    return `<article class="card prog-day ${tone}">
      <p class="prog-date">${esc(titleCasePt(formatLong(day.data, { year: false })))}</p>
      <h2>${esc(titleCasePt(day.titulo))}</h2>
      <p class="look"><span>Look do Dia</span>${esc(lookText)}</p>
      ${blocks}
    </article>`
  }).join('')
  return `<div class="title-row">${img(STICK.feliz)}<h1>Programação Geral</h1></div>
    <p>Do dia 26/12 ao dia 07/01, em sequência.</p>
    ${days}
    ${renderApresentacao()}`
}

function relevantHour(place, todayISO) {
  const entries = Object.entries(place.horarios || {}).sort(([a], [b]) => a.localeCompare(b))
  if (!entries.length) return null
  return entries.find(([date]) => date >= todayISO) || entries[entries.length - 1]
}

function renderPlaces(state, c) {
  const filter = FILTERS.find((item) => item.id === state.filter) || FILTERS[0]
  const savedLater = state.data.lugares.filter((place) => place.fora_da_programacao)
  const places = state.data.lugares.filter((place) => {
    if (place.fora_da_programacao || place.categoria === 'missa') return false
    if (filter.id === 'todos') return true
    return filter.cats.includes(place.categoria)
  })
  const missas = state.data.lugares.filter((place) => {
    if (place.categoria !== 'missa' || place.fora_da_programacao) return false
    return filter.id === 'todos' || filter.id === 'missas'
  })
  const listed = state.data.lugares.filter((place) => !place.fora_da_programacao)
  const chips = FILTERS.map((item) => {
    const count =
      item.id === 'todos'
        ? listed.length
        : listed.filter((place) => item.cats.includes(place.categoria)).length
    const on = item.id === filter.id
    return `<button type="button" class="filter f-${item.id}" data-filter="${item.id}" aria-pressed="${on ? 'true' : 'false'}">${esc(item.label)} ${count}</button>`
  }).join('')
  const cards = places
    .map((place) => {
      const entry = relevantHour(place, c.todayISO)
      const extra = (state.data.opcoes_extras || []).find((item) => item.lugar === place.id)
      let hours = '<p class="hours hours-unknown">Horário a confirmar</p>'
      let fonte = ''
      let obs = ''
      if (entry) {
        const [date, horas] = entry
        const st = openState(horas, c.nowMin, date === c.todayISO)
        const prefix = date === c.todayISO ? '' : `${shortDate(date)} · `
        hours = `<p class="hours ${hoursClass(st.kind)}">${esc(prefix + st.text)}</p>`
        if (horas.obs) obs = `<p class="fine">${esc(horas.obs)}</p>`
        if (horas.fonte) fonte = `<details class="fonte"><summary>Fonte do Horário</summary><p class="fine">${esc(horas.fonte)}</p></details>`
      }
      const house = routesFromHouse(state.privado, place)
      return `<article class="card ${catClass(place.categoria)}" id="place-${esc(place.id)}">
        <p class="kicker">${esc(CAT[place.categoria] || place.categoria)} ${esc(place.emoji || '')}</p>
        ${place.fora_da_programacao ? '<p class="chip chip-soft">Fora da Programação</p>' : ''}
        <h2>${esc(titleCasePt(place.nome))}</h2>
        <p class="fine">${esc(distanceLine(place.da_casa))}</p>
        ${place.endereco ? `<p>${esc(place.endereco)}</p>` : ''}
        ${hours}
        ${obs}
        ${extra?.quando ? `<p><strong>Quando:</strong> ${esc(extra.quando)}</p>` : ''}
        ${extra?.preco ? `<p><strong>Preço:</strong> ${esc(extra.preco)}</p>` : ''}
        ${place.obs ? `<p class="fine">${esc(place.obs)}</p>` : ''}
        ${mapButtons(place.rotas, house ? 'Da Onde Você Está' : '')}
        ${house ? mapButtons(house, 'Saindo da Casa') : ''}
        ${safeUrl(place.site) ? `<p><a href="${esc(safeUrl(place.site))}" target="_blank" rel="noopener noreferrer">Site</a></p>` : ''}
        ${fonte}
      </article>`
    })
    .join('')
  const missaCards = missas
    .map((place) => {
      const entry = relevantHour(place, c.todayISO)
      const house = routesFromHouse(state.privado, place)
      let hours = ''
      let fonte = ''
      let obs = ''
      if (entry) {
        const [date, horas] = entry
        if (horas.obs) obs = `<p class="fine">${esc(shortDate(date))} · ${esc(horas.obs)}</p>`
        if (horas.fonte) fonte = `<details class="fonte"><summary>Fonte do Horário</summary><p class="fine">${esc(horas.fonte)}</p></details>`
      }
      const tel = safeTel(place.telefone_publico)
      return `<article class="card ${catClass(place.categoria)}" id="place-${esc(place.id)}">
        <p class="kicker">${esc(CAT[place.categoria] || place.categoria)} ${esc(place.emoji || '')}</p>
        <h2>${esc(titleCasePt(place.nome))}</h2>
        <p class="fine">${esc(distanceLine(place.da_casa))}</p>
        ${place.endereco ? `<p>${esc(place.endereco)}</p>` : ''}
        ${hours}
        ${obs}
        ${place.obs ? `<p class="fine">${esc(place.obs)}</p>` : ''}
        ${tel ? `<p><a href="${esc(tel)}">${esc(place.telefone_publico)}</a></p>` : ''}
        ${mapButtons(place.rotas, house ? 'Da Onde Você Está' : '')}
        ${house ? mapButtons(house, 'Saindo da Casa') : ''}
        ${safeUrl(place.site) ? `<p><a href="${esc(safeUrl(place.site))}" target="_blank" rel="noopener noreferrer">Horários da Missa</a></p>` : ''}
        ${fonte}
      </article>`
    })
    .join('')
  const missaBlock = missas.length ? `<h2 class="chegar-cat">Missas Católicas</h2>${missaCards}` : ''
  const empty = places.length || missas.length ? `${cards}${missaBlock}` : '<p class="card">Nenhum lugar nesse filtro.</p>'
  const laterCards = savedLater
    .map((place) => {
      const house = routesFromHouse(state.privado, place)
      return `<article class="card ${catClass(place.categoria)}" id="place-${esc(place.id)}">
        <p class="kicker">${esc(CAT[place.categoria] || place.categoria)} ${esc(place.emoji || '')}</p>
        <p><span class="chip chip-soft">Fora da Programação</span></p>
        <h2>${esc(titleCasePt(place.nome))}</h2>
        <p class="fine">${esc(distanceLine(place.da_casa))}</p>
        ${place.endereco ? `<p>${esc(place.endereco)}</p>` : ''}
        ${place.obs ? `<p class="fine">${esc(place.obs)}</p>` : ''}
        ${mapButtons(place.rotas, house ? 'Da Onde Você Está' : '')}
        ${house ? mapButtons(house, 'Saindo da Casa') : ''}
        ${safeUrl(place.site) ? `<p><a href="${esc(safeUrl(place.site))}" target="_blank" rel="noopener noreferrer">Site</a></p>` : ''}
      </article>`
    })
    .join('')
  const later = savedLater.length
    ? `<h2 class="chegar-cat">Opções para Incluir Depois (Fora da Programação)</h2>${laterCards}`
    : ''
  return `<div class="title-row">${img(STICK.estrela)}<h1>Lugares</h1></div>
    <p>${esc(PEAK)} A distância é a partir da casa. Os botões de rota abrem a partir de onde você está.</p>
    <div class="filters" aria-label="Filtros">${chips}</div>
    ${empty}
    ${later}`
}

function renderInstall(state, force) {
  if (state.standalone) return ''
  if (!force && state.installHidden) return ''
  const button = state.installEvent ? '<button type="button" class="btn-red" data-install>Instalar o App</button>' : ''
  const dismiss = force ? '' : '<button type="button" class="btn-ghost" data-dismiss-install>Agora Não</button>'
  return `<section class="card install">
    <h2>Como Instalar</h2>
    <p>Funciona offline depois de abrir uma vez com internet.</p>
    ${button}
    <p><strong>iPhone:</strong> toque em Compartilhar e depois em Adicionar à Tela de Início.</p>
    <p><strong>Android:</strong> abra o menu do Chrome (⋮) e toque em Instalar app ou Adicionar à tela inicial.</p>
    ${dismiss}
  </section>`
}

function renderLembretes(state, c) {
  const tab = state.lemTab || 'lembretes'
  const tabs = [
    ['lembretes', 'Lembretes'],
    ['pendencias', 'Pendências'],
    ['mala', 'Mala de Frio'],
    ['compras', 'Dicas de Compras'],
    ['uteis', 'Úteis'],
  ]
    .map(([id, label]) => `<button type="button" data-lem="${id}" role="tab" aria-selected="${tab === id ? 'true' : 'false'}">${label}</button>`)
    .join('')
  return `<div class="title-row">${img(STICK.laco)}<h1>Lembretes</h1></div>
    <div class="subnav" role="tablist">${tabs}</div>
    ${tab === 'lembretes' ? renderReminderTab(state, c) : ''}
    ${tab === 'pendencias' ? renderPendencias(state) : ''}
    ${tab === 'mala' ? renderMala(state) : ''}
    ${tab === 'compras' ? renderCompras(state) : ''}
    ${tab === 'uteis' ? renderUteis(state, c) : ''}`
}

function renderReminderTab(state, c) {
  const items = reminderModels(state.data, c.todayISO, state.done)
  const done = items.filter((item) => item.done).length
  return `<section class="card callout pendencias-atalho">
      <h2>Pendências e Reservas</h2>
      <p>Telefones e e-mails oficiais, agrupados por dia, para o que ainda falta decidir ou reservar.</p>
      <p><button type="button" class="btn-red" data-lem="pendencias">Abrir Pendências e Reservas</button></p>
    </section>
    <p>${done} de ${items.length} marcados neste celular.</p>
    <button type="button" class="btn-red" data-ics="lembretes">Adicionar ao Calendário</button>
    <p class="fine">O arquivo .ics leva só os lembretes com data. Os de “quanto antes” ficam de fora.</p>
    ${renderChecks(items, 'data-done')}`
}

function contatoHref(contato) {
  if (contato?.tipo === 'tel') return safeTel(contato.valor || contato.rotulo)
  if (contato?.tipo === 'mailto') return safeMailto(contato.valor || contato.rotulo)
  if (contato?.tipo === 'url') return safeUrl(contato.valor)
  return ''
}

function renderContato(contato) {
  const href = contatoHref(contato)
  const label = contato?.rotulo || contato?.valor || ''
  if (!href || !label) return ''
  const extra = contato.tipo === 'url' ? ' target="_blank" rel="noopener noreferrer"' : ''
  const kind = contato.tipo === 'mailto' ? 'E-mail' : contato.tipo === 'url' ? 'Abrir' : 'Ligar'
  return `<a class="contato-btn contato-${esc(contato.tipo)}" href="${esc(href)}"${extra}>${esc(kind)} · ${esc(label)}</a>`
}

function renderPendencias(state) {
  const data = state.data.pendencias_reservas || {}
  const grupos = Array.isArray(data.grupos) ? data.grupos : []
  const blocks = grupos.map((grupo) => {
    const itens = (grupo.itens || []).map((item) => {
      const contatos = (item.contatos || []).map(renderContato).filter(Boolean).join('')
      return `<article class="pendencia-item">
        <h3>${esc(item.titulo || '')}</h3>
        ${item.detalhe ? `<p>${esc(item.detalhe)}</p>` : ''}
        ${contatos ? `<div class="contato-row">${contatos}</div>` : ''}
      </article>`
    }).join('')
    return `<section class="card pendencia-grupo">
      <h2>${esc(grupo.titulo || '')}</h2>
      ${itens}
    </section>`
  }).join('')
  return `<h2>${esc(data.titulo || 'Pendências e Reservas')}</h2>
    <p>${esc(data.intro || 'O que ainda falta decidir ou reservar, com os contatos oficiais.')}</p>
    ${blocks || '<p class="fine">Nenhuma pendência cadastrada.</p>'}`
}

function renderMala(state) {
  const mala = state.data.mala_frio || { itens: [], texto: '', regra_roupa_por_temperatura: [] }
  const items = (mala.itens || []).map((texto) => {
    const id = stableId('mala-', [texto])
    return { id, texto, data: '', urgency: 'livre', done: state.malaDone.has(id), emoji: '' }
  })
  const done = items.filter((item) => item.done).length
  const rules = (mala.regra_roupa_por_temperatura || [])
    .map((rule) => `<li><strong>${esc(rule.condicao)}</strong> — ${esc(rule.sugestao)}</li>`)
    .join('')
  return `<h2>Mala de Frio</h2>
    <p>${esc(mala.texto || '')}</p>
    <p>${done} de ${items.length} na mala, neste celular.</p>
    ${renderChecks(items, 'data-mala')}
    ${rules ? `<section class="card"><h2>Roupa pela Temperatura</h2><ul class="rules">${rules}</ul></section>` : ''}`
}

function dicaImagem(path) {
  const clean = String(path || '').replace(/^\.\//, '')
  return /^dicas\/[a-z0-9-]+\.(jpg|png)$/.test(clean) ? clean : ''
}

function dicasLista(state) {
  return Array.isArray(state.data?.dicasCompras) ? state.data.dicasCompras : []
}

function dicaFotos(dica) {
  const extras = Array.isArray(dica.imagens) ? dica.imagens : []
  const paths = extras.length ? extras : [dica.imagem]
  return paths.map(dicaImagem).filter(Boolean)
}

function jaComemosId(dica) {
  return stableId('dica-comi-', [dica.id, dica.ja_comemos || 'ja-comemos'])
}

function renderDicaFotos(dica) {
  const fotos = dicaFotos(dica)
  if (!fotos.length) return ''
  const alt = titleCasePt(dica.titulo || 'Dica da Viagem')
  if (fotos.length === 1) {
    return `<img src="${esc(asset(fotos[0]))}" alt="${esc(alt)}" />`
  }
  return `<div class="dica-fotos-dupla">${fotos
    .map((foto, index) => `<img src="${esc(asset(foto))}" alt="${esc(alt)} · Foto ${index + 1}" />`)
    .join('')}</div>`
}

function renderDicaSabores(dica, state) {
  const sabores = Array.isArray(dica.sabores) ? dica.sabores : []
  if (!sabores.length) return ''
  const escolhido = state?.dicaSabor?.[dica.id] || ''
  const chips = sabores
    .map((sabor) => {
      const on = escolhido === sabor.id
      return `<button type="button" class="dica-sabor${on ? ' is-on' : ''}" data-dica-sabor="${esc(dica.id)}" data-sabor-id="${esc(sabor.id)}" aria-pressed="${on ? 'true' : 'false'}">
        <strong>${esc(titleCasePt(sabor.nome || ''))}</strong>
        ${sabor.preco ? `<span>${esc(sabor.preco)}</span>` : ''}
        ${sabor.detalhe ? `<span class="fine">${esc(sabor.detalhe)}</span>` : ''}
      </button>`
    })
    .join('')
  const atual = sabores.find((sabor) => sabor.id === escolhido)
  return `<div class="dica-sabores">
    <h3>Escolher o Sabor</h3>
    <p class="fine">Toque no sabor que a Marina quer. A escolha fica só neste celular.</p>
    <div class="dica-sabor-lista">${chips}</div>
    ${atual ? `<p class="dica-sabor-escolhido">Sabor Escolhido: <strong>${esc(titleCasePt(atual.nome))}</strong> · ${esc(atual.preco || '')}</p>` : ''}
  </div>`
}

function renderDicaPratica(dica) {
  const dicas = Array.isArray(dica.dicas_praticas) ? dica.dicas_praticas : []
  if (!dicas.length && !dica.mobile_order) return ''
  const items = dicas.map((tip) => `<li>${esc(tip)}</li>`).join('')
  return `<div class="dica-pratica">
    ${dica.mobile_order ? '<p class="dica-mobile">Aceita Mobile Order no My Disney Experience</p>' : ''}
    ${items ? `<ul>${items}</ul>` : ''}
  </div>`
}

function renderJaComemos(dica, state) {
  if (!dica.ja_comemos) return ''
  const id = jaComemosId(dica)
  const on = Boolean(state?.dicaDone?.has(id))
  return `<button type="button" class="dica-comi${on ? ' is-on' : ''}" data-dica-item="${esc(id)}" aria-pressed="${on ? 'true' : 'false'}">${on ? 'Já Comemos! ✓' : esc(dica.ja_comemos)}</button>`
}

function renderSnackMagic(state) {
  const turkey = dicasLista(state).find((dica) => dica.id === 'turkey-leg-magic-kingdom')
  const funnel = dicasLista(state).find((dica) => dica.id === 'funnel-cake-sleepy-hollow')
  if (!turkey || !funnel) return ''
  const turkeyFoto = dicaImagem(turkey.imagem)
  const funnelFoto = dicaImagem(funnel.imagem)
  const turkeyOn = Boolean(state?.dicaDone?.has(jaComemosId(turkey)))
  const funnelOn = Boolean(state?.dicaDone?.has(jaComemosId(funnel)))
  return `<section class="card snack-destaque">
    <p class="kicker">Comidinhas no Magic Kingdom</p>
    <h2>Parada Dupla em Liberty Square</h2>
    <p>O Turkey Leg do Tio Jeff e o Funnel Cake da Marina ficam coladinhos, a 1 minutinho a pé. Dá pra pegar os dois e sentar com vista pro Castelo!</p>
    <div class="snack-dupla">
      <figure>
        ${turkeyFoto ? `<img src="${esc(asset(turkeyFoto))}" alt="Turkey Leg no Liberty Square Market" />` : ''}
        <figcaption><span class="dica-badge">Pedido do Tio Jeff</span><strong>Turkey Leg</strong><span>${esc(turkey.preco || '')}</span>${turkeyOn ? '<span class="chip chip-ok">Já Comemos!</span>' : ''}</figcaption>
      </figure>
      <figure>
        ${funnelFoto ? `<img src="${esc(asset(funnelFoto))}" alt="Funnel Cake no Sleepy Hollow" />` : ''}
        <figcaption><span class="dica-badge">Pedido da Marina</span><strong>Funnel Cake</strong><span>${esc(funnel.preco || '')}</span>${funnelOn ? '<span class="chip chip-ok">Já Comemos!</span>' : ''}</figcaption>
      </figure>
    </div>
    <p><button type="button" class="btn-red" data-nav="dicas" data-dicas-filter="Comidinhas no Magic Kingdom">Ver as Comidinhas nas Dicas</button></p>
  </section>`
}

function renderDicaCardapio(grupo) {
  const link = safeUrl(grupo.link)
  if (!link) return ''
  const label = grupo.link_rotulo || 'Ver Cardápio Oficial'
  return `<p class="dica-cardapio"><a class="dica-btn cardapio" href="${esc(link)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a></p>`
}

function renderDicaItens(dica, state) {
  const grupos = Array.isArray(dica.itens) ? dica.itens : []
  if (!grupos.length) return ''
  const done = state?.dicaDone || new Set()
  const blocks = grupos.map((grupo) => {
    const produtos = Array.isArray(grupo.produtos) ? grupo.produtos : []
    const rows = produtos.map((produto) => {
      const id = stableId('dica-', [dica.id, grupo.grupo, produto.nome])
      const on = done.has(id)
      return `<button type="button" class="dica-item${on ? ' is-on' : ''}" data-dica-item="${esc(id)}" aria-pressed="${on ? 'true' : 'false'}">
        <span class="box" aria-hidden="true">${on ? '✓' : ''}</span>
        <span class="dica-item-text">
          <span class="dica-item-nome">${esc(produto.nome || '')}</span>
          ${produto.preco ? `<span class="dica-item-preco">${esc(produto.preco)}</span>` : ''}
          ${produto.detalhe ? `<span class="dica-item-detalhe">${esc(produto.detalhe)}</span>` : ''}
        </span>
      </button>`
    }).join('')
    return `<section class="dica-grupo">
      <h3>${esc(grupo.grupo || '')}</h3>
      ${grupo.local ? `<p class="fine dica-grupo-local">${esc(grupo.local)}</p>` : ''}
      ${renderDicaCardapio(grupo)}
      ${rows}
    </section>`
  }).join('')
  return `<div class="dica-itens">
    <p class="fine">Toque no item para marcar o que já pegou. A marca fica só neste celular.</p>
    ${blocks}
  </div>`
}

function renderDicaCard(dica, state) {
  const instagram = safeUrl(dica.instagram)
  const maps = safeUrl(dica.google_maps_url)
  const maps2 = safeUrl(dica.google_maps_url_2)
  const tel = safeTel(dica.telefone)
  const mapsLabel = dica.maps_rotulo || 'Abrir no Google Maps'
  const mapsLabel2 = dica.maps_rotulo_2 || 'Abrir no Google Maps'
  const instagramLabel = /instagram\.com\/p\//.test(instagram) ? 'Ver no Instagram' : 'Ver Reels no Instagram'
  const creditoRotulo = /instagram\.com\/p\//.test(instagram) ? 'Post' : 'Vídeo'
  const fotos = renderDicaFotos(dica)
  return `<article class="card dica-card">
    <div class="dica-foto">
      ${fotos}
      ${dica.badge ? `<span class="dica-badge">${esc(dica.badge)}</span>` : ''}
    </div>
    <p class="kicker">${esc(dica.categoria || '')}</p>
    <h2>${esc(titleCasePt(dica.titulo || ''))}</h2>
    <p class="dica-loja">${esc(dica.loja || '')}</p>
    ${dica.horario || dica.preco ? `<p class="dica-meta">${dica.horario ? `<span class="chip chip-soft">${esc(dica.horario)}</span>` : ''}${dica.preco ? `<span class="chip chip-soft">${esc(dica.preco)}</span>` : ''}</p>` : ''}
    ${dica.resumo ? `<p>${esc(dica.resumo)}</p>` : ''}
    ${dica.endereco ? `<p class="addr">${esc(dica.endereco)}</p>` : ''}
    ${dica.distancia ? `<p class="fine">${esc(dica.distancia)} saindo da casa em Clermont</p>` : ''}
    ${dica.nota_endereco ? `<p class="fine">${esc(dica.nota_endereco)}</p>` : ''}
    ${tel ? `<p><a href="${esc(tel)}">${esc(dica.telefone)}</a></p>` : ''}
    ${renderDicaPratica(dica)}
    ${renderDicaSabores(dica, state)}
    ${renderDicaItens(dica, state)}
    ${renderJaComemos(dica, state)}
    <div class="dica-actions">
      ${instagram ? `<a class="dica-btn instagram" href="${esc(instagram)}" target="_blank" rel="noopener noreferrer">${esc(instagramLabel)}</a>` : ''}
      ${maps ? `<a class="dica-btn maps" href="${esc(maps)}" target="_blank" rel="noopener noreferrer">${esc(mapsLabel)}</a>` : ''}
      ${maps2 ? `<a class="dica-btn maps" href="${esc(maps2)}" target="_blank" rel="noopener noreferrer">${esc(mapsLabel2)}</a>` : ''}
    </div>
    ${dica.credito ? `<p class="fine">${esc(creditoRotulo)}: ${esc(dica.credito)}</p>` : ''}
  </article>`
}

function renderDicasCompras(state) {
  const dicas = dicasLista(state)
  const categorias = [...new Set(dicas.map((dica) => dica.categoria).filter(Boolean))]
  const filter = state.dicasFilter || 'todas'
  const chips = [
    `<button type="button" class="filter" data-dicas-filter="todas" aria-pressed="${filter === 'todas' ? 'true' : 'false'}">Todas ${dicas.length}</button>`,
    ...categorias.map((categoria) => {
      const count = dicas.filter((dica) => dica.categoria === categoria).length
      const on = filter === categoria
      return `<button type="button" class="filter" data-dicas-filter="${esc(categoria)}" aria-pressed="${on ? 'true' : 'false'}">${esc(categoria)} ${count}</button>`
    }),
  ].join('')
  const visiveis = dicas.filter((dica) => filter === 'todas' || dica.categoria === filter)
  const cards = visiveis.map((dica) => renderDicaCard(dica, state)).join('')
  return `<div class="title-row">${img(STICK.estrela)}<h1>Dicas da Viagem</h1></div>
    <p>Comidinhas no parque, achados de loja e passeios, com foto, preço e o mapa.</p>
    <div class="filters" aria-label="Filtros de Dicas">${chips}</div>
    ${cards || '<p class="card">Nenhuma dica nesse filtro.</p>'}`
}

function renderCompras(state) {
  const compras = state.data.compras || {}
  const geral = (compras.geral || [])
    .map((item) => `<section class="card"><h2>${esc(item.emoji || '')} ${esc(titleCasePt(item.titulo))}</h2><p>${esc(item.texto)}</p></section>`)
    .join('')
  const lojas = (compras.lojas || [])
    .map((loja) => {
      const dicas = (loja.dicas || []).map((tip) => `<li>${esc(tip)}</li>`).join('')
      const jump = loja.lugar
        ? `<button type="button" class="text-btn" data-focus-place="${esc(loja.lugar)}">Ver nos Lugares</button>`
        : ''
      return `<section class="card"><h2>${esc(loja.emoji || '')} ${esc(titleCasePt(loja.nome))}</h2><ul>${dicas}</ul>${jump}</section>`
    })
    .join('')
  const look = compras.roupa_do_dia ? `<section class="card callout"><h2>Roupa do Dia</h2><p>${esc(compras.roupa_do_dia)}</p></section>` : ''
  const novas = dicasLista(state).map((dica) => renderDicaCard(dica, state)).join('')
  return `<h2>Dicas de Compras</h2>
    <p><button type="button" class="btn-red" data-nav="dicas">Abrir Dicas de Compras</button></p>
    ${novas}${geral}${look}${lojas}`
}

function renderFlight(flight) {
  return `<li>
    <p class="kicker">${esc(shortDate(flight.data))}</p>
    <p><strong>${esc(flight.voo || '')}</strong></p>
    <p>${esc(flight.de || '')} ${esc(fmtClock(flight.sai) || flight.sai || '')} → ${esc(flight.para || '')} ${esc(fmtClock(flight.chega) || flight.chega || '')}</p>
    ${flight.duracao ? `<p class="fine">${esc(flight.duracao)}</p>` : ''}
  </li>`
}

function renderUteis(state, c) {
  const voos = state.data.voos || {}
  const casa = state.data.hospedagem || {}
  const destaques = (casa.destaques || []).map((item) => `<li>${esc(item)}</li>`).join('')
  const contatos = (state.data.contatos_publicos || [])
    .map((item) => {
      const tel = safeTel(item.telefone)
      const phone = tel ? `<a href="${esc(tel)}">${esc(item.telefone)}</a>` : esc(item.telefone || '')
      return `<li><strong>${esc(item.nome)}</strong><br />${phone}</li>`
    })
    .join('')
  const fontes = (state.data.fontes || []).map((item) => `<li>${esc(item)}</li>`).join('')
  const thais = voos.familia_thais
  const updated = state.data.app?.versao_dados || ''
  const updatedBr = /^\d{4}-\d{2}-\d{2}/.test(updated)
    ? `${updated.slice(8, 10)}/${updated.slice(5, 7)}/${updated.slice(0, 4)}`
    : updated
  return `<section class="card">
      <h2>Fuso</h2>
      <p>${esc(state.data.app?.diferenca_horas || 'Orlando = Fortaleza − 2h')}</p>
      <p>Agora: ${esc(clockText(c))}.</p>
    </section>
    <section class="card">
      <h2>Voos de Ida</h2>
      <p class="fine">${esc(voos.observacao || '')}</p>
      <ul class="flights">${(voos.ida || []).map(renderFlight).join('')}</ul>
      <h2>Volta</h2>
      <ul class="flights">${(voos.volta || []).map(renderFlight).join('')}</ul>
      ${thais ? `<p><span class="chip ${statusClass(thais.status || 'PENDENTE')}">${esc(thais.status || 'PENDENTE')}</span> ${esc(thais.texto || '')}</p>` : ''}
      ${voos.bagagem ? `<p>${esc(voos.bagagem)}</p>` : ''}
    </section>
    <section class="card">
      <h2>${esc(titleCasePt(casa.nome || 'A Casa'))}</h2>
      <p>${esc(state.chegar?.origem?.endereco || '16284 St Martin St, Clermont, FL 34714')}</p>
      <p><strong>Check-in:</strong> ${esc(casa.check_in || '')}</p>
      <p><strong>Check-out:</strong> ${esc(casa.check_out || '')}</p>
      ${casa.entrada ? `<p><strong>Entrada:</strong> ${esc(casa.entrada)}</p>` : ''}
      ${casa.estacionamento ? `<p><strong>Estacionamento:</strong> ${esc(casa.estacionamento)}</p>` : ''}
      ${destaques ? `<ul>${destaques}</ul>` : ''}
    </section>
    <section class="card"><h2>Telefones Úteis</h2><ul>${contatos}</ul></section>
    ${renderInstall(state, true)}
    <button type="button" class="btn-ghost" data-xl>${state.xl ? 'Letras Normais' : 'Letras Maiores'}</button>
    ${fontes ? `<details class="card fonte"><summary>De onde vêm os dados</summary><ul>${fontes}</ul></details>` : ''}
    <p class="fine">Dados atualizados em ${esc(updatedBr)}. ${esc(state.data.viagem?.nota_privacidade || '')}</p>
    ${renderApresentacao()}`
}

const FAVORITE_EMOJI = {
  'Homem-Aranha': '🕷️',
}

const FAVORITE_PARTS = {
  'Bela, Nemo ou Dory': ['bela', 'nemo', 'dory'],
}

function favoriteIcons(person, icons) {
  const parts = FAVORITE_PARTS[String(person.personagem_favorito || '').trim()]
  if (parts) {
    return parts.map((key) => safeIcon(icons?.[key]?.arquivo || '')).filter(Boolean)
  }
  const file = safeIcon(findIconFile(person, icons) || '')
  return file ? [file] : []
}

function groupedPeople(data) {
  const known = new Set()
  const groups = Object.entries(data.grupos || {}).map(([id, nome]) => {
    const people = data.participantes.filter((p) => p.grupo === id)
    people.forEach((p) => known.add(p.id))
    return { id, nome, people }
  })
  const rest = data.participantes.filter((p) => !known.has(p.id))
  if (rest.length) groups.push({ id: 'outros', nome: 'Turma', people: rest })
  return groups
}

function renderPeople(state, c) {
  let n = 0
  const blocks = groupedPeople(state.data)
    .map((group, gi) => {
      const people = group.people
        .map((person) => {
          const fav = String(person.personagem_favorito || '').trim()
          const icons = favoriteIcons(person, state.icons)
          const emoji = FAVORITE_EMOJI[fav] || ''
          const fallback = FALLBACK[n % FALLBACK.length]
          n += 1
          const src = icons[0] || ''
          const favLine = fav ? `Personagem Favorito: ${fav}` : 'Personagem Favorito: A Escolher'
          const mark = icons.length
            ? `<span class="fav-icons">${icons.map((file) => img(file, fav)).join('')}</span>`
            : emoji
              ? `<span class="fav-emoji" aria-hidden="true">${emoji}</span>`
              : img(src || fallback)
          const pressed = c.person?.id === person.id
          return `<button type="button" class="person" data-person="${esc(person.id)}" aria-pressed="${pressed ? 'true' : 'false'}">
            ${mark}
            <span>
              <strong>${esc(person.apelido)}</strong>
              <small>${esc(person.categoria || '')}</small>
              <small class="fav-line">${esc(favLine)}</small>
            </span>
          </button>`
        })
        .join('')
      return `<h2 class="group-label"><span class="dot" style="background:${DOTS[gi % DOTS.length]}"></span>${esc(titleCasePt(group.nome))}</h2>${people}`
    })
    .join('')
  const hello = c.person
    ? `<p class="you-line">Este celular está como <strong>${esc(c.person.apelido)}</strong>. No roteiro, o que for dessa pessoa ganha uma faixa amarela.</p>
       <button type="button" class="btn-ghost" data-person="">Não Marcar Ninguém</button>`
    : '<p>Toque no seu nome. O roteiro passa a mostrar o que é seu.</p>'
  return `<div class="title-row">${img(STICK.coracao)}<h1>A Turma</h1></div>
    <p>${esc(String(state.data.participantes.length))} pessoas. Quem é você?</p>
    ${hello}
    ${blocks}`
}

function renderCasa(state) {
  const casa = state.data.hospedagem || {}
  const home = state.chegar?.categorias?.[0]?.locais?.[0]
  const endereco = home?.endereco || state.chegar?.origem?.endereco || '16284 St Martin St, Clermont, FL 34714, USA'
  const destaques = (casa.destaques || []).map((item) => `<li>${esc(item)}</li>`).join('')
  const copied =
    state.copied === 'copiado'
      ? '<p role="status">Endereço copiado.</p>'
      : state.copied === 'selecionado'
        ? '<p role="status">Endereço selecionado. Segure para copiar.</p>'
        : ''
  const rotas = {
    google: home?.google_maps_url,
    waze: home?.waze_url,
  }
  return `<div class="title-row">${img(STICK.luva)}<h1>Casa</h1></div>
    <section class="card">
      <h2>${esc(titleCasePt(casa.nome || 'A Casa'))}</h2>
      <p class="addr">${esc(endereco)}</p>
      <button type="button" class="btn-red" data-copy>Copiar Endereço</button>
      ${copied}
      ${mapButtons(rotas, '')}
      <p><strong>Check-in:</strong> ${esc(casa.check_in || '')}</p>
      <p><strong>Check-out:</strong> ${esc(casa.check_out || '')}</p>
      ${casa.entrada ? `<p><strong>Entrada:</strong> ${esc(casa.entrada)}</p>` : ''}
      ${casa.estacionamento ? `<p><strong>Estacionamento:</strong> ${esc(casa.estacionamento)}</p>` : ''}
      ${destaques ? `<ul>${destaques}</ul>` : ''}
    </section>
    <p class="fine">As rotas até cada lugar da viagem estão em Como Chegar.</p>
    <button type="button" class="btn-red" data-nav="chegar">Abrir Como Chegar</button>`
}

function fold(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLocaleLowerCase('pt-BR')
}

function formatDist(km, mi) {
  const fmt = (n) => Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 1, minimumFractionDigits: 0 })
  return `${fmt(km)} km · ${fmt(mi)} mi`
}

function chegarMatches(local, query) {
  if (!query) return true
  const hay = fold(`${local.nome} ${local.subtitulo} ${local.endereco} ${local.observacao || ''}`)
  return hay.includes(query)
}

function renderChegarCard(local, state) {
  const google = safeUrl(local.google_maps_url)
  const waze = safeUrl(local.waze_url)
  const tel = safeTel(local.telefone)
  const site = safeUrl(local.site)
  const copied = state.chegarCopied === local.endereco
  return `<article class="card cat-viagem">
    <p class="kicker">${esc(local.subtitulo || '')}</p>
    ${local.fora_da_programacao ? '<p><span class="chip chip-soft">Fora da Programação</span></p>' : ''}
    <h3>${esc(local.nome)}</h3>
    <p class="addr">${esc(local.endereco)}</p>
    <p class="chegar-meta"><strong>${esc(formatDist(local.distancia_km, local.distancia_mi))}</strong> · ${esc(local.tempo_carro)}</p>
    ${local.observacao ? `<p class="fine">${esc(local.observacao)}</p>` : ''}
    ${tel ? `<p><a href="${esc(tel)}">${esc(local.telefone)}</a></p>` : ''}
    ${site ? `<p><a class="text-link" href="${esc(site)}" target="_blank" rel="noopener noreferrer">Horários da Missa</a></p>` : ''}
    <div class="chegar-actions">
      <button type="button" class="btn-red" data-copy-endereco="${esc(local.endereco)}">${copied ? 'Endereço Copiado' : 'Copiar Endereço'}</button>
      <div class="map-row">
        ${google ? `<a class="map-btn google" href="${esc(google)}" target="_blank" rel="noopener noreferrer" aria-label="Abrir no Google Maps">Google Maps</a>` : ''}
        ${waze ? `<a class="map-btn waze" href="${esc(waze)}" target="_blank" rel="noopener noreferrer" aria-label="Abrir no Waze">Waze</a>` : ''}
      </div>
    </div>
  </article>`
}

function renderChegar(state) {
  const data = state.chegar
  if (!data?.categorias?.length) {
    return `<div class="title-row">${img('icons/mickey/mickey-bone-oculos.png')}<h1>Como Chegar</h1></div>
      <p class="card">Não consegui abrir os endereços. Conecta na internet e tenta de novo.</p>`
  }
  const query = fold(state.chegarQuery).trim()
  const filter = state.chegarFilter || 'todas'
  const total = data.categorias.reduce((sum, cat) => sum + cat.locais.length, 0)
  const chips = [
    `<button type="button" class="filter" data-chegar-filter="todas" aria-pressed="${filter === 'todas' ? 'true' : 'false'}">Todas ${total}</button>`,
    ...data.categorias.map((cat) => {
      const id = cat.categoria
      const on = filter === id
      return `<button type="button" class="filter" data-chegar-filter="${esc(id)}" aria-pressed="${on ? 'true' : 'false'}">${esc(titleCasePt(cat.categoria))} ${cat.locais.length}</button>`
    }),
  ].join('')
  const groups = data.categorias
    .filter((cat) => filter === 'todas' || cat.categoria === filter)
    .map((cat) => {
      const locais = cat.locais.filter((local) => chegarMatches(local, query))
      if (!locais.length) return ''
      return `<h2 class="chegar-cat">${esc(titleCasePt(cat.categoria))}</h2>${locais.map((local) => renderChegarCard(local, state)).join('')}`
    })
    .join('')
  const empty = groups ? groups : '<p class="card">Nenhum local encontrado.</p>'
  return `<div class="title-row">${img('icons/mickey/mickey-bone-oculos.png')}<h1>Como Chegar</h1></div>
    <section class="card callout chegar-base">
      <h2>Partindo da Nossa Casa — Windsor Cay Resort, 16284 St Martin St, Clermont, FL 34714</h2>
      <p>Os tempos são estimativas de carro sem trânsito.</p>
      <p class="fine">${esc(data.nota_distancias || '')}</p>
      <p class="fine">${esc(data.nota_links || '')}</p>
      <p class="fine">${esc(data.viagem || '')} · Atualizado em ${esc(data.atualizado_em || '')}</p>
    </section>
    <label class="busca-chegar" for="busca-chegar">Buscar por Nome ou Endereço
      <input id="busca-chegar" type="search" value="${esc(state.chegarQuery || '')}" placeholder="Nome ou endereço" autocomplete="off" />
    </label>
    <div class="filters" aria-label="Filtros de Categoria">${chips}</div>
    ${empty}`
}

function renderView(state, c) {
  if (state.view === 'lugares') return renderPlaces(state, c)
  if (state.view === 'chegar') return renderChegar(state)
  if (state.view === 'lembretes') return renderLembretes(state, c)
  if (state.view === 'pessoas') return renderPeople(state, c)
  if (state.view === 'casa') return renderCasa(state)
  if (state.view === 'dicas') return renderDicasCompras(state)
  if (state.view === 'mural') return renderMural(state)
  return renderHoje(state, c)
}

export function renderApp(state) {
  const c = ctx(state)
  return `<div class="app-shell${state.xl ? ' xl' : ''}" data-phase="${esc(c.phase.phase)}" data-view="${esc(state.view)}" data-day="${esc(state.data.dias[state.dayIndex]?.data || '')}">
    <a class="skip" href="#conteudo">Ir para o conteúdo</a>
    ${renderTop(state, c)}
    <main id="conteudo" class="content" tabindex="-1">
      <div class="sheet">${renderView(state, c)}</div>
    </main>
    ${renderTabs(state)}
    ${renderMenu(state)}
  </div>`
}

export function renderFatal(message) {
  return `<div class="app-shell">
    <main class="content"><div class="sheet">
      <div class="card">
        <h1>Não Achei o Roteiro</h1>
        <p>${esc(message)}</p>
        <button type="button" class="btn-red" data-reload>Tentar de Novo</button>
      </div>
    </div></main>
  </div>`
}

export function clockLabel(state) {
  if (!state.data) return ''
  return clockText(ctx(state))
}
