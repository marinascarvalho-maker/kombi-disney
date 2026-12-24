# Kombi Disney: dados e arte (etapa 1)

Gerado em 13/12/2026 (horário de Fortaleza) pelo bot Viagens. Nada foi publicado, enviado ou comprado.
Pasta: `/home/box/viagens/orlando-2026/app/build-assets/`. O nome evita "build", porque uma pasta com esse nome pode ser apagada quando a máquina é trocada.

## Arquivos

| Arquivo | O que é |
|---|---|
| `viagem.json` | Todos os dados **públicos** do app, em pt-BR. Tem: app (nome, cores, logo), viagem, grupos, 15 participantes (com `personagem_favorito` vazio), voos (horários, sem localizador), hospedagem (regras, sem endereço), 13 dias (26/12 a 07/01: título, look do dia, itens em ordem, lembretes, clima normal), 32 lugares, lembretes com data, mala de frio, compras, opções extras, contatos públicos, clima (normais + endpoint ao vivo) e legenda de status. |
| `privado.json` | Fica **atrás do código da família**. Tem o endereço e a coordenada da casa, os links "voltar pra casa", modelos de rota **a partir da casa**, contatos (Memoir; Gabriel, locadora e seguro ainda a preencher) e lembretes privados. |
| `logo/logo-kombi-disney-v1-sticker.png` | **Logo principal** (1024², fundo branco). |
| `logo/logo-kombi-disney-v1-transparente.png` | A mesma logo com fundo transparente (mantém a borda branca do adesivo). |
| `logo/logo-kombi-disney-v2-selo-amarelo.png` | Variação: selo redondo azul e amarelo, com laço da Minnie. |
| `logo/logo-kombi-disney-v3-selo-pijama.png` | Variação: selo preto com a estampa do pijama. A arte tem um "I" rosa na palavra KOMBI, então precisa de retoque se for a escolhida. |
| `logo/icone-kombi-quadrado-1024.png` | Arte do ícone sem texto (Kombi com orelhas, fundo vermelho), em quadrado cheio. |
| `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png` (180), `favicon-32.png` | Ícones do PWA. |
| `padrao-pijama.svg` (+ `padrao-pijama-400.png`) | Bloco de fundo de 400×400 que se repete sem emenda, desenhado do zero e inspirado no pijama: fundo preto, short vermelho, luva branca, sapato amarelo e cabeça do Mickey vazada. Uso: `background:#0B0B0B url(padrao-pijama.svg); background-size:200px;` |
| `icons/icons.json` | Índice nome → arquivo (+ origem, tipo). 148 PNGs transparentes: `icons/mickey/` (43, das figurinhas do Mickey: rostos, Minnie, laços, corações, estrelas, luvas, short, zzz, ?) e `icons/personagens/` (105 rostos de personagens, nomes em pt-BR quando existem: woody, buzz-lightyear, stitch, olaf, elsa, pateta, pato-donald, minnie, mickey-natal etc.). |

As figurinhas foram recortadas das imagens de referência que a Marina mandou (Pinterest). Servem pra uso privado da família. Não use em nada público ou comercial.

## Formato do viagem.json (resumo)

- `dias[]`: `data` (ISO), `dia_semana`, `titulo`, `tipo`, `look_do_dia {texto, emoji}`, `itens[]`, `lembretes_do_dia[]`, `clima_normal`, e `quem_padrao` (só em 06 e 07/01, quando a família da Thaís já voltou).
- `itens[]`: `hora` (HH:MM ou null), `periodo`, `nome`, `emoji`, `categoria`, `status` (CONFIRMADO | A COMPRAR | A RESERVAR | SUGESTÃO | PENDENTE), `ingresso` ("já tem ingresso", "falta comprar", "falta reservar", "falta pagar", "grátis", "incluído", "já tem passagem" ou null), `lugar` (id em `lugares`), `quem` (lista de ids de participante; null = todos), `quem_texto`, `detalhe`, `link`.
- `lugares[]`: `id`, `nome`, `emoji`, `categoria`, `endereco`, `lat`, `lng`, `da_casa {km, min, texto}`, `rotas {google, waze, apple}`, `site`, `telefone_publico`, `horarios` (chave = data ISO: `{abre, fecha, obs, fonte, status: confirmado | a confirmar}`), `obs`.
- **Rotas:** os links públicos levam até o destino **saindo de onde a pessoa está** (sem origem). Assim a coordenada da casa não vai pro arquivo público. Depois que a pessoa digita o código, use `privado.casa.modelo_rotas_da_casa` (trocando `{lat}` e `{lng}`) pra montar a rota "saindo da casa", e `privado.casa.rotas_ate_casa` pro botão "voltar pra casa".
- **Distâncias:** OSRM público, de carro e sem trânsito. Na prática, conte +20–40% nos horários de pico e nos dias de parque.
- **Clima:** `clima.normais_por_dia` traz a média de 11 anos (Open-Meteo Archive) e o mesmo dia no ano passado. `clima.previsao_ao_vivo.endpoint` é a chamada de 16 dias que o app faz do próprio celular, com cache de 3 h. Use a regra de roupa em `mala_frio.regra_roupa_por_temperatura`.

