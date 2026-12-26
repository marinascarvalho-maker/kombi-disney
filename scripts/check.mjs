import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { clothingAdvice } from '../src/lib/clothes.js'
import { decryptJson } from '../src/lib/crypto.js'
import { currentItemIndex, nextItemIndex, openState } from '../src/lib/hours.js'
import { buildIcs } from '../src/lib/ics.js'
import { attendance, findIconFile } from '../src/lib/people.js'
import { fillRoute, ingressoLabel, safeMailto, safeTel, statusLabel, titleCasePt } from '../src/lib/text.js'
import { countdownLabel, formatLong, fortalezaNow, orlandoNow, orlandoWallToDate, tripPhase } from '../src/lib/time.js'
import { renderLooks } from '../src/familia-looks.js'
import { renderWishlist } from '../src/familia-wishlist.js'

const viagem = JSON.parse(readFileSync('public/viagem.json', 'utf8'))
const chegar = JSON.parse(readFileSync('public/como-chegar.json', 'utf8'))
const icons = JSON.parse(readFileSync('public/icons/icons.json', 'utf8'))
const enc = JSON.parse(readFileSync('public/privado.enc.json', 'utf8'))
const code = process.env.FAMILY_CODE || ''
const inicio = viagem.viagem.inicio
const fim = viagem.viagem.fim

assert.equal(viagem.dias.length, 13)
assert.equal(viagem.lembretes.some((item) => /visto/i.test(item.texto || '')), false)
assert.equal(viagem.participantes.length, 15)
const favoritos = Object.fromEntries(viagem.participantes.map((p) => [p.apelido, p.personagem_favorito]))
assert.deepEqual(favoritos, {
  Marina: 'Mickey',
  Gama: 'Rei Leão',
  Malu: 'Tinker Bell',
  Mila: 'Sullivan (Monstros S.A.)',
  Celina: 'Stitch',
  Bia: 'Bela, Nemo ou Dory',
  Jeff: 'Homem-Aranha',
  Gustavo: 'Mickey',
  Matheus: 'Homem-Aranha',
  'Tio Gama': 'Pateta',
  'Tia Valéria': 'Pequena Sereia (Ariel)',
  Thaís: 'Bela',
  Raul: 'Aurora',
  Bebel: 'Moana',
  Clarinha: 'Elsa',
})
assert.equal(viagem.lugares.length, 35)
assert.equal(inicio, '2026-12-26')
assert.equal(fim, '2027-01-07')

const antes = tripPhase('2026-12-20', inicio, fim)
assert.equal(antes.phase, 'antes')
assert.equal(antes.faltam, 6)
assert.equal(countdownLabel(6), 'Faltam 6 dias')
assert.equal(countdownLabel(1), 'Falta 1 dia')
assert.equal(tripPhase('2026-12-25', inicio, fim).faltam, 1)

const durante = tripPhase('2026-12-28', inicio, fim)
assert.equal(durante.phase, 'durante')
assert.equal(durante.dia, 3)
assert.equal(durante.total, 13)
assert.equal(tripPhase('2026-12-26', inicio, fim).dia, 1)
assert.equal(tripPhase('2027-01-05', inicio, fim).dia, 11)
assert.equal(tripPhase('2027-01-07', inicio, fim).dia, 13)
assert.equal(tripPhase('2027-01-08', inicio, fim).phase, 'depois')
assert.equal(tripPhase('2027-01-10', inicio, fim).phase, 'depois')

const wall = orlandoWallToDate('2026-12-28T10:00')
assert.equal(orlandoNow(wall).iso, '2026-12-28')
assert.equal(orlandoNow(wall).hhmm, '10:00')
assert.equal(fortalezaNow(wall).hhmm, '12:00')
assert.equal(orlandoNow(orlandoWallToDate('2027-01-05T16:00')).hhmm, '16:00')
assert.equal(orlandoNow(orlandoWallToDate('2027-01-10T09:00')).iso, '2027-01-10')

const mk = viagem.dias.find((day) => day.data === '2026-12-28')
const nextMk = nextItemIndex(mk.itens, 10 * 60)
assert.ok(mk.itens[nextMk].nome.includes('Turkey Leg'))
assert.ok(mk.itens[nextItemIndex(mk.itens, 11 * 60)].nome.includes('Desfile'))
assert.equal(currentItemIndex(mk.itens, 10 * 60), -1)
assert.equal(mk.itens[currentItemIndex(mk.itens, 8 * 60 + 30)].hora, '08:00')

const jan5 = viagem.dias.find((day) => day.data === '2027-01-05')
const nextJan = nextItemIndex(jan5.itens, 16 * 60)
assert.equal(jan5.itens[nextJan].hora, '19:30')
assert.equal(jan5.itens.some((item) => item.hora === '16:00'), true)

const aberto = openState({ abre: '08:00', fecha: '23:00', status: 'confirmado' }, 10 * 60, true)
assert.match(aberto.text, /Aberto agora/)
assert.match(aberto.text, /fecha em/)
const typico = openState({ abre: '06:00', fecha: '23:00', status: 'a confirmar' }, 10 * 60, true)
assert.equal(typico.text.includes('Aberto agora'), false)
assert.match(typico.text, /a confirmar/)
assert.equal(openState(null, 10 * 60, true).text, 'Horário a confirmar')
assert.equal(openState({ abre: null, fecha: null, status: 'confirmado' }, 10 * 60, true).text, 'Horário a confirmar')
assert.match(openState({ abre: 'amanhecer', fecha: 'pôr do sol', status: 'confirmado' }, 10 * 60, true).text, /amanhecer/)
assert.equal(openState({ abre: 'amanhecer', fecha: 'pôr do sol', status: 'confirmado' }, 10 * 60, true).text.includes('Aberto agora'), false)

const rules = viagem.mala_frio.regra_roupa_por_temperatura
assert.deepEqual(clothingAdvice(rules, { max: 24, min: 15, rainPct: null }), ['camiseta e bermuda'])
assert.deepEqual(clothingAdvice(rules, { max: 23.4, min: 12, rainPct: null }), ['camiseta e casaquinho leve'])
assert.deepEqual(clothingAdvice(rules, { max: 18, min: 12, rainPct: null }), ['camiseta e casaquinho leve'])
assert.ok(clothingAdvice(rules, { max: 17.9, min: 8, rainPct: null }).includes('casaco e calça'))
assert.ok(clothingAdvice(rules, { max: 22, min: 9, rainPct: null }).includes('touca e luva nas noites de parque'))
assert.equal(clothingAdvice(rules, { max: 22, min: 10, rainPct: 49 }).includes('capa de chuva'), false)
assert.ok(clothingAdvice(rules, { max: 22, min: 12, rainPct: 50 }).includes('capa de chuva'))

const day6 = viagem.dias.find((day) => day.data === '2027-01-06')
const itemTodos = day6.itens[0]
assert.equal(attendance(itemTodos, day6, 'thais'), 'out')
assert.equal(attendance(itemTodos, day6, 'marina'), 'in')
assert.equal(attendance(mk.itens[0], mk, 'marina'), 'all')
const boutique = mk.itens.find((item) => item.nome.includes('Bibbidi'))
assert.equal(attendance(boutique, mk, 'celina'), 'in')
assert.equal(attendance(boutique, mk, 'marina'), 'out')

assert.equal(findIconFile({ personagem_favorito: '', icone_personagem: null }, icons), null)
assert.match(findIconFile({ personagem_favorito: 'Stitch', icone_personagem: null }, icons), /stitch\.png$/)
assert.match(findIconFile({ personagem_favorito: 'Pato Donald', icone_personagem: null }, icons), /pato-donald\.png$/)
assert.match(findIconFile({ personagem_favorito: '', icone_personagem: 'olaf' }, icons), /olaf\.png$/)

const href = fillRoute('https://maps.example/?destination={lat},{lng}', 28.1, -81.2)
assert.equal(href, 'https://maps.example/?destination=28.1,-81.2')
assert.equal(fillRoute('javascript:alert(1)', 1, 2), '')
assert.equal(safeTel('(407) 939-3463'), 'tel:4079393463')
assert.equal(safeMailto('hello@raglanroad.com'), 'mailto:hello@raglanroad.com')
assert.equal(safeMailto('javascript:alert(1)'), '')

