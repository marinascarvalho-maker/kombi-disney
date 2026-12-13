import { nextIsoCompact, zonedWallToDate } from './time.js'

function icsEscape(value) {
  return String(value ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\n|\r/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;')
}

function uid(seed) {
  let h = 2166136261
  const s = String(seed)
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return `kombi-${(h >>> 0).toString(36)}@kombi-disney`
}

function utcStamp(date) {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')
}

export function eventsFromReminders(list) {
  return (list || [])
    .filter((item) => /^\d{4}-\d{2}-\d{2}$/.test(String(item?.data || '')))
    .map((item) => ({
      date: item.data,
      summary: `${item.emoji ? `${item.emoji} ` : ''}${item.texto || ''}`.trim(),
      description: item.status || '',
    }))
}

export function eventsFromDay(day) {
  return (day?.itens || []).map((item) => ({
    date: day.data,
    time: /^\d{2}:\d{2}$/.test(item.hora || '') ? item.hora : '',
    summary: `${item.emoji ? `${item.emoji} ` : ''}${item.nome || ''}`.trim(),
    description: [item.detalhe, item.status, item.ingresso, item.quem_texto].filter(Boolean).join(' · '),
  }))
}

export function buildIcs(events, calName = 'Kombi Disney') {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Kombi Disney//PT-BR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${icsEscape(calName)}`,
    'X-WR-TIMEZONE:America/New_York',
  ]
  const now = utcStamp(new Date())
  for (const ev of events) {
    if (!ev?.date || !ev.summary || !/^\d{4}-\d{2}-\d{2}$/.test(ev.date)) continue
    lines.push('BEGIN:VEVENT')
    lines.push(`UID:${uid(`${ev.date}|${ev.time || ''}|${ev.summary}`)}`)
    lines.push(`DTSTAMP:${now}`)
    if (ev.time && /^\d{2}:\d{2}$/.test(ev.time)) {
      const start = zonedWallToDate(ev.date, ev.time, 'America/New_York')
      const end = new Date(start.getTime() + 60 * 60 * 1000)
      lines.push(`DTSTART:${utcStamp(start)}`)
      lines.push(`DTEND:${utcStamp(end)}`)
    } else {
      lines.push(`DTSTART;VALUE=DATE:${ev.date.replace(/-/g, '')}`)
      lines.push(`DTEND;VALUE=DATE:${nextIsoCompact(ev.date)}`)
    }
    lines.push(`SUMMARY:${icsEscape(ev.summary)}`)
    const description = [ev.description, 'Horário de Orlando.'].filter(Boolean).join('\n')
    lines.push(`DESCRIPTION:${icsEscape(description)}`)
    lines.push('END:VEVENT')
  }
  lines.push('END:VCALENDAR')
  return `${lines.join('\r\n')}\r\n`
}

export function downloadText(filename, text, mime = 'text/calendar') {
  const blob = new Blob([text], { type: `${mime};charset=utf-8` })
  const a = document.createElement('a')
  const href = URL.createObjectURL(blob)
  a.href = href
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(href), 2000)
}
