import { asset, esc, titleCasePt } from './lib/text.js'
import { formatLong } from './lib/time.js'

const FOTO_RE = /^mural\/acervo\/\d{4}-\d{2}-\d{2}\/[a-z0-9._-]+\.(jpg|jpeg|png|webp)$/
const VIDEO_RE = /^mural\/acervo\/\d{4}-\d{2}-\d{2}\/[a-z0-9._-]+\.(mp4|webm)$/

export function muralFoto(path) {
  const clean = String(path || '').replace(/^\.\//, '')
  return FOTO_RE.test(clean) ? clean : ''
}

export function muralVideoPath(path) {
  const clean = String(path || '').replace(/^\.\//, '')
  return VIDEO_RE.test(clean) ? clean : ''
}

function diaViagem(state, data) {
  return (state.data?.dias || []).find((day) => day.data === data) || null
}

function dataMural(data) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data || '')) return data || ''
  return titleCasePt(formatLong(data, { year: false }))
}

function chipData(data) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data || '')) return data || ''
  const [, month, day] = data.split('-')
  return `${Number(day)}/${month}`
}

export function fotosDoDia(dia) {
  const list = Array.isArray(dia?.fotos) ? dia.fotos : []
  return list
    .map((item) => {
      if (typeof item === 'string') {
        const arquivo = muralFoto(item)
        return arquivo ? { arquivo, legenda: '' } : null
      }
      if (item?.coracao_marina === false) return null
      const arquivo = muralFoto(item?.arquivo)
      if (!arquivo) return null
      return { arquivo, legenda: String(item.legenda || '').trim() }
    })
    .filter(Boolean)
}

function videoDoDia(dia) {
  const video = dia?.video && typeof dia.video === 'object' ? dia.video : {}
  const arquivo = muralVideoPath(video.arquivo)
  if (!arquivo) return null
  return {
    arquivo,
    titulo: String(video.titulo || '').trim(),
    legenda: String(video.legenda || '').trim(),
    poster: muralFoto(video.poster),
  }
}

function diarioDoDia(dia) {
  const diario = dia?.diario && typeof dia.diario === 'object' ? dia.diario : {}
  return {
    titulo: String(diario.titulo || '').trim(),
    texto: String(diario.texto || '').trim(),
  }
}

function resumoAcervo(state) {
  const acervo = state.mural?.acervo || {}
  const fotos = Number(acervo.fotos)
  const videos = Number(acervo.videos)
  const fotosLabel = Number.isFinite(fotos) ? fotos : 0
  const videosLabel = Number.isFinite(videos) ? videos : 0
  const fotoTxt = fotosLabel === 1 ? '1 foto' : `${fotosLabel} fotos`
  const videoTxt = videosLabel === 1 ? '1 vídeo' : `${videosLabel} vídeos`
  return `${fotoTxt} e ${videoTxt} desde 26/12`
}

function renderFiltro(state) {
  const dias = Array.isArray(state.mural?.dias) ? state.mural.dias : []
  const atual = state.muralDia || 'todos'
  const chips = [
    `<button type="button" class="filter" data-mural-dia="todos" aria-pressed="${atual === 'todos' ? 'true' : 'false'}">Visualização Geral</button>`,
    ...dias.map((dia) => {
      const on = atual === dia.data
      return `<button type="button" class="filter" data-mural-dia="${esc(dia.data)}" aria-pressed="${on ? 'true' : 'false'}">${esc(chipData(dia.data))}</button>`
    }),
  ]
  return `<div class="filters mural-filtros" aria-label="Dias da Viagem">${chips.join('')}</div>`
}

function renderMuralFotos(dia, fotos) {
  if (!fotos.length) {
    return `<section class="card mural-vazio">
      <h2>Mural de Fotos</h2>
      <p>As fotos marcadas com ❤️ pela Marina no grupo Kombi Disney entram aqui automaticamente.</p>
    </section>`
  }
  const galeria = fotos.map((foto) => foto.arquivo).join('|')
  const cards = fotos
    .map((foto, index) => {
      const alt = foto.legenda || `Foto ${index + 1} do mural`
      const caption = foto.legenda ? `<figcaption>${esc(foto.legenda)}</figcaption>` : ''
      return `<figure class="mural-foto-card">
        <button type="button" class="mural-foto" data-mural-foto="${esc(foto.arquivo)}" data-mural-alt="${esc(alt)}" data-mural-galeria="${esc(galeria)}">
          <img src="${esc(asset(foto.arquivo))}" alt="${esc(alt)}" loading="lazy" />
        </button>
        ${caption}
      </figure>`
    })
    .join('')
  return `<section class="card mural-fotos">
    <h2>Mural de Fotos</h2>
    <div class="mural-grade">${cards}</div>
  </section>`
}

