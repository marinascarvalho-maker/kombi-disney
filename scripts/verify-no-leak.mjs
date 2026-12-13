import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

const secretPath = process.argv[2]
if (!secretPath) {
  console.error('Uso: node scripts/verify-no-leak.mjs /caminho/fora/do/repo/privado.json')
  process.exit(1)
}

const data = JSON.parse(readFileSync(secretPath, 'utf8'))
const needles = []
function add(kind, value) {
  if (typeof value === 'string' && value.trim().length >= 8) needles.push([kind, value])
}
add('endereco', data.casa?.endereco)
add('lat', String(data.casa?.lat ?? ''))
add('lng', String(data.casa?.lng ?? ''))
for (const [key, value] of Object.entries(data.casa?.rotas_ate_casa || {})) add(`rota-${key}`, value)
for (const contato of data.contatos || []) add('telefone', contato.telefone)
for (const item of data.lembretes_privados || []) add('lembrete', item.texto)

const skip = new Set(['node_modules', '.git'])
let bad = 0

function walk(dir) {
  for (const name of readdirSync(dir)) {
    if (skip.has(name)) continue
    const path = join(dir, name)
    const stat = statSync(path)
    if (stat.isDirectory()) {
      walk(path)
      continue
    }
    if (stat.size > 8_000_000) continue
    const buf = readFileSync(path)
    const rel = relative('.', path)
    for (const [kind, value] of needles) {
      if (buf.includes(Buffer.from(value))) {
        console.error(`VAZAMENTO em ${rel}: ${kind}`)
        bad += 1
      }
    }
  }
}

walk('.')
if (bad) {
  console.error(`${bad} ocorrência(s). O texto puro do privado não pode estar no repositório.`)
  process.exit(1)
}
console.log(`ok: nenhum dado privado em texto puro (${needles.length} marcas)`)
