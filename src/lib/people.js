import { slug } from './text.js'

export function findIconFile(person, icons) {
  if (!person || !icons) return null
  const direct = person.icone_personagem
  if (typeof direct === 'string' && direct) {
    if (icons[direct]?.arquivo) return icons[direct].arquivo
    if (/^icons\/[a-z0-9/-]+\.png$/.test(direct)) return direct
  }
  const name = slug(person.personagem_favorito)
  if (!name) return null
  if (icons[name]?.arquivo) return icons[name].arquivo
  const hit = Object.entries(icons).find(([key]) => slug(key) === name)
  return hit ? hit[1].arquivo : null
}

export function attendance(item, day, personId) {
  if (!personId) return 'neutral'
  const explicit = item.quem?.length ? item.quem : day.quem_padrao?.length ? day.quem_padrao : null
  if (!explicit) return 'all'
  return explicit.includes(personId) ? 'in' : 'out'
}
