# Estratégia — `pedrofoggiato.com` como página-hub estilo guns.lol

> **Status:** proposta para aprovação. **Nenhuma implementação foi feita.**
> Projeto: `D:\Projects\Personal-Hub\pedrofoggiato\site` (GitHub Pages, domínio `pedrofoggiato.com`).
> Identidade: Pedro Foggiato — desenvolvedor Full Stack migrando para DevSecOps, estética azul/Lain/computing.

---

## 0. Decisão principal — REVISTA (confirmada pelo Pedro)

**A raiz `/` NÃO vira hub.** O SEO de `pedrofoggiato.com` já está estabelecido no
Google (canonical, JSON-LD, sitemap, blog ranqueando) e mexer na home arrisca
isso à toa. A hub estilo guns.lol é uma **página separada**:

- **Caminho:** `pedrofoggiato.com/links/` — link que vai na bio do Instagram
  pessoal e no perfil do Discord. É página de chegada de tráfego social,
  não página de buscador.
- **Raiz, `/blog/`, `/biografia/` e `/loja/` ficam 100% intactos** — HTML, CSS,
  `<h1>`, meta tags e sitemap não mudam. A hub nem aparece na navegação da raiz;
  quem acha ela é quem clica no link da bio/perfil.
- **`noindex` na hub:** `<meta name="robots" content="noindex, nofollow">` e
  fora do `sitemap.xml`. A hub não precisa ranquear — o trabalho dela é converter
  visita de rede social em clique, e indexar só criaria uma segunda página
  competindo com a raiz por "Pedro Foggiato" no Google.
- **Tom separado da raiz:** a home editorial continua técnica/profissional
  (Build·Break·Defend, labs, IAM). A hub é a versão pessoal/underground —
  música e sociais primeiro, identidade azul/Lain, copy mais leve. São dois
  canais, duas caras, o mesmo nome.

~~Alternativa A (raiz híbrida): descartada pelo Pedro por risco de SEO.~~
Fica registrada só como histórico da decisão.

---

## 1. O que reaproveitar × o que refazer

### Reaproveitar (não mexer ou mexer pouco)

| Item | Onde está | Uso na hub |
| --- | --- | --- |
| Deploy estático | `CNAME` + GitHub Pages, sem build | Continua igual; zero infra nova no MVP |
| Foto de perfil | `assets/pedro-foggiato-photo.jpg` (144 KB) | Avatar do card (criar versão WebP ~96px, <30 KB) |
| OG image / favicons | `assets/banner.png`, `favicon.png`, `apple-touch-icon.png` | Manter; gerar variante de banner para compartilhamento da hub depois |
| Paleta azul royal | `--royal: #1a2ffb`, `--royal-bright: #4d6bff` em `home.css` | Base do neon azul/Lain (ver §3) |
| Fontes | Plus Jakarta Sans + IBM Plex Mono (Google Fonts) | Manter as duas; nenhuma fonte nova |
| SEO | canonical, OG/Twitter, JSON-LD ProfilePage/Video/FAQ, `sitemap.xml`, `robots.txt`, `llms.txt` | **Não tocar.** A hub nasce com `noindex` próprio, fora do sitemap; nada da raiz muda |
| Conteúdo | Lab 001 (sudoers), blog, biografia, `brand/copy.md` | Botões-destaque da hub; copy curta sai do `copy.md` |
| Ícones inline em SVG | logo `F.` no header da home | Mesmo padrão para GitHub/Instagram/YouTube/Spotify |

### Refazer / remover do caminho crítico

| Item | Ação |
| --- | --- |
| Hero atual (globo Three.js + metaballs + scroll "Build/Break/Defend") | **Não toca.** Continua na raiz, com o script inline igual. A hub nasce em arquivo novo e não herda esse peso |
| Header/nav + drawer mobile da home | **Não toca.** A hub nem precisa de navegação de site — é uma tela só, com rodapé mínimo |
| `home.css` | **Não toca.** A hub ganha CSS próprio em `links/links.css` (mesmo padrão de `blog/blog.css` e `loja/styles.css`: cada área com seu CSS) |
| Hierarquia de títulos | Na raiz, nada muda. Na hub, o `<h1>` é **Pedro Foggiato** — clareza para quem veio da bio, sem efeito nenhum no SEO da raiz |

