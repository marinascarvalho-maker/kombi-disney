const ZONE = 'America/New_York'
const HOME = 'America/Fortaleza'

export function daysBetween(isoA, isoB) {
  const a = Date.UTC(...isoA.split('-').map((n, i) => (i === 1 ? Number(n) - 1 : Number(n))))
  const b = Date.UTC(...isoB.split('-').map((n, i) => (i === 1 ? Number(n) - 1 : Number(n))))
  return Math.round((b - a) / 86400000)
}

export function tripPhase(todayISO, inicio, fim) {
  if (todayISO < inicio) {
    return { phase: 'antes', faltam: daysBetween(todayISO, inicio) }
  }
  if (todayISO > fim) return { phase: 'depois' }
  return {
    phase: 'durante',
    dia: daysBetween(inicio, todayISO) + 1,
    total: daysBetween(inicio, fim) + 1,
  }
}

export function countdownLabel(n) {
  if (n === 1) return 'Falta 1 dia'
  return `Faltam ${n} dias`
}

export function zonedWallToDate(iso, hhmm, timeZone = ZONE) {
  const [y, mo, d] = iso.split('-').map(Number)
  const [h, mi] = hhmm.split(':').map(Number)
  let utc = Date.UTC(y, mo - 1, d, h, mi)
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
  for (let i = 0; i < 4; i += 1) {
    const parts = Object.fromEntries(fmt.formatToParts(new Date(utc)).map((p) => [p.type, p.value]))
    const hour = parts.hour === '24' ? 0 : Number(parts.hour)
    const asUTC = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day), hour, Number(parts.minute))
    const want = Date.UTC(y, mo - 1, d, h, mi)
    const diff = want - asUTC
    if (diff === 0) break
    utc += diff
  }
  return new Date(utc)
}

export function orlandoWallToDate(input) {
  const match = /^(\d{4}-\d{2}-\d{2})(?:T(\d{2}:\d{2}))?$/.exec(String(input || ''))
  if (!match) return new Date()
  return zonedWallToDate(match[1], match[2] || '09:00', ZONE)
}

export function zonedParts(date, timeZone) {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
  const parts = Object.fromEntries(fmt.formatToParts(date).map((p) => [p.type, p.value]))
  const hour = parts.hour === '24' ? '00' : parts.hour
  return {
    iso: `${parts.year}-${parts.month}-${parts.day}`,
    hhmm: `${hour}:${parts.minute}`,
    minutes: Number(hour) * 60 + Number(parts.minute),
  }
}

export function orlandoNow(date) {
  return zonedParts(date, ZONE)
}

export function fortalezaNow(date) {
  return zonedParts(date, HOME)
}

export function formatLong(iso, { year = true, weekday = true } = {}) {
  const [y, m, d] = iso.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d, 15))
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'UTC',
    weekday: weekday ? 'long' : undefined,
    day: 'numeric',
    month: 'long',
    year: year ? 'numeric' : undefined,
  }).format(dt)
}

export function formatTemp(n) {
  if (typeof n !== 'number' || Number.isNaN(Number(n))) return '—'
  const value = Number(n)
  return `${value.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}°`
}

export function formatKm(n) {
  if (typeof n !== 'number' || Number.isNaN(n)) return ''
  return `${n.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} km`
}

export function nextIsoCompact(iso) {
  const [y, m, d] = iso.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d + 1))
  const yy = dt.getUTCFullYear()
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0')
  const dd = String(dt.getUTCDate()).padStart(2, '0')
  return `${yy}${mm}${dd}`
}

export function reminderUrgency(dateText, todayISO) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dateText || ''))) return 'livre'
  if (dateText < todayISO) return 'atrasado'
  if (dateText === todayISO) return 'hoje'
  const n = daysBetween(todayISO, dateText)
  if (n === 1) return 'amanha'
  if (n <= 3) return 'breve'
  return 'futuro'
}

export const URGENCY_LABEL = {
  atrasado: 'Atrasado',
  hoje: 'Hoje',
  amanha: 'Amanhã',
  breve: 'Em breve',
  livre: 'Quando der',
  futuro: '',
}