## O que o agente de código deve fazer

1. PWA estático de um arquivo só, como a referência `../referencia-albania/eurosummer.html`: abre sozinho no dia de hoje, mostra contagem regressiva antes de 26/12 e "a seguir" durante a viagem, e funciona offline com service worker (rede com timeout de 3 s e, se falhar, a cópia guardada). Carregar `viagem.json` com fetch pra que atualizar dados não exija mexer no código.
2. Identidade: cores de `app.cores` (vermelho #E3001B, amarelo #FFC20E, preto #0B0B0B, branco, azul da Kombi #2F8FE0), `padrao-pijama.svg` no cabeçalho ou no fundo, ícones de `icons/` espalhados como decoração e nos selos de status. Logo v1 na abertura.
3. Telas sugeridas no ESCOPO.md: Hoje, Dias, Lugares, Reservas, Voos e casa, Mala, Úteis e Quem sou eu. Esta última filtra por `quem`/`quem_padrao` e mostra o personagem favorito de cada um.
4. `privado.json`: criptografar no build (AES-GCM com chave derivada do código da família por PBKDF2) e servir só o arquivo cifrado. **Não publicar o privado.json em texto puro.** Colocar `noindex`.
5. Manifest: name "Kombi Disney", short_name "Kombi", theme_color #E3001B, background_color #0B0B0B, display standalone, com os ícones 192, 512 e maskable 512 (purpose "maskable") e o apple-touch-icon.
6. Não publicar, não criar repositório público e não avisar ninguém sem o OK da Marina. Ela tem conta no GitHub, mas o GitHub Pages grátis é público.

## Lacunas de dados

**Horários ainda "a confirmar"** (em `lugares[].horarios` com `status: "a confirmar"`):
- Walmart Cagan Crossings (26, 27 e 31/12 e 06/01: horário típico 6h–23h; fechamento de 31/12)
- Publix Arran Ct (27/12: típico 7h–22h)
- Target Rolling Oaks (27/12 e 06/01: típico 8h–22h)
- The Florida Mall (29/12 e 06/01: típico 10h–21h, horário de feriado não publicado). Em 05/01 a Crayola abre 10h–18h (confirmado).
- Five Below Flamingo Crossings (31/12: abre 9h, fechamento a confirmar; coordenada aproximada)
- The Lights Fest (31/12: portões 16h confirmados; horário de soltura e de fim de 2026 ainda não publicados)
- Dr. P. Phillips Community Park (opção perto de casa; o 04/01 à tarde/noite é Disney Springs)
- Grand Floridian, Narcoossee's e 1900 Park Fare (06/01: horário do restaurante; os fogos do Magic são às 20h)
- Ulta Beauty: unidade não definida, ficou fora dos lugares
- Opções extras (St. Augustine, Boxi Park, Winter Garden, Celebration, Grande Lakes, Lake Eola, Kennedy): sem horário por data, só o texto de `opcoes_extras`

**Horários dos parques** (confirmados por calendários que leem os horários oficiais, conferidos em 12–13/12; conferir no app oficial na véspera):
- Magic Kingdom 28/12: 8h–23h
- Epcot 30/12: 9h–21h
- Islands of Adventure 02/01 e Universal Studios 03/01: 9h–22h (o 8h do roteiro é a entrada antecipada, só pra hóspedes de hotel Universal)
- Hollywood Studios 05/01: 9h–19h, festa das 19h30 à 0h30
- Busch Gardens 06/01: 10h–18h
- Legoland: fechado em 06/01

**Outras lacunas**
- Locadora de carro (retirada e devolução) e telefone dela
- Contato do Gabriel e central do seguro viagem: `privado.json` está com null
- Voos da família da Thaís (volta em 04/01) não emitidos nos arquivos. Os dias 05 a 07/01 assumem que a família já voltou.
- Lights Fest: o roteiro marca como comprado e cita um pedido de reembolso à organização aguardando resposta. Falta confirmar com a Marina como ficou.
- Parquinho com tirolesa indicado pela Mara (04/01): falta o nome
- Seguro viagem: sem dados
- Grinch: não existe nas folhas de figurinhas. No dia 02/01 use 💚 ou gere uma arte própria.
- O pedido original falava em "ESTA", mas brasileiros entram com visto americano, não com ESTA. O lembrete foi escrito assim. A conferência dos documentos fica com o bot Documentos da Família.