### Tensão a resolver conscientemente

`brand/direcao-visual.md` proíbe neon excessivo, blackletter/gótico e "corporate
cyber genérico", com acento roxo `#A78BFA` — mas o site implementado já usa azul
royal e WebGL. Com a hub separada, a tensão se resolve sozinha: a direção nova
(underground) vale **só para `/links/`**; raiz, blog e biografia seguem no
editorial técnico atual. Na Fase 6 o documento é atualizado para registrar as
duas frentes (hub pessoal/neon × editorial técnico), em vez de fingir que elas
são a mesma coisa.

---

## 2. Estrutura da página (ordem dos elementos)

Página única em `links/index.html` (+ `links/links.css`). Uma coluna, card
centralizado, mobile-first: o tráfego vem da bio do Instagram e do perfil do
Discord, então link bem curto e tap-friendly (`pedrofoggiato.com/links/`),
sem menu de site e sem nada competindo com os botões principais.

1. **Fundo** — camada fixa atrás de tudo: textura fotográfica escura com grain
   (foto de mídia física/ambiente, tom azulado dessaturado — referência:
   o feed do Instagram dele) + vinheta/scrim para legibilidade. Nada de fundo
   digital "matrix" nem grade de terminal. (Vídeo só desktop, Fase 3.)
2. **Card glass central** (~480–560px máx., `100dvh` no mobile):
   - Avatar circular = **o CD azul iridescente do Instagram** (não a foto
     profissional da raiz — quem chega da bio reconhece na hora), com brilho
     difuso azul/prata atrás e reflexo que varre no hover (sheen), sem girar sem parar;
   - `<h1>` **pedrofoggiato** em minúsculas, como nos perfis (acessível como
     "Pedro Foggiato"), peso forte, sem glow neon agressivo;
   - Linha de handles discreta: `f0ggi` (Insta) · `pdr` (Discord);
   - **Sem badges.** Nada de etiquetas `DEVSECOPS EM CONSTRUÇÃO` em caps —
     esse é o tom corporativo da raiz, não o da hub;
   - Bio curta em fragmento, no idioma dos perfis dele (EN/PT misturado, como
     está no Insta/Discord dele hoje): *"somewhere in the wired — computing, etc.
     devsecops em construção · componho nas horas vagas"* `[rascunho a validar]`
   - **Status** opcional, uma linha fantasma: `☾ somewhere in the wired`
     (referência ao status de lua do Discord dele), atualizável à mão no HTML.
3. **Row de ícones sociais** (44px+, `aria-label` em cada um): GitHub · Instagram ·
   YouTube · Spotify · LinkedIn.
4. **Botões principais** (glass, ícone + rótulo em minúsculas + `↗` discreto,
   como `composições`, `spotify`, `github`). Público de bio/perfil:
   música e sociais primeiro, técnico depois — a ordem é o inverso da home:
   1. **Minhas composições — YouTube** (destaque nº 1: é o conteúdo pessoal que
      essa audiência veio buscar) `[A CONFIRMAR: URL do canal/playlist]`
   2. **Spotify** `[A CONFIRMAR: perfil já está no JSON-LD; artista? outra URL?]`
   3. **Instagram** (`[A CONFIRMAR: URL]` — redundante se a visita vem do
      próprio Insta, essencial se vem do Discord)
   4. **GitHub** (`github.com/pedrofoggiato` — labs de segurança e projetos)
   5. **Lab 001 — uma linha errada no sudoers** (ponte pro lado técnico: `/blog/…/`)
   6. **Blog & laboratórios** (`/blog/`)
   7. **Biografia completa** (`/biografia/`)
   8. **Contato** (`[A CONFIRMAR: e-mail público? botão para LinkedIn?]` — GitHub Pages
      não tem backend de formulário; não inventar um)
   - Opcional, se fizer sentido no Discord: botão **"copiar meu @ do Discord"**
     (copia username com `navigator.clipboard`, feedback "copiado ✓") — `[A CONFIRMAR:
     username]`. É o único item que pediria um JS de 10 linhas; fica para a Fase 2.
   - Secundário, texto simples no rodapé do card: Uzzo Solutions (marca separada).