function renderVideo(dia) {
  const video = videoDoDia(dia)
  if (!video) {
    return `<section class="card mural-vazio">
      <h2>Mini Vídeo do Dia</h2>
      <p>Quando a Marina gravar o mini vídeo deste dia, ele aparece aqui.</p>
    </section>`
  }
  const poster = video.poster ? ` poster="${esc(asset(video.poster))}"` : ''
  const titulo = video.titulo ? `<h3>${esc(titleCasePt(video.titulo))}</h3>` : ''
  const legenda = video.legenda ? `<p>${esc(video.legenda)}</p>` : ''
  return `<section class="card mural-video">
    <h2>Mini Vídeo do Dia</h2>
    ${titulo}
    <video controls playsinline preload="metadata"${poster}>
      <source src="${esc(asset(video.arquivo))}" type="video/mp4" />
    </video>
    ${legenda}
  </section>`
}

function renderDiario(dia) {
  const diario = diarioDoDia(dia)
  if (!diario.texto) {
    return `<section class="card mural-diario mural-vazio">
      <h2>Diário do Dia</h2>
      <p>As memórias deste dia vão aparecer aqui, com o jeitinho da viagem.</p>
    </section>`
  }
  const titulo = diario.titulo ? `<h3>${esc(titleCasePt(diario.titulo))}</h3>` : ''
  return `<section class="card mural-diario">
    <h2>Diário do Dia</h2>
    ${titulo}
    <p>${esc(diario.texto)}</p>
  </section>`
}

function renderDia(state, dia) {
  const viagem = diaViagem(state, dia.data)
  const tituloDia = viagem?.titulo ? titleCasePt(viagem.titulo) : ''
  const fotos = fotosDoDia(dia)
  return `<article class="mural-dia" data-mural-data="${esc(dia.data)}">
    <header class="mural-dia-head">
      <p class="kicker">${esc(dataMural(dia.data))}</p>
      ${tituloDia ? `<h2>${esc(tituloDia)}</h2>` : ''}
    </header>
    ${renderMuralFotos(dia, fotos)}
    ${renderVideo(dia)}
    ${renderDiario(dia)}
  </article>`
}

export function renderMural(state) {
  const titulo = titleCasePt(state.mural?.titulo || 'Mural de Fotos e Diário de Viagem')
  if (!state.mural?.dias?.length) {
    return `<div class="title-row"><img class="title-sticker" src="${esc(asset('icons/mickey/coracao-vermelho.png'))}" alt="" aria-hidden="true" /><h1>${esc(titulo)}</h1></div>
      <p class="card">Não consegui abrir o mural. Conecta na internet e tenta de novo.</p>`
  }
  const atual = state.muralDia || 'todos'
  const dias = state.mural.dias.filter((dia) => atual === 'todos' || dia.data === atual)
  const blocos = dias.map((dia) => renderDia(state, dia)).join('')
  return `<div class="title-row"><img class="title-sticker" src="${esc(asset('icons/mickey/coracao-vermelho.png'))}" alt="" aria-hidden="true" /><h1>${esc(titulo)}</h1></div>
    <p class="lede mural-lede">Fotos, mini vídeos e memórias de cada dia da viagem.</p>
    <p class="fine mural-acervo">No acervo da viagem já estão guardadas ${esc(resumoAcervo(state))}.</p>
    ${renderFiltro(state)}
    ${blocos || '<p class="card">Nenhum dia encontrado.</p>'}`
}

export function renderMuralLightbox(state) {
  if (!state.muralFoto) return ''
  const path = muralFoto(state.muralFoto)
  if (!path) return ''
  const alt = state.muralFotoAlt || 'Foto do mural'
  const galeria = Array.isArray(state.muralGaleria) ? state.muralGaleria.map(muralFoto).filter(Boolean) : []
  const index = galeria.indexOf(path)
  const nav = galeria.length > 1
    ? `<div class="mural-lightbox-nav">
        <button type="button" data-mural-foto-nav="-1">Anterior</button>
        <span>${index + 1} de ${galeria.length}</span>
        <button type="button" data-mural-foto-nav="1">Próxima</button>
      </div>`
    : ''
  return `<div class="mural-lightbox" role="dialog" aria-modal="true" aria-label="${esc(alt)}">
    <button type="button" class="mural-lightbox-close" data-mural-close>Fechar</button>
    <img src="${esc(asset(path))}" alt="${esc(alt)}" />
    ${nav}
  </div>`
}

export function muralPageTitle(state, fallback) {
  if (state.view === 'mural') return 'Mural de Fotos e Diário de Viagem · Kombi Disney'
  return fallback
}
