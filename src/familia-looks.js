import { asset, esc, titleCasePt } from './lib/text.js'
import { formatLong, formatTemp } from './lib/time.js'

const STATUS_CLASS = {
  Definido: 'look-status-ok',
  'Em Montagem': 'look-status-montagem',
  'A Definir': 'look-status-definir',
  'A Separar': 'look-status-separar',
}

export function looksFoto(path) {
  const clean = String(path || '').replace(/^\.\//, '')
  return /^looks\/[a-z0-9-]+\.jpg$/.test(clean) ? clean : ''
}

function membros(state) {
  return Array.isArray(state.looks?.membros) ? state.looks.membros : []
}

function looksDoDia(state, data) {
  const dia = (state.looks?.dias || []).find((item) => item.data === data)
  return dia?.looks || {}
}

function lookDe(state, data, membroId) {
  return looksDoDia(state, data)[membroId] || { status: 'A Definir', pecas: '', notas: '', pendencias: [], fotos: [] }
}

function fotosDe(look) {
  const list = Array.isArray(look?.fotos) ? look.fotos : []
  if (look?.foto) list.unshift(look.foto)
  return [...new Set(list.map(looksFoto).filter(Boolean))]
}

function diaViagem(state, data) {
  return (state.data?.dias || []).find((day) => day.data === data) || null
}

function dataLooks(data) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data || '')) return data || ''
  return titleCasePt(formatLong(data, { year: false }))
}

function weatherTemps(day, state) {
  if (!day) return { max: null, min: null }
  const normal = day.clima_normal || {}
  const live = state.weather?.daily?.[day.data] || null
  const max = live && typeof live.max === 'number' ? live.max : normal.max_media
  const min = live && typeof live.min === 'number' ? live.min : normal.min_media
  return {
    max: typeof max === 'number' ? max : null,
    min: typeof min === 'number' ? min : null,
  }
}

function weatherBadge(day, state) {
  const { max, min } = weatherTemps(day, state)
  if (max == null && min == null) return ''
  const parts = []
  if (max != null) parts.push(`Máx ${formatTemp(max)}`)
  if (min != null) parts.push(`Mín ${formatTemp(min)}`)
  return `<p class="look-day-clima">${esc(parts.join(' · '))}</p>`
}

function renderDayMeta(data, climaHtml) {
  return `<div class="look-day-meta">
    <p class="kicker">${esc(dataLooks(data))}</p>
    ${climaHtml}
  </div>`
}

function scheduleLine(day) {
  const nomes = (day?.itens || []).map((item) => titleCasePt(item.nome || '')).filter(Boolean)
  if (!nomes.length) return ''
  return nomes.slice(0, 3).join(' · ')
}

function statusBadge(status) {
  const label = status || 'A Definir'
  const cls = STATUS_CLASS[label] || 'look-status-definir'
  return `<span class="chip ${cls}">${esc(label)}</span>`
}

function pendenciaSelos(pendencias) {
  const list = Array.isArray(pendencias) ? pendencias.filter(Boolean) : []
  if (!list.length) return ''
  return `<div class="look-pendencias">${list.map((item) => `<span class="chip look-pendencia">${esc(item)}</span>`).join('')}</div>`
}

function renderFotos(fotos, altBase) {
  if (!fotos.length) return ''
  const thumbs = fotos.map((path, index) => {
    const alt = fotos.length > 1 ? `${altBase} · foto ${index + 1}` : altBase
    return `<button type="button" class="look-foto${fotos.length > 1 ? ' is-thumb' : ''}" data-looks-foto="${esc(path)}" data-looks-alt="${esc(alt)}" data-looks-galeria="${esc(fotos.join('|'))}" aria-label="Ampliar ${esc(alt)}">
      <img src="${esc(asset(path))}" alt="${esc(alt)}" />
    </button>`
  }).join('')
  return `<div class="look-galeria${fotos.length > 1 ? ' is-multi' : ''}">${thumbs}</div>`
}