5. **Card de música (Fase 3, opcional):** botão "tocar uma composição minha"
   — **sempre opt-in, nunca autoplay** (autoplay com som é bloqueado pelos
   navegadores e irrita; ver §6). O botão Spotify/YouTube já cobre o "ouvir"
   no MVP sem player nenhum.
6. **Contador de views (Fase 4, opcional):** linha pequena no rodapé do card.
   No MVP **não exibir número falso** — contador exige um backend mínimo (§4).
7. **Rodapé:** `© ano pedrofoggiato` · `computing, etc.` · link discreto para
   o repositório no GitHub. (Sem o slogan `BUILD·BREAK·DEFEND` da raiz — lá é
   página profissional; aqui o rodapé é fragmento, igual à bio dos perfis.)

Sem rolagem editorial: a hub é uma tela só. Quem quer o lado técnico clica em
Lab 001/Blog/Biografia e cai nas páginas que já existem; quem veio pela música
clica em YouTube/Spotify e pronto. Nada da home é copiado para cá.

---

## 3. Direção visual detalhada

**Conceito (corrigido pelo Pedro, a partir do Insta/Discord reais dele):**
o "cyber" dele **não é cara de terminal**. É a pegada alternativa dos perfis:
CD/DVD azul iridescente como avatar e destaques, foto com grain e colagem,
mangá preto-e-branco, lua/status melancólico, emoticons (`=P`, `:)`, `:O`),
bio em fragmentos minúsculos (*"somewhere in the wired · computing, etc."*).
Referência Lain existe, mas é a Lain do *wired* onírico — fio, tela, quarto,
TV antiga — não a do terminal verde, Kali ou hoodie hacker.

A hub pega do guns.lol apenas a *composição* (fundo imersivo + card translúcido
+ avatar em destaque + botões glass) e troca todo o resto por esses sinais.
**Fora de escopo, explicitamente:** prompt de terminal como elemento visual,
caps lock gritado, glitch RGB, matrix/scanlines fortes, caveiras, blackletter,
asas/dragões de decor de Discord, badge de "hacker/verificado" falso. Esse é o
território edgy/larper que o Pedro rejeitou — e tinha razão: nos perfis dele,
o computing é sussurro (`/usr/bin/pdr` é piada de bio, não fantasia).

### Paleta (derivada do `home.css` atual)

| Papel | Cor | Uso |
| --- | --- | --- |
| Fundo | `#000000` → `#05060A` | Base atrás da imagem/vídeo |
| Card glass | `rgba(10,12,22,.55)` + blur | Superfície principal |
| Royal (marca) | `#1A2FFB` | Brilho difuso do CD, foco, seleção |
| Royal bright | `#4D6BFF` | Bordas ativas, hover, detalhes |
| Iridescente CD | prata `#C9D4E8` → azul `#6EE7FF` → violeta `#8B7CF6` | Só no anel/sheens do avatar e em hover de botão — é a cor-assinatura do Insta dele, usada como reflexo, não como fill |
| Tinta P&B | `#E8E8E8` sobre fundos escuros | Detalhes "mangá": divisores finos, texto de fragmento, status `☾` |
| Texto | `#FFFFFF` / `#F1F0ED` | Nome, botões |
| Secundário | `#A7B0C2` (clarear o `#86868B` atual sobre foto) | Bio, metadados — contraste AA |

### Tipografia

- **Plus Jakarta Sans 700/800** — nome (`pedrofoggiato` em minúsculas) e rótulos
  dos botões em minúsculas, como nos perfis (já carregada).