const ics = buildIcs([{ date: '2026-12-28', time: '10:00', summary: 'Teste da Kombi', description: 'sem endereço' }])
assert.match(ics, /DTSTART:20261228T150000Z/)
assert.match(ics, /SUMMARY:Teste da Kombi/)
assert.equal(ics.includes('rotas_ate_casa'), false)

assert.equal(titleCasePt('Modo família'), 'Modo Família')
assert.equal(titleCasePt('Dicas de compras'), 'Dicas de Compras')
assert.equal(titleCasePt('Mala de frio'), 'Mala de Frio')
assert.equal(titleCasePt('Como instalar'), 'Como Instalar')
assert.equal(titleCasePt('A turma'), 'A Turma')
assert.equal(titleCasePt('Dia 3 de 13'), 'Dia 3 de 13')
assert.equal(titleCasePt('Supermercado, churrasco + ICE!'), 'Supermercado, Churrasco + ICE!')
assert.equal(titleCasePt('Compras + jantar de despedida'), 'Compras + Jantar de Despedida')
assert.equal(titleCasePt('Volta pra casa'), 'Volta pra Casa')
assert.equal(titleCasePt('Aniversário da Thaís'), 'Aniversário da Thaís')
assert.equal(statusLabel('A RESERVAR'), 'A Reservar')
assert.equal(statusLabel('CONFIRMADO'), 'Confirmado')
assert.equal(ingressoLabel('já tem ingresso'), 'Ingresso Comprado')
for (const day of viagem.dias) {
  assert.equal(day.titulo, titleCasePt(day.titulo), day.data)
}
const lookByDate = Object.fromEntries(viagem.dias.map((day) => [day.data, day.look_do_dia?.texto]))
assert.equal(lookByDate['2026-12-26'], 'Todo Mundo de Preto — Look Oficial da Viagem (Casaco / Moletom da Viagem)')
assert.equal(titleCasePt(lookByDate['2026-12-26']), 'Todo Mundo de Preto — Look Oficial da Viagem (Casaco / Moletom da Viagem)')
assert.equal(/camisa/i.test(lookByDate['2026-12-26']), false)
assert.equal(/camisa/i.test(viagem.compras.roupa_do_dia), false)
assert.match(viagem.compras.roupa_do_dia, /casaco \/ moletom da viagem/)
assert.equal(lookByDate['2026-12-28'], 'Todo Mundo de Off-White (ou Off-White com Vermelho)')
assert.equal(lookByDate['2026-12-30'], 'Todos de Preto (Look da Viagem)')
assert.equal(viagem.dias.find((day) => day.data === '2026-12-30').itens.find((item) => item.nome === 'Fotos em Família com Fotógrafo').hora, '13:00')
assert.match(viagem.dias.find((day) => day.data === '2026-12-30').itens.find((item) => item.nome === 'Fotos em Família com Fotógrafo').detalhe, /13h00 às 14h00/)
for (const day of viagem.dias) {
  if (day.data === '2026-12-26' || day.data === '2026-12-28' || day.data === '2026-12-30') continue
  assert.equal(day.look_do_dia?.texto, 'Livre', day.data)
}
assert.match(viagem.compras.roupa_do_dia, /preto/)
assert.match(viagem.compras.roupa_do_dia, /off-white/)
assert.match(viagem.compras.roupa_do_dia, /livre/)
assert.equal(viagem.compras.roupa_do_dia.includes('Grifinória'), false)
assert.equal(viagem.compras.roupa_do_dia.includes('Toy Story'), false)
assert.equal(viagem.compras.roupa_do_dia.includes('Grinch'), false)
assert.equal(JSON.stringify(viagem.dias.map((day) => day.look_do_dia)).includes('Toy Story'), false)
assert.equal(JSON.stringify(viagem.dias.map((day) => day.look_do_dia)).includes('Grifinória'), false)

assert.equal(enc.alg, 'AES-GCM')
assert.equal(enc.kdf, 'PBKDF2')
assert.ok(enc.iterations >= 100000)
assert.equal(enc.casa, undefined)
assert.equal(JSON.stringify(viagem).includes('rotas_ate_casa'), false)
assert.equal(JSON.stringify(viagem).includes('lembretes_privados'), false)

