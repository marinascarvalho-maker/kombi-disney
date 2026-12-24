import { asset, esc } from './lib/text.js'

export const WISHLIST_PESSOAS = ['Marina', 'Gama', 'Malu', 'Mila', 'Celina', 'Geral']

const FALLBACK_ITENS = [
  { id: 'computador-marina', item: 'Computador', pessoa: 'Marina' },
  { id: 'mochila-gama', item: 'Mochila', pessoa: 'Gama' },
  { id: 'birken-mila', item: 'Birken?', pessoa: 'Mila' },
  { id: 'mochila-celina', item: 'Mochila', pessoa: 'Celina' },
  { id: 'ralph-lauren-malu', item: 'Camisa / Suéter Ralph Lauren', pessoa: 'Malu' },
]

function pessoaOk(value) {
  return WISHLIST_PESSOAS.includes(value) ? value : 'Geral'
}

function itemOk(entry) {
  if (!entry || typeof entry !== 'object') return null
  const id = String(entry.id || '').trim()
  const item = String(entry.item || '').trim()
  if (!id || !item) return null
  return {
    id,
    item: item.slice(0, 80),
    pessoa: pessoaOk(String(entry.pessoa || '').trim()),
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

export function renderWishlist(state) {
  const itens = itensWishlist(state)
  const feitos = itens.filter((entry) => wishlistMarcada(state, entry.id)).length
  const pendentes = itens.length - feitos
  const grupos = WISHLIST_PESSOAS.map((pessoa) => {
    const rows = itens.filter((entry) => entry.pessoa === pessoa)
    if (!rows.length) return ''
    const list = rows.map((entry) => {
      const on = wishlistMarcada(state, entry.id)
      const remove = entry.manual
        ? `<button type="button" class="wishlist-remove" data-wishlist-remove="${esc(entry.id)}">Remover</button>`
        : ''
      return `<div class="wishlist-row">
        <button type="button" class="dica-item${on ? ' is-on' : ''}" data-wishlist="${esc(entry.id)}" aria-pressed="${on ? 'true' : 'false'}">
          <span class="box" aria-hidden="true">${on ? '✓' : ''}</span>
          <span class="dica-item-text">
            <span class="dica-item-nome">${esc(entry.item)}</span>
            <span class="dica-item-detalhe">${esc(entry.pessoa)}</span>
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
  return `<div class="title-row">${imgSafe()}<h1>Wishlist de Compras</h1></div>
    <p class="lede looks-lede">Lista da família da Marina. Toque no item para marcar o que já comprou. A marca fica só neste celular.</p>
    <section class="card wishlist-contador" aria-live="polite">
      <h2>Itens da Lista</h2>
      <p class="wishlist-contador-linha"><strong>${feitos}</strong> Comprados · <strong>${pendentes}</strong> Pendentes</p>
    </section>
    ${grupos || '<p class="card">Nenhum item na wishlist.</p>'}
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