- **IBM Plex Mono 400/500** — só fragmentos secundários (handles, status, rodapé),
  em tamanho pequeno. Mono aqui é textura discreta, não cosplay de terminal.
- Nenhuma fonte nova = nenhum custo de performance extra. Nada de blackletter.

### Efeitos

- **Glassmorphism:** `backdrop-filter: blur(18px) saturate(140%)`, borda
  `1px rgba(255,255,255,.14)` + `box-shadow` interna de brilho no topo.
  *Fallback mobile:* em telas pequenas/`prefers-reduced-transparency`, fundo
  sólido `rgba(8,10,18,.82)` sem blur (backdrop-filter é o item mais caro da lista).
- **Brilho do CD:** difuso atrás do avatar (`radial-gradient` azul/prata,
  raio ~120px), parado ou com pulso lentíssimo. Sem `text-shadow` neon no nome.
- **Sheen iridescente (substitui o glitch):** um reflexo diagonal
  prata→azul→violeta varre o avatar/borda do botão no hover/foco (~600ms,
  desligado em reduced-motion). É o efeito "CD girando na luz" dos destaques
  do Insta dele — sutil, físico, nada edgy.
- **Grain:** overlay de ruído SVG estático a ~5% de opacidade sobre o fundo
  (o grão de foto analógica do feed dele). Estático: grain animado custa
  performance e vira ruído visual.
- **Entrada:** stagger fade+`translateY(8px)` via CSS `animation-delay` por item;
  respeita `prefers-reduced-motion` (tudo aparece sem animar).
- **Cursor customizado (Fase 2, só desktop):** cursor SVG data-URI mínimo
  (pontinho prata/azul, sem mira de terminal) via CSS, aplicado só com
  `(hover:hover) and (pointer:fine)`. Desligado sem exceção no
  touch/motion-reduced. Links/interativos mantêm indicação visual própria.
- **Fundo — decisão em 3 camadas:**
  1. **MVP: imagem pôster** (WebP, variantes 1920w desktop / 1080w mobile, <200 KB):
     textura fotográfica própria escurecida — CD em luz azul, quarto/escrivaninha
     com grain, ou colagem no espírito do feed dele, com scrim em gradiente.
     **Não** usar print do mangá/banner do Discord como asset público (é imagem
     de terceiro que ele usa como decor de perfil; inspira a estética, não vira
     arquivo do site). É o pôster que garante LCP bom no 4G.
  2. **Fase 3: vídeo em loop** (WebM+MP4, 8–12s, ≤2–3 MB, mudo, `playsinline`)
     **somente** `min-width: 820px` + sem `save-data` + sem reduced-motion,
     com `poster` = a imagem do MVP e pausa quando sai da viewport.
  3. **Shader/WebGL (experimento opcional, Fase 5):** reaproveitar o metaballs
     atual atrás do card, com DPR capado e FPS baixo — só fica se bater as
     metas de LCP/FPS (§5). Não é caminho crítico de jeito nenhum.
- **Alvos de performance (mobile):** LCP < 2,5s em 4G com Moto G-class; CLS < 0,1
  (avatar/badges com espaço reservado); peso inicial < 300 KB fora fontes;
  **zero JS novo no MVP** (página funciona com JS desligado).

---

## 4. Stack e dependências

**Princípio: manter o que já existe.** O site é HTML/CSS estático no GitHub Pages
e isso é uma vantagem (rápido, grátis, sem build para quebrar). Migrar para
React/Next/Tailwind seria reescrever o repo inteiro para ganhar nada numa
página de uma tela — fica fora de escopo.

