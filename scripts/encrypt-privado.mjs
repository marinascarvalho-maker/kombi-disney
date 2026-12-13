import { readFileSync, writeFileSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { encryptJson } from '../src/lib/crypto.js'

const input = process.argv[2]
const code = process.env.FAMILY_CODE
if (!input || !code) {
  console.error('Uso: FAMILY_CODE="o-codigo" node scripts/encrypt-privado.mjs /caminho/fora/do/repo/privado.json')
  process.exit(1)
}
if (code.length < 4) {
  console.error('O código precisa ter pelo menos 4 caracteres.')
  process.exit(1)
}

const repo = resolve('.')
const file = resolve(input)
if (file === repo || file.startsWith(`${repo}${sep}`)) {
  console.error('O JSON privado precisa ficar fora deste repositório. Ele não pode ser commitado.')
  process.exit(1)
}

const data = JSON.parse(readFileSync(file, 'utf8'))
if (!data?.casa?.endereco || !data?.casa?.rotas_ate_casa) {
  console.error('O arquivo não tem casa.endereco e casa.rotas_ate_casa.')
  process.exit(1)
}

const enc = await encryptJson(data, code)
const out = resolve('public/privado.enc.json')
writeFileSync(out, `${JSON.stringify(enc)}\n`)
console.log(`Escrevi public/privado.enc.json (${enc.ciphertext.length} caracteres cifrados, PBKDF2 ${enc.iterations} voltas).`)
console.log('O JSON original não foi copiado para o repositório.')
console.log('Se o código mudou, atualize FAMILY_CODE também no teste: scripts/check.mjs usa process.env.FAMILY_CODE ou o placeholder.')