assert.equal(chegar.titulo, 'Como Chegar')
assert.equal(chegar.categorias.length, 8)
assert.equal(chegar.categorias.at(-1).categoria, 'Opções para Incluir Depois (Fora da Programação)')
assert.equal(chegar.categorias.some((cat) => cat.categoria === 'Missas Católicas'), true)
assert.equal(JSON.stringify(viagem).includes('Texas de Brazil'), false)
assert.equal(JSON.stringify(chegar).includes('Texas de Brazil'), false)
assert.equal(viagem.lugares.some((place) => place.nome.includes('Boteco do Manolo')), true)
assert.deepEqual(
  chegar.categorias.map((cat) => cat.categoria),
  [
    'Nossa Casa e Aeroporto',
    'Parques da Disney',
    'Parques da Universal',
    'Mercados e Conveniência Mais Perto',
    'Lojas Mais Perto',
    'Outros Locais da Viagem',
    'Missas Católicas',
    'Opções para Incluir Depois (Fora da Programação)',
  ],
)
const locaisChegar = chegar.categorias.flatMap((cat) => cat.locais)
assert.equal(locaisChegar.length, 49)
const missas = viagem.lugares.filter((place) => place.categoria === 'missa')
assert.equal(missas.length, 4)
assert.deepEqual(missas.map((place) => place.id), ['st-faustina', 'mary-queen', 'resurrection-wg', 'st-cabrini'])
for (const data of ['2026-12-27', '2027-01-01', '2027-01-03']) {
  const day = viagem.dias.find((item) => item.data === data)
  const missa = day.itens.find((item) => item.nome === 'Horários da Missa Católica')
  assert.equal(Boolean(missa), true, data)
  assert.equal(missa.status, 'SUGESTÃO')
  assert.equal(missa.quem, null)
  assert.equal(missa.quem_texto, null)
  assert.match(missa.detalhe, /St\. Faustina Catholic Church/)
  assert.match(missa.detalhe, /Mary, Queen of the Universe Shrine/)
  assert.equal(/Tio Gama/.test(JSON.stringify(missa)), false, data)
}
assert.equal(JSON.stringify(viagem.dias).includes('Opcional · Tio Gama'), false)
assert.equal(JSON.stringify(viagem.dias).includes('Dazzling Nights'), false)
assert.equal(viagem.dias.find((day) => day.data === '2026-12-31').itens.some((item) => item.hora === '14:15' || item.hora === '16:00'), false)
assert.equal(viagem.dias.find((day) => day.data === '2026-12-31').itens.some((item) => item.hora === '18:00'), true)
assert.equal(viagem.dias.find((day) => day.data === '2026-12-31').itens.some((item) => item.hora === '19:30'), true)
assert.equal(viagem.lugares.find((place) => place.id === 'lights-fest').horarios['2026-12-31'].abre, '19:30')
assert.match(viagem.dias.find((day) => day.data === '2026-12-28').itens.find((item) => item.nome.includes('Bibbidi')).nome, /Ainda Não Fechado/)
assert.match(viagem.dias.find((day) => day.data === '2027-01-02').itens.find((item) => item.nome.includes('Grinch')).nome, /Ainda Não Garantido/)
assert.match(viagem.dias.find((day) => day.data === '2027-01-04').itens.find((item) => item.nome.includes('Mickey e Minnie')).detalhe, /Em Aberto \/ A Confirmar/)
assert.equal(looksNote30(), true)
function looksNote30() {
  const looks = JSON.parse(readFileSync('public/looks-familia.json', 'utf8'))
  const dia = looks.dias.find((item) => item.data === '2026-12-30')
  return ['marina', 'gama', 'malu', 'mila', 'celina'].every((id) => /Todos de Preto — Look da Viagem/.test(dia.looks[id].notas || '') && /13h00 às 14h00/.test(dia.looks[id].notas || ''))
}
const sw = readFileSync('scripts/build-sw.mjs', 'utf8')
assert.match(sw, /kombi-v7-/)
assert.match(readFileSync('src/render.js', 'utf8'), /\['dicas', 'Dicas'/)
assert.equal(readFileSync('src/render.js', 'utf8').includes('dica-destaque'), false)
assert.equal(readFileSync('src/render.js', 'utf8').includes('renderDicaDestaque'), false)
const apresentacao = readFileSync('public/apresentacao-kombi-disney.html', 'utf8')
assert.match(apresentacao, /lang="pt-BR"/)
assert.match(apresentacao, /noindex, nofollow/)
assert.equal((apresentacao.match(/<section class="slide[^"]*" data-title="/g) || []).length, 16)
assert.match(apresentacao, /1 \/ 16/)
assert.equal(/Mara/i.test(apresentacao.replace(/data:image\/[a-zA-Z0-9.+-]+;base64,[A-Za-z0-9+/=]+/g, '')), false)
assert.match(readFileSync('src/render.js', 'utf8'), /Abrir Apresentação Interativa da Viagem/)
assert.match(readFileSync('src/render.js', 'utf8'), /Baixar Apresentação \(Arquivo Offline\)/)
assert.match(readFileSync('src/render.js', 'utf8'), /download="\$\{APRESENTACAO_ARQUIVO\}"/)
assert.match(readFileSync('src/render.js', 'utf8'), /target="_blank" rel="noopener"/)
assert.match(readFileSync('src/render.js', 'utf8'), /class="text-btn" href="\$\{href\}" target="_blank" rel="noopener">Abrir Apresentação Interativa da Viagem/)
assert.match(readFileSync('src/render.js', 'utf8'), /class="text-btn" href="\$\{href\}" download="\$\{APRESENTACAO_ARQUIVO\}">Baixar Apresentação \(Arquivo Offline\)/)
assert.match(readFileSync('src/render.js', 'utf8'), /renderApresentacao\(\)/)
assert.equal(readFileSync('src/render.js', 'utf8').includes('apresentacao-card'), false)
assert.equal(readFileSync('src/render.js', 'utf8').includes('${hero}${slim}${renderApresentacao()}'), false)
assert.equal(readFileSync('src/styles.css', 'utf8').includes('apresentacao-card'), false)
assert.match(readFileSync('scripts/build-sw.mjs', 'utf8'), /apresentacao-kombi-disney\.html/)
assert.match(readFileSync('src/render.js', 'utf8'), /data-menu-open/)
assert.match(readFileSync('src/styles.css', 'utf8'), /\.tabbar \{[\s\S]*overflow-x:\s*auto/)
assert.match(readFileSync('src/styles.css', 'utf8'), /scrollbar-width:\s*none/)
assert.match(readFileSync('index.html', 'utf8'), /viewport-fit=cover/)
assert.match(readFileSync('familia.html', 'utf8'), /viewport-fit=cover/)
assert.match(readFileSync('src/styles.css', 'utf8'), /\.tabbar-wrap \{[\s\S]*position:\s*fixed/)
assert.match(readFileSync('src/styles.css', 'utf8'), /\.tabbar-wrap \{[\s\S]*bottom:\s*0/)
assert.match(readFileSync('src/styles.css', 'utf8'), /padding:\s*4px 10px max\(6px, env\(safe-area-inset-bottom/)
assert.match(readFileSync('src/styles.css', 'utf8'), /100dvh/)
assert.match(readFileSync('src/lib/viewport.js', 'utf8'), /visualViewport/)
assert.match(readFileSync('src/lib/scroll.js', 'utf8'), /scrollIntoView\(\{ inline: 'center', block: 'nearest', behavior: 'smooth' \}\)/)
assert.equal(viagem.dias.flatMap((day) => day.itens).filter((item) => item.ingresso === 'já tem passagem').length, 3)
assert.match(readFileSync('src/render.js', 'utf8'), /já tem passagem/)
assert.equal(Array.isArray(viagem.dicasCompras), true)
assert.equal(viagem.dicasCompras.length >= 1, true)
const tommy = viagem.dicasCompras.find((dica) => dica.id === 'tommy-loop-kissimmee')
assert.equal(tommy.categoria, 'Roupas & Outlets')
assert.equal(tommy.badge, 'Até 70% OFF')
assert.equal(tommy.titulo, 'Tommy Hilfiger Mais Barata de Orlando')
assert.equal(tommy.imagem, './dicas/tommy-hilfiger.jpg')
assert.equal(tommy.instagram, 'https://www.instagram.com/reel/DhLU-0-secd/')
assert.match(tommy.google_maps_url, /^https:\/\/www\.google\.com\/maps\//)
assert.equal(readFileSync('public/dicas/tommy-hilfiger.jpg').length > 1000, true)
const targetDica = viagem.dicasCompras.find((dica) => dica.id === 'target-achadinhos')
assert.equal(targetDica.categoria, 'Target')
assert.equal(targetDica.badge, '17 Achadinhos')
assert.equal(targetDica.titulo, 'Produtos da Target Que Valem Levar Pro Brasil')
assert.equal(targetDica.imagem, './dicas/target-achadinhos.jpg')
assert.equal(targetDica.instagram, 'https://www.instagram.com/reel/DcCT00gK4HW/')
assert.equal(targetDica.itens.flatMap((grupo) => grupo.produtos).length, 17)
assert.equal(readFileSync('public/dicas/target-achadinhos.jpg').length > 1000, true)
const belezaTarget = viagem.dicasCompras.find((dica) => dica.id === 'target-beleza-anadelavegam')
assert.equal(belezaTarget.categoria, 'Target')
assert.equal(belezaTarget.titulo, 'Achadinhos de Beleza na Target')
assert.equal(titleCasePt(belezaTarget.titulo), 'Achadinhos de Beleza na Target')
assert.equal(belezaTarget.instagram, 'https://www.instagram.com/reel/Dd30UiEBV77/')
assert.equal(belezaTarget.credito, '@anadelavegam')
assert.deepEqual(belezaTarget.itens.map((grupo) => grupo.grupo), [
  'Higiene Bucal',
  'Skincare',
  'Maquiagem & Perfumes',
  'Corpo & Olhos',
  'Cabelo & Sono',
  'Bônus (Muito Procurados)',
])
assert.equal(belezaTarget.itens.flatMap((grupo) => grupo.produtos).some((item) => item.nome === 'Kit Completo TheraBreath'), true)
assert.equal(belezaTarget.itens.flatMap((grupo) => grupo.produtos).some((item) => item.nome === 'Colírio Lumify Preservative Free' && /sem conservantes/.test(item.detalhe || '')), true)
assert.equal(belezaTarget.itens.flatMap((grupo) => grupo.produtos).some((item) => item.nome === 'Sarely Lip Combo 5 em 1'), true)
assert.equal(JSON.stringify(belezaTarget).includes('Villa de Flora'), false)
assert.equal(JSON.stringify(belezaTarget).toLowerCase().includes('buffet'), false)
const casaLuzes = viagem.dicasCompras.find((dica) => dica.id === 'casa-luzes-lake-nona')
assert.equal(casaLuzes.categoria, 'Passeios de Natal')
assert.equal(casaLuzes.badge, 'Luzes de Natal')
assert.equal(casaLuzes.titulo, 'A Casa Mais Iluminada de Orlando')
assert.equal(titleCasePt(casaLuzes.titulo), 'A Casa Mais Iluminada de Orlando')
assert.equal(titleCasePt(casaLuzes.categoria), 'Passeios de Natal')
assert.equal(casaLuzes.loja, 'Casa Decorada de Natal em Lake Nona')
assert.equal(titleCasePt(casaLuzes.loja), 'Casa Decorada de Natal em Lake Nona')
assert.equal(casaLuzes.endereco, '11403 Great Commission Way, Orlando, FL 32832')
assert.equal(casaLuzes.distancia, '~57 km · ~49 min de carro')
assert.equal(casaLuzes.instagram, 'https://www.instagram.com/reel/DhWUkUAyHhe/')
assert.equal(casaLuzes.credito, '@adrianamarquesoficial')
assert.equal(casaLuzes.imagem, './dicas/casa-luzes-lake-nona.jpg')
assert.match(casaLuzes.google_maps_url, /^https:\/\/www\.google\.com\/maps\//)
assert.match(casaLuzes.google_maps_url, /11403\+Great\+Commission\+Way/)
assert.equal(readFileSync('public/dicas/casa-luzes-lake-nona.jpg').length > 1000, true)
assert.equal(JSON.stringify(casaLuzes).toLowerCase().includes('passaporte'), false)
assert.equal(JSON.stringify(casaLuzes).toLowerCase().includes('localizador'), false)
const walmartTurkeyLake = viagem.dicasCompras.find((dica) => dica.id === 'walmart-turkey-lake-disney')
assert.equal(walmartTurkeyLake.categoria, 'Compras e Lembrancinhas')
assert.equal(titleCasePt(walmartTurkeyLake.categoria), 'Compras e Lembrancinhas')
assert.equal(walmartTurkeyLake.badge, 'Mega Seção Disney')
assert.equal(walmartTurkeyLake.titulo, 'Walmart da Turkey Lake — Mega Seção Disney')
assert.equal(titleCasePt(walmartTurkeyLake.titulo), 'Walmart da Turkey Lake — Mega Seção Disney')
assert.equal(walmartTurkeyLake.loja, 'Walmart Supercenter — Turkey Lake (Mega Seção Disney)')
assert.equal(titleCasePt(walmartTurkeyLake.loja), 'Walmart Supercenter — Turkey Lake (Mega Seção Disney)')
assert.equal(walmartTurkeyLake.endereco, '8990 Turkey Lake Rd, Orlando, FL 32819')
assert.match(walmartTurkeyLake.nota_endereco, /Cagan Crossings/)
assert.match(walmartTurkeyLake.nota_endereco, /550 Cagan Crossings Blvd, Clermont/)
assert.match(walmartTurkeyLake.nota_endereco, /diferente/)
assert.equal(walmartTurkeyLake.distancia, '~31 km · ~31 min de carro')
assert.equal(walmartTurkeyLake.horario, 'Todos os Dias das 6h às 23h59')
assert.equal(walmartTurkeyLake.telefone, '+1 (407) 351-2229')
assert.equal(walmartTurkeyLake.instagram, 'https://www.instagram.com/reel/DgGcup2RluI/')
assert.equal(walmartTurkeyLake.credito, '@jufranca_oficial')
assert.equal(walmartTurkeyLake.imagem, './dicas/walmart-turkey-lake.jpg')
assert.match(walmartTurkeyLake.google_maps_url, /^https:\/\/www\.google\.com\/maps\//)
assert.match(walmartTurkeyLake.google_maps_url, /8990\+Turkey\+Lake\+Rd/)
assert.equal(walmartTurkeyLake.itens.flatMap((grupo) => grupo.produtos).some((item) => item.nome === 'Pelúcias Disney' && /10,44/.test(item.preco || '')), true)
assert.equal(walmartTurkeyLake.itens.flatMap((grupo) => grupo.produtos).some((item) => item.nome === 'Camisetas e Moletons Disney'), true)
assert.equal(readFileSync('public/dicas/walmart-turkey-lake.jpg').length > 1000, true)
assert.equal(JSON.stringify(walmartTurkeyLake).toLowerCase().includes('passaporte'), false)
assert.equal(JSON.stringify(walmartTurkeyLake).toLowerCase().includes('localizador'), false)
const pratinhosParques = viagem.dicasCompras.find((dica) => dica.id === 'pratinhos-lembrancinha-parques')
assert.equal(pratinhosParques.categoria, 'Compras e Lembrancinhas')
assert.equal(titleCasePt(pratinhosParques.categoria), 'Compras e Lembrancinhas')
assert.equal(pratinhosParques.badge, 'Segredinho da Disney')
assert.equal(titleCasePt(pratinhosParques.badge), 'Segredinho da Disney')
assert.equal(pratinhosParques.titulo, 'Pratinhos de Lembrancinha dos Parques por US$ 3')
assert.equal(titleCasePt(pratinhosParques.titulo), 'Pratinhos de Lembrancinha dos Parques por US$ 3')
assert.equal(pratinhosParques.loja, '9 Restaurantes Quick-Service nos 4 Parques da Disney')
assert.equal(titleCasePt(pratinhosParques.loja), '9 Restaurantes Quick-Service nos 4 Parques da Disney')
assert.match(pratinhosParques.resumo, /@disney\.de\.novo/)
assert.match(pratinhosParques.resumo, /US\$ 3/)
assert.equal(pratinhosParques.preco, 'US$ 3,00 + taxa (US$ 3,20) por prato, junto com 1 refeição')
assert.match(pratinhosParques.nota_endereco, /Animal Kingdom ~20 min/)
assert.match(pratinhosParques.nota_endereco, /Hollywood Studios ~23 min/)
assert.match(pratinhosParques.nota_endereco, /EPCOT ~25 min/)
assert.match(pratinhosParques.nota_endereco, /Magic Kingdom ~30 min/)
assert.equal(pratinhosParques.instagram, 'https://www.instagram.com/reel/DhBcGIeydRa/')
assert.equal(pratinhosParques.credito, '@disney.de.novo')
assert.equal(Object.hasOwn(pratinhosParques, 'imagem'), false)
assert.match(readFileSync('src/styles.css', 'utf8'), /\.dica-foto:not\(:has\(img\)\)/)
assert.match(readFileSync('src/render.js', 'utf8'), /if \(!fotos\.length\) return ''/)
assert.equal(pratinhosParques.dicas_praticas.length, 5)
assert.equal(pratinhosParques.dicas_praticas.some((tip) => /Sunshine Seasons/.test(tip) && /só no caixa/.test(tip)), true)
assert.equal(pratinhosParques.dicas_praticas.some((tip) => /micro-ondas/.test(tip)), true)
assert.deepEqual(pratinhosParques.itens.map((grupo) => grupo.grupo), [
  'Magic Kingdom (Castelo da Cinderela — Azul)',
  'EPCOT (Spaceship Earth — Verde)',
  'Hollywood Studios (Tower of Terror — Roxo)',
  'Animal Kingdom (Árvore da Vida — Amarelo)',
])
assert.equal(pratinhosParques.itens.flatMap((grupo) => grupo.produtos).length, 9)
assert.equal(pratinhosParques.itens.flatMap((grupo) => grupo.produtos).some((item) => item.nome === 'Pecos Bill Tall Tale Inn and Cafe' && item.detalhe === 'Frontierland'), true)
assert.equal(pratinhosParques.itens.flatMap((grupo) => grupo.produtos).some((item) => item.nome === 'Sunshine Seasons' && /sem Mobile Order/.test(item.detalhe || '')), true)
assert.equal(pratinhosParques.itens.flatMap((grupo) => grupo.produtos).some((item) => item.nome === "Rosie's All-American Café"), true)
assert.equal(pratinhosParques.itens.flatMap((grupo) => grupo.produtos).some((item) => item.nome === 'Pizzafari' && item.detalhe === 'Discovery Island'), true)
assert.equal(JSON.stringify(pratinhosParques).toLowerCase().includes('passaporte'), false)
assert.equal(JSON.stringify(pratinhosParques).toLowerCase().includes('localizador'), false)
const turkeyLeg = viagem.dicasCompras.find((dica) => dica.id === 'turkey-leg-magic-kingdom')
assert.equal(turkeyLeg.categoria, 'Comidinhas no Magic Kingdom')
assert.equal(turkeyLeg.badge, 'Pedido do Tio Jeff')
assert.equal(turkeyLeg.titulo, 'Turkey Leg no Liberty Square Market')
assert.equal(titleCasePt(turkeyLeg.titulo), 'Turkey Leg no Liberty Square Market')
assert.equal(turkeyLeg.imagem, './dicas/turkey-leg-magic-kingdom.png')
assert.equal(turkeyLeg.horario, 'A Partir das 11h00')
assert.match(turkeyLeg.preco, /14,99/)
assert.match(turkeyLeg.loja, /Liberty Square Market/)
assert.match(turkeyLeg.google_maps_url, /^https:\/\/www\.google\.com\/maps\//)
assert.equal(readFileSync('public/dicas/turkey-leg-magic-kingdom.png').length > 1000, true)
const funnelCake = viagem.dicasCompras.find((dica) => dica.id === 'funnel-cake-sleepy-hollow')
assert.equal(funnelCake.categoria, 'Comidinhas no Magic Kingdom')
assert.equal(funnelCake.badge, 'Pedido da Marina')
assert.equal(funnelCake.titulo, 'Funnel Cake no Sleepy Hollow')
assert.equal(titleCasePt(funnelCake.titulo), 'Funnel Cake no Sleepy Hollow')
assert.equal(funnelCake.imagem, './dicas/funnel-cake-sleepy-hollow.jpg')
assert.equal(funnelCake.mobile_order, true)
assert.equal(funnelCake.sabores.length, 3)
assert.equal(funnelCake.sabores[0].preco, 'US$ 7,29')
assert.equal(funnelCake.sabores[1].preco, 'US$ 8,79')
assert.match(funnelCake.google_maps_url, /Sleepy\+Hollow\+Refreshments/)
assert.equal(readFileSync('public/dicas/funnel-cake-sleepy-hollow.jpg').length > 1000, true)
const paradaDupla = viagem.dicasCompras.find((dica) => dica.id === 'parada-dupla-liberty-square')
assert.equal(paradaDupla.badge, 'Parada Dupla')
assert.equal(titleCasePt(paradaDupla.titulo), 'Parada Dupla em Liberty Square')
assert.deepEqual(paradaDupla.imagens, ['./dicas/turkey-leg-magic-kingdom.png', './dicas/funnel-cake-sleepy-hollow.jpg'])
assert.match(paradaDupla.google_maps_url_2, /Sleepy\+Hollow\+Refreshments/)
assert.equal(viagem.dias.find((day) => day.data === '2026-12-28').itens.some((item) => item.nome === 'Turkey Leg e Funnel Cake em Liberty Square'), true)
assert.match(readFileSync('src/render.js', 'utf8'), /dicas\\\/\[a-z0-9-\]\+\\\.\(jpg\|png\)/)
assert.match(readFileSync('src/render.js', 'utf8'), /renderSnackMagic/)
assert.match(readFileSync('src/render.js', 'utf8'), /data-dica-sabor/)
assert.match(readFileSync('src/render.js', 'utf8'), /Já Comemos/)
assert.match(readFileSync('src/main.js', 'utf8'), /data-dica-sabor/)
assert.match(readFileSync('src/familia.js', 'utf8'), /data-dica-sabor/)
assert.equal(JSON.stringify(turkeyLeg).toLowerCase().includes('passaporte'), false)
assert.equal(JSON.stringify(funnelCake).toLowerCase().includes('localizador'), false)
const indexHtml = readFileSync('index.html', 'utf8')
assert.match(indexHtml, /https:\/\/marinascarvalho-maker\.github\.io\/kombi-disney\/kombi-apple-icon-v4\.png/)
assert.match(indexHtml, /apple-touch-icon-precomposed/)
assert.match(indexHtml, /icon-192\.png\?v=4/)
assert.equal(indexHtml.includes('familia.html'), false)
assert.equal(indexHtml.includes('Looks'), false)
assert.equal(indexHtml.includes('Wishlist'), false)
assert.equal(indexHtml.includes('wishlist'), false)
assert.equal(indexHtml.includes('manifest-familia'), false)
const familiaHtml = readFileSync('familia.html', 'utf8')
assert.match(familiaHtml, /noindex, nofollow/)
assert.match(familiaHtml, /manifest-familia\.webmanifest/)
assert.match(familiaHtml, /src\/familia\.js/)
const familiaManifest = JSON.parse(readFileSync('public/manifest-familia.webmanifest', 'utf8'))
assert.equal(familiaManifest.name, 'Kombi Disney · Família')
assert.equal(familiaManifest.short_name, 'Looks Kombi')
assert.equal(familiaManifest.start_url, './familia.html')
const looksFamilia = JSON.parse(readFileSync('public/looks-familia.json', 'utf8'))
assert.deepEqual(looksFamilia.membros.map((membro) => membro.nome), ['Marina', 'Gama', 'Malu', 'Mila', 'Celina'])
assert.equal(looksFamilia.dias.length, 13)
assert.equal(looksFamilia.dias[0].data, '2026-12-26')
assert.equal(looksFamilia.dias.at(-1).data, '2027-01-07')
const looksHtml = renderLooks({
  data: viagem,
  looks: looksFamilia,
  weather: { daily: { '2026-12-26': { max: 15.6, min: 2.9 } } },
})
const looksHead26 = looksHtml.match(/<section class="look-day">[\s\S]*?<\/header>/)?.[0] || ''
assert.match(looksHead26, /Sábado, 26 de Dezembro/)
assert.equal(/Dia 26/.test(looksHead26), false)
assert.equal((looksHead26.match(/26/g) || []).length, 1)
assert.match(looksHead26, /Máx 15,6° · Mín 2,9°/)
assert.equal(looksHtml.includes('Clima:'), false)
assert.equal(/Dia \d{2} · \d{1,2} de /.test(looksHtml), false)
assert.equal(titleCasePt(formatLong('2026-12-27', { year: false })), 'Domingo, 27 de Dezembro')
assert.match(looksHtml, /Domingo, 27 de Dezembro/)
const looksMembroHtml = renderLooks({
  data: viagem,
  looks: looksFamilia,
  looksMode: 'membro',
  looksMember: 'marina',
  weather: { daily: { '2026-12-26': { max: 15.6, min: 2.9 } } },
})
assert.match(looksMembroHtml, /Sábado, 26 de Dezembro/)
assert.equal(/Dia 26 ·/.test(looksMembroHtml), false)
assert.match(looksMembroHtml, /Máx 15,6° · Mín 2,9°/)
assert.equal(looksFamilia.atualizado_em, '2026-12-25')
const looksDia26 = looksFamilia.dias.find((dia) => dia.data === '2026-12-26')
for (const id of ['marina', 'gama', 'malu', 'mila', 'celina']) {
  assert.equal(looksDia26.looks[id].status, 'Definido')
  assert.deepEqual(looksDia26.looks[id].fotos, ['looks/todos-2026-12-26-camisa-preta.jpg'])
}
assert.equal(/sem foto etiquetada/i.test(JSON.stringify(looksDia26)), false)
assert.equal(/camisa/i.test(['marina', 'gama', 'malu', 'mila', 'celina'].map((id) => looksDia26.looks[id].pecas).join(' ')), false)
assert.match(looksDia26.looks.marina.pecas, /Casaco \/ Moletom Preto/)
assert.match(looksDia26.looks.gama.pecas, /Casaco \/ Moletom Preto/)
assert.equal(looksFamilia.dias.find((dia) => dia.data === '2027-01-07').looks.marina.status, 'A Separar')
assert.equal(looksFamilia.dias.find((dia) => dia.data === '2027-01-07').looks.gama.status, 'A Separar')
assert.deepEqual(looksFamilia.dias.find((dia) => dia.data === '2027-01-07').looks.marina.fotos, [])
assert.deepEqual(looksFamilia.dias.find((dia) => dia.data === '2027-01-07').looks.gama.fotos, [])
for (const data of ['2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03', '2027-01-04', '2027-01-05', '2027-01-06']) {
  const dia = looksFamilia.dias.find((item) => item.data === data)
  assert.equal(dia.looks.marina.status, 'Definido')
  assert.equal(dia.looks.gama.status, 'Definido')
  assert.equal((dia.looks.marina.fotos || []).length > 0, true)
  assert.equal((dia.looks.gama.fotos || []).length > 0, true)
}
assert.deepEqual(looksFamilia.dias.find((dia) => dia.data === '2027-01-05').looks.marina.fotos, ['looks/marina-2027-01-05-dia.jpg', 'looks/marina-2027-01-05-jolly.jpg'])
assert.deepEqual(looksFamilia.dias.find((dia) => dia.data === '2027-01-05').looks.gama.fotos, ['looks/gama-2027-01-05-dia.jpg', 'looks/gama-2027-01-05-jolly.jpg'])
assert.match(looksFamilia.dias.find((dia) => dia.data === '2027-01-04').looks.marina.pecas, /Pijama oficial do Mickey pela manhã/)
assert.match(looksFamilia.dias.find((dia) => dia.data === '2027-01-04').looks.gama.pecas, /Pijama oficial do Mickey pela manhã/)
assert.deepEqual(looksFamilia.dias.find((dia) => dia.data === '2027-01-02').looks.malu.fotos, ['looks/malu-2027-01-03.jpg'])
assert.deepEqual(looksFamilia.dias.find((dia) => dia.data === '2027-01-02').looks.mila.fotos, ['looks/mila-2027-01-03.jpg', 'looks/mila-2027-01-03-complemento-moletom-hogwarts.jpg'])
assert.deepEqual(looksFamilia.dias.find((dia) => dia.data === '2027-01-02').looks.celina.fotos, ['looks/celina-2027-01-03.jpg'])
assert.deepEqual(looksFamilia.dias.find((dia) => dia.data === '2027-01-03').looks.malu.fotos, ['looks/malu-2027-01-02.jpg'])
assert.equal(looksFamilia.dias.find((dia) => dia.data === '2027-01-03').looks.malu.pendencias.includes('Falta Casaco Amarelo'), true)
assert.deepEqual(looksFamilia.dias.find((dia) => dia.data === '2027-01-03').looks.mila.fotos, ['looks/mila-2027-01-02.jpg'])
assert.equal(looksFamilia.dias.find((dia) => dia.data === '2027-01-03').looks.mila.pendencias.includes('Falta Camisa Manga Longa Marinho'), true)
assert.deepEqual(looksFamilia.dias.find((dia) => dia.data === '2027-01-03').looks.celina.fotos, ['looks/celina-2027-01-02.jpg'])
assert.deepEqual(looksFamilia.dias.find((dia) => dia.data === '2027-01-01').looks.malu.fotos, ['looks/malu-2027-01-01.jpg', 'looks/malu-2027-01-01-b.jpg'])
assert.deepEqual(looksFamilia.dias.find((dia) => dia.data === '2026-12-28').looks.mila.fotos, ['looks/mila-2026-12-28.jpg', 'looks/mila-2026-12-28-b.jpg'])
const fotosLooks = looksFamilia.dias.flatMap((dia) => ['marina', 'gama', 'malu', 'mila', 'celina'].flatMap((id) => dia.looks[id].fotos || []))
  .concat(looksFamilia.extras.flatMap((grupo) => grupo.itens.flatMap((item) => item.fotos || [])))
assert.equal(fotosLooks.length, 79)
assert.equal(new Set(fotosLooks).size, 75)
for (const foto of fotosLooks) {
  assert.match(foto, /^looks\/[a-z0-9-]+\.jpg$/)
  assert.equal(readFileSync(`public/${foto}`).length > 1000, true, foto)
}
assert.deepEqual(looksFamilia.extras.map((grupo) => grupo.titulo), ['Mila', 'Celina', 'Gama'])
assert.deepEqual(looksFamilia.extras.find((grupo) => grupo.id === 'gama').itens.map((item) => item.fotos[0]), ['looks/gama-extra-1.jpg', 'looks/gama-extra-2.jpg', 'looks/gama-extra-3-curta.jpg'])
assert.equal(looksFamilia.extras.find((grupo) => grupo.id === 'celina').itens.some((item) => item.fotos.includes('looks/extra-sem-dona-conjunto-moletom-azul-flores.jpg')), true)
assert.equal(looksFamilia.extras.find((grupo) => grupo.id === 'celina').itens.some((item) => item.fotos.includes('looks/sem-dona-casa-confortavel-conjunto-coracoes.jpg')), true)
assert.equal(JSON.stringify(looksFamilia).includes('A Confirmar Dona'), false)
assert.equal(looksFamilia.compras.find((grupo) => grupo.grupo === 'Malu').itens.some((item) => /casaco amarelo/i.test(item.texto) && /03\/01/.test(item.texto)), true)
assert.equal(looksFamilia.compras.find((grupo) => grupo.grupo === 'Mila').itens.some((item) => /manga longa azul-marinho/i.test(item.texto) && /03\/01/.test(item.texto)), true)
assert.deepEqual(looksFamilia.compras.map((grupo) => grupo.grupo), ['Marina', 'Gama', 'Malu', 'Mila', 'Celina', 'As Três', 'A Confirmar'])
assert.equal(looksFamilia.compras.find((grupo) => grupo.grupo === 'Malu').itens.some((item) => /camisa tricot/i.test(item.texto)), true)
assert.equal(looksFamilia.compras.find((grupo) => grupo.grupo === 'Mila').itens.some((item) => /meião fumê/i.test(item.texto)), true)
assert.equal(looksFamilia.compras.find((grupo) => grupo.grupo === 'Celina').itens.some((item) => /golinha/i.test(item.texto)), true)
assert.match(readFileSync('vite.config.js', 'utf8'), /familia\.html/)
assert.equal(readFileSync('src/render.js', 'utf8').includes("['looks'"), false)
assert.equal(readFileSync('src/render.js', 'utf8').includes('wishlist'), false)
assert.equal(readFileSync('src/render.js', 'utf8').includes('Wishlist'), false)
assert.equal(readFileSync('src/main.js', 'utf8').includes('looks'), false)
assert.equal(readFileSync('src/main.js', 'utf8').includes('familia'), false)
assert.equal(readFileSync('src/main.js', 'utf8').includes('wishlist'), false)
assert.equal(readFileSync('src/main.js', 'utf8').includes('Wishlist'), false)
const wishlistFamilia = JSON.parse(readFileSync('public/wishlist-familia.json', 'utf8'))
assert.equal(wishlistFamilia.titulo, 'Wishlist de Compras')
assert.deepEqual(wishlistFamilia.pessoas, ['Marina', 'Gama', 'Malu', 'Mila', 'Celina', 'Geral'])
assert.deepEqual(
  wishlistFamilia.itens.map((item) => [item.item, item.pessoa]),
  [
    ['Computador', 'Marina'],
    ['Mochila', 'Gama'],
    ['Camisa Burberry (Principalmente Branca de Botão)', 'Gama'],
    ['Camisas Lisas em Tecidos Diferenciados', 'Gama'],
    ['Camisas Polo (Conferir Cores Antes)', 'Gama'],
    ['Birken?', 'Mila'],
    ['Mochila', 'Celina'],
    ['Camisa / Suéter Ralph Lauren', 'Malu'],
  ],
)
assert.match(wishlistFamilia.itens.find((item) => item.id === 'camisa-burberry-gama').detalhe, /branca de botão/)
assert.match(wishlistFamilia.itens.find((item) => item.id === 'camisa-burberry-gama').detalhe, /desgastada na axila/)
assert.match(wishlistFamilia.itens.find((item) => item.id === 'camisas-lisas-gama').detalhe, /tecidos super diferenciados/)
assert.match(wishlistFamilia.itens.find((item) => item.id === 'camisas-polo-gama').detalhe, /Marina vai enviar para catalogar/)
const wishlistHtml = renderWishlist({ wishlist: wishlistFamilia })
assert.match(wishlistHtml, /Camisa Burberry \(Principalmente Branca de Botão\)/)
assert.match(wishlistHtml, /Camisas Lisas em Tecidos Diferenciados/)
assert.match(wishlistHtml, /Camisas Polo \(Conferir Cores Antes\)/)
assert.match(wishlistHtml, /data-wishlist-filter="Gama"/)
assert.match(wishlistHtml, /Filtrar Por Membro/)
const wishlistGamaHtml = renderWishlist({ wishlist: wishlistFamilia, wishlistFilter: 'Gama' })
assert.match(wishlistGamaHtml, /Camisa Burberry \(Principalmente Branca de Botão\)/)
assert.match(wishlistGamaHtml, /Camisas Lisas em Tecidos Diferenciados/)
assert.match(wishlistGamaHtml, /Camisas Polo \(Conferir Cores Antes\)/)
assert.match(wishlistGamaHtml, /<h3>Gama<\/h3>/)
assert.equal(wishlistGamaHtml.includes('<h3>Marina</h3>'), false)
assert.equal(wishlistGamaHtml.includes('Computador'), false)
assert.equal(wishlistGamaHtml.includes('Birken?'), false)
assert.match(readFileSync('src/familia.js', 'utf8'), /wishlist-familia\.json/)
assert.match(readFileSync('src/familia.js', 'utf8'), /data-nav="wishlist"/)
assert.match(readFileSync('src/familia.js', 'utf8'), /data-wishlist-filter/)
assert.match(readFileSync('src/familia-wishlist.js', 'utf8'), /Wishlist de Compras/)
assert.match(readFileSync('src/familia-wishlist.js', 'utf8'), /Adicionar Novo Item/)
assert.match(readFileSync('src/familia-wishlist.js', 'utf8'), /kombi-familia-wishlist-feitos|wishlistDone/)
assert.equal(readFileSync('public/kombi-apple-icon-v4.png').equals(readFileSync('public/apple-touch-icon.png')), true)
for (const manifestPath of ['public/manifest.webmanifest', 'public/manifest.json']) {
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
  assert.equal(manifest.icons.every((icon) => String(icon.src).includes('?v=4')), true, manifestPath)
}
assert.equal(JSON.stringify(viagem).includes('kombi2026'), false)
assert.equal(JSON.stringify(viagem).includes('modo família (código)'), false)
const renderSrc = readFileSync('src/render.js', 'utf8')
const mainSrc = readFileSync('src/main.js', 'utf8')
assert.equal(renderSrc.includes('Código da família'), false)
assert.equal(renderSrc.includes('unlock-form'), false)
assert.equal(renderSrc.includes('Sair e Esquecer o Código'), false)
assert.equal(mainSrc.includes('decryptJson'), false)
assert.equal(mainSrc.includes('kombi2026'), false)
assert.match(sw, /index\.html/)
assert.match(sw, /familia\.html/)
assert.match(sw, /looks-familia\.json/)
assert.match(sw, /wishlist-familia\.json/)
assert.match(sw, /networkFirst/)
assert.match(sw, /cache: 'no-store'/)
assert.equal(JSON.stringify(viagem).includes("Topolino"), true)
assert.match(viagem.dias.find((day) => day.data === '2027-01-06').titulo, /Minneola/)
const dia28 = viagem.dias.find((day) => day.data === '2026-12-28')
const jantar28 = dia28.itens.find((item) => /Jantar/.test(item.nome))
assert.equal(jantar28.nome, 'Jantar em Restaurante Dentro do Parque?')
assert.match(jantar28.detalhe, /Jantar em restaurante dentro do parque\?/)
assert.equal(JSON.stringify(dia28).includes('California Grill'), false)
assert.equal(JSON.stringify(dia28).includes('Narcoossee'), false)
assert.equal(JSON.stringify(dia28).includes('vista pros fogos'), false)
assert.equal(viagem.pendencias_reservas.grupos.find((grupo) => grupo.id === '2026-12-28').itens.some((item) => item.titulo === 'Jantar em Restaurante Dentro do Parque?'), true)
const dia29 = viagem.dias.find((day) => day.data === '2026-12-29')
assert.equal(dia29.titulo, 'Florida Mall + Compras e Atrações')
assert.equal(dia29.itens.some((item) => item.nome === 'The Cheesecake Factory'), true)
assert.match(dia29.itens.find((item) => item.nome === 'The Cheesecake Factory').detalhe, /Mall at Millenia/)
assert.match(dia29.itens.find((item) => item.nome === 'The Cheesecake Factory').detalhe, /\(407\) 226-0333/)
assert.equal(dia29.itens.find((item) => item.nome === 'The Cheesecake Factory').link, 'https://locations.thecheesecakefactory.com/fl/orlando-56.html')
assert.equal(titleCasePt(dia29.itens.find((item) => item.nome === 'The Cheesecake Factory').nome), 'The Cheesecake Factory')
assert.equal(dia29.itens.some((item) => item.nome === 'Crayola Experience'), true)
assert.equal(dia29.itens.some((item) => item.nome === 'Dopamine Land'), true)
assert.equal(dia29.itens.some((item) => item.nome === 'Apple'), true)
assert.equal(dia29.itens.some((item) => item.nome === 'Primark'), true)
assert.equal(JSON.stringify(dia29).includes('Disney Springs'), false)
const pend29 = viagem.pendencias_reservas.grupos.find((grupo) => grupo.id === '2026-12-29')
assert.equal(pend29.itens.some((item) => item.titulo === 'The Cheesecake Factory (Mall at Millenia)'), true)
assert.equal(pend29.itens.some((item) => item.titulo === 'Crayola Experience'), true)
assert.equal(pend29.itens.some((item) => item.titulo === 'Dopamine Land'), true)
const alt30 = viagem.dias.find((day) => day.data === '2026-12-30').itens.find((item) => item.nome === 'Alternativa Democrática pro Almoço')
assert.equal(alt30.detalhe.includes('La Crêperie'), false)
assert.match(alt30.detalhe, /Garden Grill/)
assert.match(alt30.detalhe, /Via Napoli/)
assert.match(alt30.detalhe, /Chefs de France/)
assert.match(alt30.detalhe, /Le Cellier Steakhouse/)
assert.match(alt30.detalhe, /Coral Reef \(16h\)/)
assert.equal(viagem.pendencias_reservas.grupos.find((grupo) => grupo.id === '2026-12-30').itens.find((item) => item.titulo === 'Almoço Alternativo Democrático (Falta Decidir)').detalhe.includes('La Crêperie'), false)
const dia06 = viagem.dias.find((day) => day.data === '2027-01-06')
assert.equal(JSON.stringify(dia06).includes('perto da Mara'), false)
assert.equal(JSON.stringify(dia06).includes('Perto da Mara'), false)
assert.equal(JSON.stringify(dia06).includes('Casa da Mara'), false)
assert.match(JSON.stringify(dia06), /Região de Minneola \/ Clermont/)
assert.match(dia06.itens.find((item) => item.nome === 'Jantar de Despedida com Vista pros Fogos').detalhe, /Grand Floridian \/ Narcoossee's ou California Grill/)
assert.match(dia06.itens.find((item) => item.nome === 'Jantar de Despedida com Vista pros Fogos').detalhe, /fogos do Magic Kingdom/)
assert.match(dia06.itens.find((item) => item.nome === 'Jantar de Despedida com Vista pros Fogos').detalhe, /Topolino's Terrace no Riviera Resort via Skyliner/)
assert.match(dia06.itens.find((item) => item.nome === 'Jantar de Despedida com Vista pros Fogos').detalhe, /fogos do EPCOT/)
assert.equal(JSON.stringify(viagem.pendencias_reservas).includes('Perto da Mara'), false)
assert.equal(JSON.stringify(viagem.pendencias_reservas).includes('La Crêperie'), false)
assert.match(viagem.dias.find((day) => day.data === '2027-01-05').titulo, /Manhã de Compras/)
assert.equal(viagem.dias.find((day) => day.data === '2027-01-02').itens.some((item) => /Mythos/.test(item.detalhe || '') && /Confisco/.test(item.detalhe || '')), true)
assert.equal(viagem.dias.find((day) => day.data === '2027-01-03').itens.some((item) => /Finnegan/.test(item.detalhe || '') && /Lombard/.test(item.detalhe || '')), true)
assert.equal(viagem.dias.find((day) => day.data === '2027-01-04').itens.some((item) => item.hora === '14:00'), true)
assert.equal(viagem.dias.find((day) => day.data === '2027-01-07').itens.some((item) => /AD8709/.test(item.nome)), true)
const dia26 = viagem.dias.find((day) => day.data === '2026-12-26')
const idxAd4656 = dia26.itens.findIndex((item) => /AD4656/.test(item.nome))
const idxAlerta = dia26.itens.findIndex((item) => item.nome === 'Atenção: Conexão Corrida para Almoço')
const idxAd8710 = dia26.itens.findIndex((item) => /AD8710/.test(item.nome))
assert.equal(idxAd4656 >= 0 && idxAlerta === idxAd4656 + 1 && idxAd8710 === idxAlerta + 1, true)
assert.equal(dia26.itens[idxAlerta].categoria, 'alerta')
assert.match(dia26.itens[idxAlerta].detalhe, /praça de alimentação/)
assert.match(dia26.itens[idxAlerta].detalhe, /embarque internacional/)
assert.equal(titleCasePt(dia26.itens[idxAlerta].nome), 'Atenção: Conexão Corrida para Almoço')
assert.equal(dia26.lembretes_do_dia.some((texto) => texto.includes('Atenção: Conexão Corrida para Almoço')), true)
assert.equal(JSON.stringify(viagem).includes('Conexão Corrida em Recife'), false)
const dia27 = viagem.dias.find((day) => day.data === '2026-12-27')
const jantar27 = dia27.itens.find((item) => item.nome === 'Opções de Jantar (18h45 · 19 pessoas)')
assert.equal(jantar27.hora, '18:45')
assert.equal(jantar27.status, 'PENDENTE')
assert.equal(jantar27.quem_texto, '19 pessoas')
assert.equal(titleCasePt(jantar27.nome), 'Opções de Jantar (18h45 · 19 Pessoas)')
assert.match(jantar27.detalhe, /LongHorn Steakhouse/)
assert.match(jantar27.detalhe, /~5 min do Gaylord Palms/)
assert.match(jantar27.detalhe, /Jantar dentro do Gaylord Palms/)
assert.match(jantar27.detalhe, /Old Hickory Steakhouse/)
assert.match(jantar27.detalhe, /MOOR/)
assert.match(jantar27.detalhe, /não reserva com antecedência/)
assert.equal(/Villa de Flora|buffet|Wreckers/i.test(jantar27.detalhe), false)
assert.equal(dia27.itens.some((item) => /Opção 1|Opção 2|Celebration/.test(item.nome)), false)
assert.equal(dia27.lembretes_do_dia.some((texto) => /Opções de Jantar às 18h45/.test(texto) && /19 pessoas/.test(texto)), true)
const pend27 = viagem.pendencias_reservas.grupos.find((grupo) => grupo.id === '2026-12-27')
assert.equal(pend27.itens.length, 2)
assert.equal(pend27.itens[0].titulo, 'LongHorn Steakhouse')
assert.equal(pend27.itens[1].titulo, 'Jantar Dentro do Gaylord Palms')
assert.match(pend27.itens[0].detalhe, /não reserva com antecedência/)
assert.match(pend27.itens[1].detalhe, /Old Hickory Steakhouse ou MOOR/)
assert.equal(/Villa de Flora|buffet|Wreckers/i.test(JSON.stringify(pend27)), false)
assert.equal(/Villa de Flora|buffet/i.test(JSON.stringify(dia27)), false)
assert.equal(JSON.stringify(dia27).includes('15 pessoas'), false)
assert.equal(JSON.stringify(dia27).includes('Celebration'), false)
assert.equal(dia27.itens.some((item) => item.nome === 'Voltar pra Casa e Descansar Cedo'), true)
assert.equal(JSON.stringify(viagem.dias.find((day) => day.data === '2027-01-01')).includes('Se não tiverem ido no dia 27/12'), false)
assert.equal(viagem.dias.find((day) => day.data === '2027-01-01').itens.some((item) => item.nome === 'Celebration + Jantar por Lá'), true)
assert.equal(JSON.stringify(viagem).includes('Se Não Forem Dia 27'), false)
assert.equal(JSON.stringify(viagem).includes('Se não tiverem ido no dia 27'), false)
assert.equal(JSON.stringify(viagem).includes('thecheesecakefactory.com/locations/orlando-mall-at-millenia'), false)
assert.equal(viagem.dias.find((day) => day.data === '2026-12-29').itens.find((item) => item.nome === 'The Cheesecake Factory').link, 'https://locations.thecheesecakefactory.com/fl/orlando-56.html')
assert.equal(viagem.pendencias_reservas.titulo, 'Pendências e Reservas')
assert.deepEqual(
  viagem.pendencias_reservas.grupos.map((grupo) => grupo.titulo),
  [
    'Canais Gerais',
    '27/12 — Opções de Jantar (18h45 · 19 Pessoas)',
    '28/12 — Magic Kingdom',
    '29/12 — The Cheesecake Factory + Ingressos Crayola Experience / Dopamine Land',
    '30/12 — EPCOT',
    '01/01 — Celebration',
    '02/01 — Islands of Adventure',
    '03/01 — Universal Studios',
    '04/01 — Aniversário da Thaís + Disney Springs (11 Pessoas — Falta Escolher e Reservar)',
    '06/01 — Minneola / Clermont + Jantar de Despedida',
  ],
)
for (const grupo of viagem.pendencias_reservas.grupos) {
  assert.equal(grupo.titulo, grupo.titulo.trim())
  assert.match(grupo.titulo, /[A-ZÁÉÍÓÚÂÊÔÃÕ]/)
  for (const item of grupo.itens) {
    assert.equal(Boolean(item.titulo), true)
    assert.match(item.titulo, /^[A-ZÁÉÍÓÚÂÊÔÃÕ0-9'’]/)
  }
}
const pendenciasJson = JSON.stringify(viagem.pendencias_reservas)
for (const needle of [
  '(407) 939-3463',
  '(407) 224-3663',
  '(407) 396-9556',
  '(407) 586-1600',
  '(407) 586-1101',
  'PalmsRestaurantSales@GaylordHotels.com',
  'colcele@crg1905.com',
  'ReggianosOfCelebration@aol.com',
  '(407) 566-2526',
  'https://www.mariaandenzos.com/group-dining',
  'hello@raglanroad.com',
  '(407) 226-0333',
  'groupsorl@crayolaexperience.com',
  'https://dopaminelandexperience.com/orlando/large-groups/',
  '+1 940 765-3002',
  '(352) 432-4902',
  '(352) 243-9608',
]) {
  assert.equal(pendenciasJson.includes(needle), true, needle)
}
assert.match(readFileSync('src/render.js', 'utf8'), /data-lem="pendencias"/)
assert.match(readFileSync('src/render.js', 'utf8'), /Pendências e Reservas/)
assert.match(readFileSync('src/main.js', 'utf8'), /scrollPageToTop/)
assert.match(readFileSync('src/familia.js', 'utf8'), /scrollPageToTop/)
assert.match(readFileSync('src/lib/scroll.js', 'utf8'), /window\.scrollTo\(\{ top: 0, behavior: 'smooth' \}\)/)
assert.equal(readFileSync('src/main.js', 'utf8').includes('anchorDays: true'), false)
assert.equal(readFileSync('src/familia.js', 'utf8').includes('anchorDays: true'), false)
const jan4 = viagem.dias.find((day) => day.data === '2027-01-04')
assert.equal(jan4.titulo, 'Aniversário da Thaís + Disney Springs à Tarde/Noite 🎂')
const cafeJan4 = jan4.itens.find((item) => item.periodo === 'manhã' && item.categoria === 'comida')
assert.equal(cafeJan4.nome, 'Café da Manhã Privado com Mickey e Minnie em Casa')
assert.equal(cafeJan4.status, 'A RESERVAR')
assert.match(cafeJan4.detalhe, /ainda falta fechar/)
assert.equal(cafeJan4.lugar, null)
const jantarJan4 = jan4.itens.find((item) => item.nome === 'Almoço Tardio ou Jantar no Disney Springs')
assert.match(jantarJan4.detalhe, /Rainforest Cafe\?/)
assert.match(jantarJan4.detalhe, /T-Rex\?/)
assert.match(jantarJan4.detalhe, /Maria & Enzo's/)
assert.match(jantarJan4.detalhe, /Homecomin'/)
assert.match(jantarJan4.detalhe, /Raglan Road/)
assert.match(jantarJan4.detalhe, /Splitsville/)
assert.match(jantarJan4.quem_texto, /11 pessoas/)
assert.equal(JSON.stringify(jan4).includes('The Cheesecake Factory'), false)
assert.equal(JSON.stringify(jan4).includes('Florida Mall'), false)
const pendJan4 = viagem.pendencias_reservas.grupos.find((grupo) => grupo.id === '2027-01-04')
assert.equal(pendJan4.itens.some((item) => item.titulo === 'Café da Manhã Privado com Mickey e Minnie em Casa'), true)
assert.equal(pendJan4.itens.some((item) => item.titulo === 'Rainforest Cafe?'), true)
assert.equal(pendJan4.itens.some((item) => item.titulo === 'T-Rex?'), true)
assert.equal(pendJan4.itens.some((item) => item.titulo === 'Maria & Enzo\'s'), true)
assert.equal(
  viagem.lembretes.some((item) => /Café da Manhã Privado com Mickey e Minnie em Casa \(04\/01\)/.test(item.texto || '')),
  true,
)
for (const local of locaisChegar) {
  assert.equal(typeof local.nome, 'string')
  assert.ok(local.nome.length > 1)
  assert.equal(typeof local.subtitulo, 'string')
  assert.equal(typeof local.endereco, 'string')
  assert.ok(local.endereco.length > 8)
  assert.equal(typeof local.distancia_km, 'number')
  assert.equal(typeof local.distancia_mi, 'number')
  assert.equal(typeof local.tempo_carro, 'string')
  assert.match(local.google_maps_url, /^https:\/\/www\.google\.com\/maps\//)
  assert.match(local.waze_url, /^https:\/\/waze\.com\/ul\?/)
}
assert.equal(chegar.origem.endereco.includes('16284 St Martin St'), true)
assert.equal(JSON.stringify(chegar).includes('FAMILY_CODE'), false)

if (code) {
  const abertoPrivado = await decryptJson(enc, code)
  assert.equal(typeof abertoPrivado.casa.endereco, 'string')
  assert.ok(abertoPrivado.casa.endereco.length > 8)
  assert.equal(typeof abertoPrivado.casa.lat, 'number')
  assert.ok(Array.isArray(abertoPrivado.contatos))
  assert.ok(abertoPrivado.casa.rotas_ate_casa.google.startsWith('https://'))
  await assert.rejects(() => decryptJson(enc, `${code}-errado`))
  console.log('ok: datas, clima, figurinhas, calendário e cofre')
} else {
  console.log('ok: datas, clima, figurinhas e calendário (cofre pulado: defina FAMILY_CODE para testar a abertura)')
}