| Escolha | Justificativa |
| --- | --- |
| HTML/CSS puro, arquivos novos `links/index.html` + `links/links.css` | Padrão atual do projeto (blog e loja já isolam CSS por área); links no HTML (funciona sem JS) em vez de renderizar via JS/config |
| Ícones sociais em SVG inline | Mesmo padrão do logo atual; sem icon-font/lib de terceiros |
| Fontes atuais (Jakarta + Plex Mono) | Já pagas no orçamento de performance |
| Tile de views: **sem dependencia no MVP** | GitHub Pages não conta visitas. Fase 4 avalia Cloudflare Worker+KV (grátis, 1 endpoint) **ou** analytics privacy-friendly — nunca contador de imagem de terceiro com número inventado |
| Música: link para Spotify/YouTube no MVP | Embed do Spotify é pesado (iframe); `<audio>` próprio só na Fase 3, com arquivo curto e comprimido, botão play/pause |
| Three.js/Paper Shaders via `esm.sh` | **Não entra na hub.** Continua só na raiz, como está; na hub, no máximo, experimento isolado na Fase 5 — nunca dependência do carregamento |
| `tools/check-blog.mjs` | Fase 6: estender para validar links da hub (404/redirects), reusando a ferramenta que já existe |

Nenhuma dependência nova de npm. Se um dia a hub virar app de verdade, aí sim
se discute framework — não é o caso.

---

## 5. Plano de implementação em etapas (nada começa sem aprovação)

### Fase 0 — Decisões e assets (sem código)
Confirmar: URL do Instagram; URL do YouTube de composições (canal ou playlist?);
Spotify é perfil de usuário (já está no JSON-LD) ou página de artista?;
meio de contato (e-mail público ou botão LinkedIn?); imagem de fundo
(foto sua tratada, arte própria gerada, ou outra — direitos de uso);
foto do avatar recortada; faixa para o player opcional (direitos autorais);
username do Discord (só se quiser o botão "copiar @");
e o caminho em si: `/links/` (recomendado — curto, óbvio, padrão de bio link)
vs. `/hub/` ou outro nome.
**Pronto quando:** checklist respondida e registrada neste arquivo. Nada de código.

