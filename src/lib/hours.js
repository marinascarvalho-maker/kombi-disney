export function parseHM(value) {
  const match = /^(\d{2}):(\d{2})$/.exec(String(value || ''))
  if (!match) return null
  return Number(match[1]) * 60 + Number(match[2])
}

export function fmtClock(value) {
  if (value == null || value === '') return ''
  const match = /^(\d{2}):(\d{2})$/.exec(String(value))
  if (!match) return String(value)
  const hour = String(Number(match[1]))
  return match[2] === '00' ? `${hour}h` : `${hour}h${match[2]}`
}

export function formatDuration(mins) {
  const n = Math.max(0, Math.round(mins))
  if (n < 60) return `${n} min`
  const h = Math.floor(n / 60)
  const m = n % 60
  const hora = h === 1 ? '1 hora' : `${h} horas`
  if (m === 0) return hora
  return `${h} h ${m} min`
}

export function nextItemIndex(items, nowMin) {
  for (let i = 0; i < items.length; i += 1) {
    const mins = parseHM(items[i].hora)
    if (mins == null) continue
    if (mins > nowMin) return i
  }
  return -1
}

export function currentItemIndex(items, nowMin, windowMin = 90) {
  let current = -1
  for (let i = 0; i < items.length; i += 1) {
    const mins = parseHM(items[i].hora)
    if (mins == null) continue
    if (mins <= nowMin && nowMin - mins <= windowMin) current = i
  }
  return current
}

/**
 * Horário do JSON. "a confirmar" nunca vira "Aberto agora".
 * Sem hora numérica, o texto é o que está no arquivo (ou "Horário a confirmar").
 */
export function openState(horas, nowMin, isToday) {
  if (!horas) return { text: 'Horário a confirmar', kind: 'unknown' }
  const pending = horas.status === 'a confirmar'
  const abre = parseHM(horas.abre)
  const fecha = parseHM(horas.fecha)
  const abreTxt = fmtClock(horas.abre)
  const fechaTxt = fmtClock(horas.fecha)

  if (abre == null && !abreTxt) {
    return { text: 'Horário a confirmar', kind: 'unknown' }
  }
  if (abre == null) {
    const range = fechaTxt ? `${abreTxt}–${fechaTxt}` : abreTxt
    return { text: pending ? `${range} · a confirmar` : range, kind: 'text' }
  }

  const range = fecha != null ? `${fmtClock(horas.abre)}–${fmtClock(horas.fecha)}` : fmtClock(horas.abre)
  if (pending || !isToday) {
    return { text: pending ? `${range} · a confirmar` : range, kind: pending ? 'pending' : 'hours' }
  }
  if (nowMin < abre) {
    return { text: `Abre em ${formatDuration(abre - nowMin)}`, kind: 'soon' }
  }
  if (fecha == null || nowMin < fecha) {
    const tail = fecha != null ? ` · fecha em ${formatDuration(fecha - nowMin)}` : ''
    return { text: `Aberto agora${tail}`, kind: 'open' }
  }
  return { text: 'Fechado', kind: 'closed' }
}

export function distanceLine(daCasa) {
  if (!daCasa) return ''
  if (typeof daCasa.min === 'number' && typeof daCasa.km === 'number') {
    const km = daCasa.km.toLocaleString('pt-BR', { maximumFractionDigits: 1 })
    return `${formatDuration(daCasa.min)} · ${km} km da casa · sem trânsito`
  }
  return daCasa.texto || ''
}
