export function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export function slug(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

export function cap(value) {
  const s = String(value ?? '')
  if (!s) return ''
  return s.charAt(0).toLocaleUpperCase('pt-BR') + s.slice(1)
}

const SMALL_WORDS = new Set([
  'de', 'da', 'do', 'das', 'dos', 'e', 'em', 'no', 'na', 'nos', 'nas',
  'com', 'a', 'o', 'os', 'as', 'ao', 'aos', 'à', 'às', 'pra', 'para', 'por',
  'um', 'uma', 'num', 'numa', 'pelo', 'pela', 'pelos', 'pelas', 'ou',
  'of', 'the', 'and',
])

/** Title Case em português: cada palavra começa maiúscula, conectivos curtos ficam minúsculos. */
export function titleCasePt(value) {
  let index = 0
  return String(value ?? '').replace(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu, (word) => {
    const first = index === 0
    index += 1
    const lower = word.toLocaleLowerCase('pt-BR')
    if (!first && SMALL_WORDS.has(lower)) return lower
    if (/^[A-Z0-9]{2,}$/.test(word) && (word.length <= 6 || /\d/.test(word))) return word
    return lower.charAt(0).toLocaleUpperCase('pt-BR') + lower.slice(1)
  })
}

const STATUS_LABEL = {
  CONFIRMADO: 'Confirmado',
  'A COMPRAR': 'A Comprar',
  'A RESERVAR': 'A Reservar',
  SUGESTÃO: 'Sugestão',
  PENDENTE: 'Pendente',
}

export function statusLabel(status) {
  if (STATUS_LABEL[status]) return STATUS_LABEL[status]
  return titleCasePt(status || '')
}

export function ingressoLabel(text) {
  const value = String(text || '').trim().toLocaleLowerCase('pt-BR')
  if (value === 'já tem ingresso') return 'Ingresso Comprado'
  if (value === 'já tem passagem') return 'Passagem Comprada'
  return titleCasePt(text)
}

export function safeUrl(value) {
  try {
    const url = new URL(String(value))
    if (url.protocol === 'https:' || url.protocol === 'http:') return url.href
  } catch {
    /* endereço inválido */
  }
  return ''
}

export function safeTel(value) {
  const raw = String(value ?? '').trim()
  if (!raw) return ''
  const n = raw.replace(/[^\d+]/g, '')
  if (n.replace(/\D/g, '').length < 3) return ''
  return `tel:${n}`
}

export function safeMailto(value) {
  const raw = String(value ?? '').trim()
  if (!/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(raw)) return ''
  return `mailto:${raw}`
}

export function safeIcon(path) {
  if (typeof path !== 'string') return ''
  return /^icons\/[a-z0-9/-]+\.png$/.test(path) ? path : ''
}

export function statusClass(status) {
  return `st-${slug(status || 'pendente')}`
}

export function joinNames(names) {
  const list = names.filter(Boolean)
  if (list.length <= 1) return list[0] || ''
  if (list.length === 2) return `${list[0]} e ${list[1]}`
  return `${list.slice(0, -1).join(', ')} e ${list[list.length - 1]}`
}

export function fillRoute(template, lat, lng) {
  if (!template || lat == null || lng == null) return ''
  return safeUrl(
    String(template).replaceAll('{lat}', String(lat)).replaceAll('{lng}', String(lng)),
  )
}

export function stableId(prefix, parts) {
  const s = parts.join('|')
  let h = 2166136261
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return `${prefix}${(h >>> 0).toString(36)}`
}

export function asset(path) {
  const base = import.meta.env?.BASE_URL || './'
  const clean = String(path || '').replace(/^\.\//, '').replace(/^\//, '')
  return `${base}${clean}`
}