### Fase 1 — MVP no ar (a menor entrega já bonita)
Nasce **só** `links/index.html` + `links/links.css` (+ assets otimizados em
`assets/hub/`): fundo-pôster + scrim, card glass completo (avatar, nome, badges,
bio, row social), botões principais com URLs já conhecidas (GitHub, YouTube,
Lab 001, blog, biografia), `noindex`, OG tags próprias (título "Pedro Foggiato |
links") para o preview bonito ao colar no Discord. Zero JS novo, zero vídeo,
zero contador — e **zero alteração em `index.html`, `home.css`, sitemap e
JSON-LD da raiz**.
**Pronto quando (verificável):** 390×844 e 1366px sem scroll horizontal;
todos os links abrem (200) em aba nova com `rel=noopener`; Tab mostra foco
visível em todos os interativos; funciona com JS desligado; `git status` prova
que só arquivos em `links/` e `assets/hub/` foram criados; raiz e blog
byte-a-byte iguais (diff vazio neles); hub fora do sitemap e com `noindex`.

### Fase 2 — Polish de identidade
Sheen iridescente no CD/botões (hover/foco), brilho difuso do avatar, grain,
entrada stagger, cursor customizado mínimo só-desktop, banner OG variante da
hub (CD azul sobre fundo com grain — o preview ao colar no Discord).
**Pronto quando:** `prefers-reduced-motion` congela tudo; touch não tem cursor
customizado; 60fps na rolagem sem jank no DevTools.

### Fase 3 — Vídeo de fundo + música opt-in
Vídeo desktop-only (§3) e botão de play de uma faixa própria (ou card
"now playing" linkando Spotify/YouTube, se preferir zero áudio hospedado).
**Pronto quando:** mobile/`save-data` não baixa o vídeo (aba Network);
nada toca sem clique; pausar funciona; LCP mobile não piora.

### Fase 4 — Contador de views (opcional)
Worker mínimo + armazenamento, número exibido só se o endpoint responder;
falha = contador some, nunca número falso. Nota de privacidade (sem cookies
de rastreio, sem fingerprint) + filtro básico de bots a documentar.
**Pronto quando:** contar sobe, recarregar não infla na mesma sessão,
endpoint fora do ar não quebra a página.

### Fase 5 — Experimento WebGL (opcional, descartável)
Metaballs atrás do card em desktop, DPR ≤1.5, FPS ≤30.
**Pronto quando:** comparação antes/depois de LCP e FPS registrada; se perder,
o experimento é removido sem drama.

### Fase 6 — Governança
Atualizar `brand/direcao-visual.md` (hub pessoal × editorial técnico),
estender `check-blog.mjs` para validar também os links da hub (incluindo
alertar se o `noindex` sumir). `sitemap.xml`, `llms.txt` e o JSON-LD da raiz
**não** são tocados por esta fase — qualquer otimização neles é PR separado.
Registrar no `README` onde mora a hub e qual URL vai na bio/perfil.
**Pronto quando:** docs batem com o que está no ar e o validador cobre a hub.

---

## 6. Riscos e pontos de atenção

- **Performance mobile é o risco nº 1.** Vídeo + `backdrop-filter` + WebGL
  somados matam aparelhos fracos. Mitigação: camadas progressivas por fase,
  metas mensuráveis (§3/§5) e fallback sem blur/vídeo/WebGL.
- **Acessibilidade:** texto sobre foto exige scrim real (não só `text-shadow`);
  contraste AA (≥4,5:1) no secundário; alvos ≥44px; `aria-label` nos ícones;
  foco visível; `prefers-reduced-motion`/`transparency` respeitados; nenhum
  efeito piscando em loop. A estética alternativa não pode custar usabilidade.
- **Não virar cópia do guns.lol nem fantasia edgy:** nada de wordmark gótico,
  caveiras, selos "verificado", contadores falsos, prompt de terminal como
  decoração, matrix, ou decor de asas/dragão copiada do perfil do Discord.
  O que vem do guns.lol é só o esqueleto (fundo + card + botões); a identidade
  é a dos perfis dele (CD iridescente, grain, P&B, fragmentos minúsculos,
  `somewhere in the wired`).
- **SEO da raiz: risco eliminado por desenho.** A hub é página nova, separada,
  com `noindex, nofollow`, fora do sitemap e sem link a partir da navegação da
  raiz — o Google continua vendo exatamente a home que já indexa. Risco residual
  só se um dia alguém remover o `noindex`: a hub passaria a competir com a raiz
  por "Pedro Foggiato". Se isso acontecer, o prejuízo é reversível em dias.
  (Adicionar o Instagram ao `sameAs` do JSON-LD é melhoria de SEO legítima, mas
  é outra mudança, separada deste lançamento — não misturar os dois.)
- **Áudio:** autoplay é bloqueado e antipático; qualquer som exige clique,
  volume baixo, pause visível e arquivo com direitos claros (composição sua).
- **Assets pesados já existentes:** as PNGs de `assets/social/lab001/`
  (1,7–1,9 MB cada) **não** entram na hub; thumbs novos, se houver, em WebP.
- **Links apodrecem:** a hub é, por definição, uma lista de links externos —
  Fase 6 deixa o validador cobrindo-a, e cada URL externa entra em aba nova.
- **Contador/privacidade:** contador ingênuo infla com bots e pode esbarrar
  em LGPD se rastrear. Por isso é Fase 4 opcional, com desenho privacy-first,
  e nunca bloqueia o MVP.

---

## 7. Pendências suas (bloqueiam a Fase 1, não a estratégia)

1. URL do Instagram.
2. URL do YouTube das composições (canal certo? playlist? vídeo em destaque?).
3. Spotify: usar o perfil que já está no JSON-LD ou há página de artista?
4. Contato: e-mail público, botão para LinkedIn, ou outro canal?
5. Fundo: qual imagem (foto sua, arte gerada, outra) — e vídeo próprio depois?
6. Música ambiente (Fase 3): quer `<audio>` hospedado ou só links/formatos?
7. Caminho `/links/` confirmado, ou prefere `/hub/`/outro nome curto?
8. Botão "copiar @ do Discord" entra? Se sim, qual username?

*Nenhum código será alterado até você aprovar esta estratégia (e, idealmente,
responder às pendências acima).*
