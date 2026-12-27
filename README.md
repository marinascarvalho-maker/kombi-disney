# Kombi Disney

Companheiro da viagem da família para Orlando, de 26/12/2026 a 07/01/2027. É um site estático, pensado para o celular, que abre no dia de hoje (horário de Orlando) e funciona offline depois da primeira visita.

A interface está em português do Brasil. Os horários do app são sempre no fuso de Orlando (`America/New_York`).

## Rodar neste computador

```bash
npm install
npm test
npm run dev
```

O endereço local aparece no terminal. Para ver a versão que vai para o ar, com o service worker:

```bash
npm run build
npm run preview
```

Para simular o dia, acrescente na URL (horário de Orlando):

- antes da viagem: `?agora=2026-12-20` → “Faltam 6 dias”
- durante: `?agora=2026-12-28T10:00` → “Dia 3 de 13”, próximo item às 11h
- durante: `?agora=2027-01-05T16:00` → “Dia 11 de 13”, próximo item às 19h30
- depois: `?agora=2027-01-10` → “Viagem concluída”

## Atualizar o roteiro

O único arquivo de dados públicos é `public/viagem.json`. Edite esse arquivo (dias, lugares, lembretes, participantes, clima). Não espalhe esses dados no código.

O mural da viagem fica em `public/mural.json`. Cada dia tem `fotos` (só as marcadas com ❤️ pela Marina), `video` (mini vídeo do dia, com título, legenda e pôster opcional) e `diario`. Os arquivos de mídia ficam em `public/mural/acervo/`, com o catálogo em `public/mural/acervo/manifest.json`. A aba **Mural de Fotos e Diário de Viagem** aparece no app do grupo e em `familia.html`.

A apresentação interativa da viagem fica em `public/apresentacao-kombi-disney.html` e é publicada em `./apresentacao-kombi-disney.html`.

Depois:

```bash
npm test
npm run build
```

Publique a pasta `dist`. Com internet, o celular busca o JSON novo (espera no máximo 3 segundos e, se a rede falhar, usa a cópia salva). A previsão do tempo vem do Open-Meteo e fica guardada por 3 horas. Fora da janela de 16 dias, o app mostra a média de 11 anos e o mesmo dia no ano passado, que já estão no JSON.

O personagem favorito de cada pessoa fica em `participantes[].personagem_favorito` (ou `icone_personagem`, com a chave do `public/icons/icons.json`). Se o nome bater com uma figurinha, ela aparece na turma.

## Trocar o código da família

O arquivo publicado `public/privado.enc.json` está cifrado. O app **não** guarda o código no site: ele só abre o arquivo no celular, com AES-GCM. A chave sai do código por PBKDF2-SHA-256 (150.000 voltas) e um sal novo a cada geração. O código não fica em nenhum arquivo do repositório.

1. Mantenha o JSON sensível **fora** desta pasta. O Git ignora `privado.json` e `kombi-privado.json`. O script recusa um arquivo que esteja dentro do repositório.
2. Gere de novo, com o código só na variável de ambiente:

```bash
FAMILY_CODE="um-codigo-mais-longo" node scripts/encrypt-privado.mjs /caminho/fora/do/repo/privado.json
```

3. Rode `FAMILY_CODE="um-codigo-mais-longo" npm test` e `npm run build`. Sem `FAMILY_CODE`, o teste segue e pula só a abertura do cofre.

Quem tinha o código antigo salvo no celular vai precisar digitar o novo. “Sair e esquecer o código” apaga a cópia daquele aparelho.

## App da família (Looks)

A família da Marina tem um segundo endereço, separado do app do grupo: `familia.html`. Ele mostra o mesmo roteiro e acrescenta as abas **Looks** e **Wishlist**. Looks traz os looks por dia e por membro e a lista de compras de roupa; os dados ficam em `public/looks-familia.json` e as fotos, em `public/looks/`. A Wishlist de Compras fica em `public/wishlist-familia.json` e só aparece nesse link da família. O `index.html` do grupo não aponta para essa página e não mostra a Wishlist.

## Publicar no GitHub Pages

O site usa caminhos relativos, então funciona tanto na raiz quanto num subcaminho, por exemplo `https://USUARIO.github.io/kombi-disney/`.

1. Crie um repositório no GitHub e envie este projeto. O GitHub Pages gratuito de um repositório, mesmo privado no plano free, **fica público na web** para quem tiver o link.
2. Em Settings → Pages, escolha **GitHub Actions**.
3. O workflow `.github/workflows/pages.yml` roda os testes, gera `dist` e publica a cada push na branch `main`.

No celular: no iPhone, Compartilhar → Adicionar à Tela de Início. No Android, menu do Chrome → Instalar app. As mesmas instruções estão na aba Úteis.

O código da família não está neste repositório: ele só existe com quem for cifrar de novo, na variável `FAMILY_CODE`. Telefones e lembretes particulares continuam só no arquivo cifrado. O endereço da casa e as rotas públicas estão em `public/como-chegar.json`.

## Privacidade

O link pode ser aberto por qualquer pessoa que o receber. Por isso:

- a página pede aos buscadores para não indexar (`noindex` e `robots.txt`);
- telefones da família e lembretes particulares ficam só em `public/privado.enc.json`;
- o endereço da casa e as rotas da seção Como Chegar ficam em `public/como-chegar.json`;
- não coloque passaporte, localizador, código da porta nem pagamento no `viagem.json`.

As figurinhas em `public/icons/` são para o uso privado da família.

## O que o app mostra

- **Hoje:** contagem até 26/12, “Dia X de 13” com o próximo horário em destaque, ou “Viagem concluída”. Dá para deslizar ou tocar nos dias. No fim da página, em Programação Geral e em Lembretes → Úteis, ficam os links **Abrir Apresentação Interativa da Viagem** e **Baixar Apresentação (Arquivo Offline)**.
- **Mural:** fotos marcadas com ❤️ pela Marina, mini vídeo do dia e diário, com filtro por dia e visualização geral.
- **Dia:** look do dia, clima, sugestão de roupa, status do ingresso, horário (ou “a confirmar”, sem inventar), tempo e km da casa, botões do Google Maps, Waze e Apple Maps.
- **Lugares:** parques, compras, restaurantes e passeios.
- **Como Chegar:** endereços, distância e tempo de carro a partir da casa, com busca, filtro por categoria e botões para copiar o endereço ou abrir o Google Maps e o Waze.
- **Lembretes:** prazos (marcar feito fica neste celular), mala de frio, dicas de compra e arquivo `.ics`.
- **Turma:** as 15 pessoas e “Quem é você?”, para destacar o que é de cada uma.
- **Casa:** modo família, depois do código.