function renderLookCard(state, data, membro) {
  const look = lookDe(state, data, membro.id)
  const idade = typeof membro.idade === 'number' ? ` · ${membro.idade} anos` : ''
  const pecas = look.pecas ? `<p class="look-pecas">${esc(look.pecas)}</p>` : '<p class="look-pecas look-vazio">Ainda sem peças anotadas.</p>'
  const notas = look.notas ? `<p class="look-notas">${esc(look.notas)}</p>` : ''
  const extra = membro.notas && membro.id === 'celina' && !(look.notas || '').includes('Pele sensível')
    ? `<p class="look-notas">${esc(membro.notas)}</p>`
    : ''
  return `<article class="card look-card">
    <div class="look-card-top">
      <h3>${esc(membro.nome)}${esc(idade)}</h3>
      ${statusBadge(look.status)}
    </div>
    ${pendenciaSelos(look.pendencias)}
    ${renderFotos(fotosDe(look), `Look de ${membro.nome} em ${dataLooks(data)}`)}
    ${pecas}
    ${notas}
    ${extra}
  </article>`
}

function renderDayContext(state, data) {
  const day = diaViagem(state, data)
  if (!day) {
    return `<header class="look-day-head">
      ${renderDayMeta(data, '')}
    </header>`
  }
  const lookGrupo = day.look_do_dia?.texto ? titleCasePt(day.look_do_dia.texto) : ''
  const agenda = scheduleLine(day)
  return `<header class="look-day-head">
    ${renderDayMeta(day.data, weatherBadge(day, state))}
    <h2>${esc(titleCasePt(day.titulo || ''))}</h2>
    ${lookGrupo ? `<p class="look-grupo">${esc(day.look_do_dia.emoji || '')} ${esc(lookGrupo)}</p>` : ''}
    ${agenda ? `<p class="fine">${esc(agenda)}</p>` : ''}
  </header>`
}

function renderPorDia(state) {
  const days = state.data?.dias || []
  const people = membros(state)
  return days.map((day) => `<section class="look-day">
    ${renderDayContext(state, day.data)}
    <div class="look-grid">${people.map((membro) => renderLookCard(state, day.data, membro)).join('')}</div>
  </section>`).join('')
}

function renderPorMembro(state) {
  const people = membros(state)
  const filtro = state.looksMember || 'todos'
  const chips = [
    `<button type="button" class="filter" data-looks-member="todos" aria-pressed="${filtro === 'todos' ? 'true' : 'false'}">Todos</button>`,
    ...people.map((membro) => {
      const on = filtro === membro.id
      return `<button type="button" class="filter" data-looks-member="${esc(membro.id)}" aria-pressed="${on ? 'true' : 'false'}">${esc(membro.nome)}</button>`
    }),
  ].join('')
  const days = state.data?.dias || []
  const escolhidos = filtro === 'todos' ? people : people.filter((membro) => membro.id === filtro)
  const body = escolhidos.map((membro) => {
    const idade = typeof membro.idade === 'number' ? ` · ${membro.idade} anos` : ''
    const cards = days.map((day) => `<section class="look-day look-day-membro">
      ${renderDayContext(state, day.data)}
      ${renderLookCard(state, day.data, membro)}
    </section>`).join('')
    return `<section class="look-membro-bloco">
      ${filtro === 'todos' ? `<h2 class="look-membro-nome">${esc(membro.nome)}${esc(idade)}</h2>` : ''}
      ${cards}
    </section>`
  }).join('')
  return `<div class="filters looks-membros" aria-label="Filtrar Por Membro">${chips}</div>${body || '<p class="card">Nenhum look encontrado.</p>'}`
}

function extrasVisiveis(state) {
  const grupos = Array.isArray(state.looks?.extras) ? state.looks.extras : []
  if (state.looksMode !== 'membro' || !state.looksMember || state.looksMember === 'todos') return grupos
  return grupos.filter((grupo) => grupo.id === state.looksMember)
}

function renderExtras(state) {
  const grupos = extrasVisiveis(state)
  if (!grupos.length) return ''
  const blocks = grupos.map((grupo) => {
    const cards = (grupo.itens || []).map((item) => `<article class="card look-card">
      <div class="look-card-top">
        <h3>${esc(item.titulo || grupo.titulo || '')}</h3>
      </div>
      ${renderFotos((item.fotos || []).map(looksFoto).filter(Boolean), item.titulo || grupo.titulo || 'Look Extra')}
      ${item.pecas ? `<p class="look-pecas">${esc(item.pecas)}</p>` : ''}
    </article>`).join('')
    return `<section class="look-extra-grupo">
      <h3 class="look-membro-nome">${esc(grupo.titulo || '')}</h3>
      ${cards}
    </section>`
  }).join('')
  return `<section class="look-extras">
    <h2>Looks De Casa E Extras</h2>
    ${blocks}
  </section>`
}

