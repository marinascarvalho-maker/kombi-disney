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
