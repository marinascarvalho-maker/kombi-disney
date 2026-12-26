import { asset, esc } from './lib/text.js'

export const WISHLIST_PESSOAS = ['Marina', 'Gama', 'Malu', 'Mila', 'Celina', 'Geral']
export const WISHLIST_FILTROS = ['todos', ...WISHLIST_PESSOAS]

const FALLBACK_ITENS = [
  { id: 'computador-marina', item: 'Computador', pessoa: 'Marina' },
  { id: 'mochila-gama', item: 'Mochila', pessoa: 'Gama' },
  {
    id: 'camisa-burberry-gama',
    item: 'Camisa Burberry (Principalmente Branca de Botão)',
    pessoa: 'Gama',
    detalhe: 'Sempre olhar as camisas da Burberry. Prioridade para uma camisa branca de botão para substituir a dele, que está desgastada na axila.',
  },
  {
    id: 'camisas-lisas-gama',
    item: 'Camisas Lisas em Tecidos Diferenciados',
    pessoa: 'Gama',
    detalhe: 'Como ele já tem muitas camisas, procurar apenas peças lisas com tecidos super diferenciados.',
  },
  {
    id: 'camisas-polo-gama',
    item: 'Camisas Polo (Conferir Cores Antes)',
    pessoa: 'Gama',
    detalhe: 'Conferir as fotos das cores que ele já tem, que a Marina vai enviar para catalogar, para não repetir.',
  },
  { id: 'birken-mila', item: 'Birken?', pessoa: 'Mila' },
  { id: 'mochila-celina', item: 'Mochila', pessoa: 'Celina' },
  { id: 'ralph-lauren-malu', item: 'Camisa / Suéter Ralph Lauren', pessoa: 'Malu' },
]

function pessoaOk(value) {
  return WISHLIST_PESSOAS.includes(value) ? value : 'Geral'
}

export function filtroWishlistOk(value) {
  return WISHLIST_FILTROS.includes(value) ? value : 'todos'
}

function itemOk(entry) {
  if (!entry || typeof entry !== 'object') return null
  const id = String(entry.id || '').trim()
  const item = String(entry.item || '').trim()
  if (!id || !item) return null
  const detalhe = String(entry.detalhe || '').trim().slice(0, 240)
  return {
    id,
    item: item.slice(0, 80),
    pessoa: pessoaOk(String(entry.pessoa || '').trim()),
    detalhe,
    manual: Boolean(entry.manual),
  }
}

export function itensWishlist(state) {
  const base = Array.isArray(state.wishlist?.itens) ? state.wishlist.itens : FALLBACK_ITENS
  const padrao = base.map((entry) => itemOk({ ...entry, manual: false })).filter(Boolean)
  const extra = Array.isArray(state.wishlistExtra) ? state.wishlistExtra.map((entry) => itemOk({ ...entry, manual: true })).filter(Boolean) : []
  const seen = new Set(padrao.map((entry) => entry.id))
  return [...padrao, ...extra.filter((entry) => !seen.has(entry.id))]
}

export function wishlistMarcada(state, id) {
  return Boolean(state.wishlistDone?.has(id))
}

function renderFiltros(state, itens) {
  const filtro = filtroWishlistOk(state.wishlistFilter || 'todos')
  const chips = [
    `<button type="button" class="filter" data-wishlist-filter="todos" aria-pressed="${filtro === 'todos' ? 'true' : 'false'}">Todos ${itens.length}</button>`,
    ...WISHLIST_PESSOAS.map((pessoa) => {
      const count = itens.filter((entry) => entry.pessoa === pessoa).length
      const on = filtro === pessoa
      return `<button type="button" class="filter" data-wishlist-filter="${esc(pessoa)}" aria-pressed="${on ? 'true' : 'false'}">${esc(pessoa)} ${count}</button>`
    }),
  ].join('')
  return `<div class="filters wishlist-filtros" aria-label="Filtrar Por Membro">${chips}</div>`
}