function compraMarcada(state, item) {
  if (state.comprasDone?.has(item.id)) return true
  if (state.comprasOff?.has(item.id)) return false
  return Boolean(item.resolvido)
}

function renderCompras(state) {
  const grupos = Array.isArray(state.looks?.compras) ? state.looks.compras : []
  const total = grupos.reduce((sum, grupo) => sum + (grupo.itens || []).length, 0)
  const feitos = grupos.reduce((sum, grupo) => sum + (grupo.itens || []).filter((item) => compraMarcada(state, item)).length, 0)
  const blocks = grupos.map((grupo) => {
    const rows = (grupo.itens || []).map((item) => {
      const on = compraMarcada(state, item)
      return `<button type="button" class="dica-item${on ? ' is-on' : ''}" data-compra="${esc(item.id)}" aria-pressed="${on ? 'true' : 'false'}">
        <span class="box" aria-hidden="true">${on ? '✓' : ''}</span>
        <span class="dica-item-text">
          <span class="dica-item-nome">${esc(item.texto || '')}</span>
        </span>
      </button>`
    }).join('')
    return `<section class="dica-grupo">
      <h3>${esc(grupo.grupo || '')}</h3>
      ${rows}
    </section>`
  }).join('')
  const aberto = state.comprasOpen ? ' open' : ''
  return `<details class="card looks-compras"${aberto} data-compras-box>
    <summary data-compras-toggle>Lista De Compras E Pendências · ${feitos} de ${total}</summary>
    <p class="fine">Toque no item para marcar o que já resolveu. A marca fica só neste celular.</p>
    ${blocks || '<p>Nenhum item na lista.</p>'}
  </details>`
}

export function renderLooks(state) {
  if (!state.looks?.dias?.length) {
    return `<div class="title-row">${imgSafe()}<h1>Looks da Família</h1></div>
      <p class="card">Não consegui abrir os looks. Conecta na internet e tenta de novo.</p>`
  }
  const modo = state.looksMode === 'membro' ? 'membro' : 'dia'
  return `<div class="title-row">${imgSafe()}<h1>Looks da Família</h1></div>
    <p class="lede looks-lede">Looks da Marina, do Gama, da Malu, da Mila e da Celina, dia a dia.</p>
    <div class="subnav looks-modos" role="tablist" aria-label="Modo De Visualização">
      <button type="button" data-looks-mode="dia" aria-selected="${modo === 'dia' ? 'true' : 'false'}">Por Dia</button>
      <button type="button" data-looks-mode="membro" aria-selected="${modo === 'membro' ? 'true' : 'false'}">Por Membro</button>
    </div>
    ${modo === 'membro' ? renderPorMembro(state) : renderPorDia(state)}
    ${renderExtras(state)}
    ${renderCompras(state)}`
}

function imgSafe() {
  return `<img class="title-sticker" src="${esc(asset('icons/mickey/shorts-mickey.png'))}" alt="" aria-hidden="true" />`
}

export function looksTabButton(active) {
  const on = active ? ' aria-current="page"' : ''
  return `<button type="button" data-nav="looks"${on}><img src="${esc(asset('icons/mickey/shorts-mickey.png'))}" alt="" aria-hidden="true" /><span>Looks</span></button>`
}

export function renderLooksLightbox(state) {
  if (!state.looksFoto) return ''
  const path = looksFoto(state.looksFoto)
  if (!path) return ''
  const alt = state.looksFotoAlt || 'Foto do look'
  const galeria = Array.isArray(state.looksGaleria) ? state.looksGaleria.map(looksFoto).filter(Boolean) : []
  const index = galeria.indexOf(path)
  const nav = galeria.length > 1
    ? `<div class="looks-lightbox-nav">
        <button type="button" data-looks-foto-nav="-1">Anterior</button>
        <span>${index + 1} de ${galeria.length}</span>
        <button type="button" data-looks-foto-nav="1">Próxima</button>
      </div>`
    : ''
  return `<div class="looks-lightbox" role="dialog" aria-modal="true" aria-label="${esc(alt)}">
    <button type="button" class="looks-lightbox-close" data-looks-close>Fechar</button>
    <img src="${esc(asset(path))}" alt="${esc(alt)}" />
    ${nav}
  </div>`
}

export function familiaPageTitle(state, fallback) {
  if (state.view === 'looks') return 'Looks da Família · Kombi Disney'
  return fallback
}