export function renderWishlist(state) {
  const itens = itensWishlist(state)
  const feitos = itens.filter((entry) => wishlistMarcada(state, entry.id)).length
  const pendentes = itens.length - feitos
  const filtro = filtroWishlistOk(state.wishlistFilter || 'todos')
  const pessoasVisiveis = filtro === 'todos' ? WISHLIST_PESSOAS : [filtro]
  const grupos = pessoasVisiveis.map((pessoa) => {
    const rows = itens.filter((entry) => entry.pessoa === pessoa)
    if (!rows.length) return ''
    const list = rows.map((entry) => {
      const on = wishlistMarcada(state, entry.id)
      const remove = entry.manual
        ? `<button type="button" class="wishlist-remove" data-wishlist-remove="${esc(entry.id)}">Remover</button>`
        : ''
      const detalhe = entry.detalhe || entry.pessoa
      return `<div class="wishlist-row">
        <button type="button" class="dica-item${on ? ' is-on' : ''}" data-wishlist="${esc(entry.id)}" aria-pressed="${on ? 'true' : 'false'}">
          <span class="box" aria-hidden="true">${on ? '✓' : ''}</span>
          <span class="dica-item-text">
            <span class="dica-item-nome">${esc(entry.item)}</span>
            <span class="dica-item-detalhe">${esc(detalhe)}</span>
          </span>
        </button>
        ${remove}
      </div>`
    }).join('')
    return `<section class="dica-grupo wishlist-grupo">
      <h3>${esc(pessoa)}</h3>
      ${list}
    </section>`
  }).join('')
  const pessoaAtual = pessoaOk(state.wishlistPessoa || 'Marina')
  const options = WISHLIST_PESSOAS.map((pessoa) => {
    const selected = pessoa === pessoaAtual ? ' selected' : ''
    return `<option value="${esc(pessoa)}"${selected}>${esc(pessoa)}</option>`
  }).join('')
  const vazio = filtro === 'todos' ? 'Nenhum item na wishlist.' : `Nenhum item de ${filtro} na wishlist.`
  return `<div class="title-row">${imgSafe()}<h1>Wishlist de Compras</h1></div>
    <p class="lede looks-lede">Lista da família da Marina. Toque no item para marcar o que já comprou. A marca fica só neste celular.</p>
    <section class="card wishlist-contador" aria-live="polite">
      <h2>Itens da Lista</h2>
      <p class="wishlist-contador-linha"><strong>${feitos}</strong> Comprados · <strong>${pendentes}</strong> Pendentes</p>
    </section>
    ${renderFiltros(state, itens)}
    ${grupos || `<p class="card">${esc(vazio)}</p>`}
    <section class="card wishlist-form-card">
      <h2>Adicionar Novo Item</h2>
      <form id="wishlist-form" class="wishlist-form" autocomplete="off">
        <label class="field" for="wishlist-nome">Nome do Item
          <input id="wishlist-nome" name="wishlist-nome" type="text" maxlength="80" value="${esc(state.wishlistNome || '')}" placeholder="Ex.: Tênis" />
        </label>
        <label class="field" for="wishlist-pessoa">De Quem É
          <select id="wishlist-pessoa" name="wishlist-pessoa">${options}</select>
        </label>
        <button type="submit" class="btn-red">Adicionar Item</button>
      </form>
    </section>`
}

function imgSafe() {
  return `<img class="title-sticker" src="${esc(asset('icons/mickey/estrela-grande.png'))}" alt="" aria-hidden="true" />`
}

export function wishlistTabButton(active) {
  const on = active ? ' aria-current="page"' : ''
  return `<button type="button" data-nav="wishlist"${on}><img src="${esc(asset('icons/mickey/estrela-grande.png'))}" alt="" aria-hidden="true" /><span>Wishlist</span></button>`
}
