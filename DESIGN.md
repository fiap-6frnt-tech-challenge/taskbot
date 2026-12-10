# DESIGN.md — Design System do TaskBot

Regras para criar e alterar interface no TaskBot sem precisar ler o código. Vale para pessoas e para agentes. Se algo aqui contradizer o Figma, o Figma vence e este arquivo deve ser corrigido no mesmo PR.

- **Fonte da verdade:** [Figma — TaskBot · Design System](https://www.figma.com/design/HeYcknIKfnxDnOjRUPcXB0/TaskBot-%E2%80%94-Design-System). Páginas de componentes: "Botões, selos e etiquetas", "Cartão de tarefa", "Conquistas", "Navegação e ajuda" e "Formulários e feedback". Ícones em "Ícones Duotone", mascote em "Marca e mascote". Telas em "Web · Desktop / Tablet / Mobile" e "App mobile".
- **Tokens:** `@taskbot/design-tokens` (valores) e as variáveis CSS que `toCss()` gera.
- **Componentes web:** `@taskbot/ui` (React + CSS Modules). Componentes nativos ficam em `@taskbot/ui-native`, com as mesmas regras e o que muda no React Native na [seção 10](#10-componentes-nativos-taskbotui-native).
- **Vitrine:** Storybook (`pnpm dev:storybook`), seções **Componentes** (web) e **Nativos** (react-native-web).

---

## 1. Princípios que não se negociam

1. **Só tokens.** Cor, espaço, raio, sombra, fonte, alvo de toque e transição vêm das variáveis CSS (seção 3). Nada de hex nem de `px` solto. As poucas exceções estão na seção 9 e levam comentário no CSS.
2. **Alvo de toque mínimo de 48 px** (`--alvo-minimo`). O botão Mini tem 38 px de altura e amplia a área de toque com `::before`.
3. **Foco sempre visível:** anel ciano de 3 px (`--foco-largura`, `--cor-foco`). Em botões, por fora e afastado 3 px (`--foco-afastamento`). Em campos, caixas e opções, colado por fora (`box-shadow: 0 0 0 var(--foco-largura) var(--cor-foco)`).
4. **Nunca só cor.** Status com símbolo e texto, habilidade com ícone e nome, erro com ícone e texto, caixa marcada com ✓, opção com ponto.
5. **Tudo por teclado.** Tab, Enter, Espaço e setas (grupos de rádio, deslizante). Diálogo prende o foco, fecha com Esc e devolve o foco.
6. **Elementos nativos primeiro:** `<button>`, `<dialog>`, `<select>`, `<input type="checkbox|radio|range">`, `<fieldset>`/`<legend>`. Estilize; não reimplemente.
7. **Movimento opcional.** Toda animação para em `prefers-reduced-motion: reduce` e em `[data-baixo-estimulo="true"]`. Nada pisca mais de 3 vezes por segundo.
8. **Contraste AA** em claro, escuro e alto contraste: texto ≥ 4,5:1; ícone, borda de controle e foco ≥ 3:1.
9. **Escrita sem culpa:** dizer o que aconteceu e o próximo passo ("Pode ser a conexão. Nada do que você fez se perdeu."). Carregando usa verbo no gerúndio ("Salvando…").

---

## 2. Os três modos

A área da interface é dada pelo atributo `data-modo` no elemento raiz da área (`atelie`, `laboratorio` ou `pais`; sem atributo vale `pais`). **O componente não recebe o modo por prop:** o CSS reage ao `data-modo` mais próximo.

| | Ateliê (6–10) | Laboratório (11–18) | Pais |
| --- | --- | --- | --- |
| Título | Baloo 2, 800 | Space Grotesk, 700 | Inter, 700 |
| Corpo | Nunito | Outfit | Inter |
| Botão | fonte de **título**, 800 | fonte do **corpo**, 700 | Inter, 600 |
| Selo e etiqueta | corpo, 800 | corpo, 600 | corpo, 600 |
| Raio do botão / grande | 16 / 22 px | 8 / 8 px | 14 / 14 px |
| Raio de selo e etiqueta | pílula | 8 px | pílula |
| Raio de cartão | 26 px | 14 px | 14 px |
| Contêiner (diálogo, estado) | sem borda, `--sombra-cartao`, respiro de 28 px | borda 1 px `--cor-borda`, `--sombra-vidro`, respiro de 24 px | igual ao Laboratório |
| Alinhamento de diálogo | centralizado | à esquerda | à esquerda |
| Ilustração | mascote | mascote | ícone em círculo de 72 px |
| Botão primário | com degrau (`--sombra-degrau-botao`) | sem degrau | sem degrau |
| Ícone Duotone | desenho do Ateliê | desenho do Laboratório | desenho do Laboratório |

Outros atributos na raiz: `data-tema="claro|escuro"` (sem ele, segue o sistema), `data-contraste="alto"`, `data-fonte="leitura_facilitada|dislexia"`, `data-fonte-nivel="1..4"` e `data-baixo-estimulo="true"`. Eles só trocam variáveis; o componente não precisa saber deles, exceto no caso da seção 6 (alto contraste).

**Como escrever CSS por modo (CSS Modules):** `:global([data-modo="atelie"]) .minhaClasse { … }`. O seletor precisa terminar numa classe local; um seletor só com `:global(...)` quebra no Next.

---

## 3. Tokens (variáveis CSS)

### Cores semânticas — `--cor-*`

| Variável | Uso |
| --- | --- |
| `--cor-fundo` | Fundo da página |
| `--cor-superficie` | Cartão, campo, diálogo, aviso neutro |
| `--cor-superficie-2` | Botão Neutro, selo neutro, campo desabilitado |
| `--cor-texto` | Texto principal; texto dos botões Suave, Fantasma e Neutro |
| `--cor-texto-suave` | Texto secundário, dica, placeholder, contorno de caixa e opção desmarcadas |
| `--cor-borda` | Bordas de campo, contêiner, Fantasma e separadores |
| `--cor-marca` | Botão primário, borda do Suave, foco do campo, segmento escolhido, caixa marcada |
| `--cor-sobre-marca` | Texto e ✓ sobre a marca |
| `--cor-marca-suave` | Fundo do Suave, selo "Em andamento", aviso de informação, círculo de ícone dos pais |
| `--cor-marca-profunda` | Só o degrau do botão (via `--sombra-degrau-botao`). **Nunca como cor de texto:** no escuro não tem contraste |
| `--cor-feito` / `--cor-feito-suave` | Status Feito, carimbos Aprovado e Concluído, aviso de sucesso |
| `--cor-aguardando` / `--cor-aguardando-suave` | Aguardando confirmação, contorno do carimbo Enviado |
| `--cor-ajuda` / `--cor-ajuda-suave` | Pediu ajuda, Em revisão, aviso de ajuda, motivos do "Pedir ajuda" |
| `--cor-peca` / `--cor-peca-suave` | Peças ("+1 peça"), sobrelinha ("NOVA PATENTE!"), aviso "Enviado" da criança |
| `--cor-erro` / `--cor-erro-suave` | Erro de campo e aviso de erro. **Não usar na área da criança:** lá o erro é sem vermelho (o robô ajuda) |
| `--cor-trilho` | Esqueleto, trilho de progresso, do deslizante e do giro |
| `--cor-icone-traco` / `--cor-icone-preenchimento` / `--cor-icone-destaque` | Cores dos ícones Duotone |
| `--cor-foco` | Anel de foco |
| `--habilidade-{estudos,organizacao,autocuidado,casa}-{forte,suave}` | Suave: fundo da etiqueta. Forte: traço e ilustração, **nunca texto** |

Regra de par: texto `X` sobre fundo `X-suave` (feito, aguardando, ajuda, peça, erro). A exceção é a marca: sobre `--cor-marca-suave`, o texto é `--cor-texto`.

### Espaço, tamanho e efeitos

| Variável | Valor (nível A) |
| --- | --- |
| `--espaco-1, 2, 3, 4, 5, 6, 8, 10, 12` | 4, 8, 12, 16, 20, 24, 32, 40, 48 px (crescem na leitura facilitada e na dislexia) |
| `--raio-cartao`, `--raio-cartao-tarefa`, `--raio-item`, `--raio-botao`, `--raio-botao-grande`, `--raio-selo` | Por modo (seção 2) |
| `--raio-pilula` | 999 px |
| `--alvo-minimo` | 48 px |
| `--alvo-toque` | Altura do botão principal da área (64 px no Ateliê, 48 px nas outras) |
| `--botao-mini`, `--botao-padrao`, `--botao-grande` | 38, 48, 64 px |
| `--foco-largura`, `--foco-afastamento` | 3 px, 3 px |
| `--sombra-cartao`, `--sombra-cartao-tarefa`, `--sombra-vidro`, `--sombra-degrau-botao`, `--sombra-botao-ajuda`, `--sombra-item-linha-do-tempo`, `--sombra-brilho-check` | Sombras do Figma |
| `--transicao` | 200 ms; vira 0 ms com movimento reduzido ou baixo estímulo |
| `--fonte-titulo`, `--fonte-corpo` | Por modo e por fonte de leitura |

Medidas que não têm token (ex.: 6 px, 10 px, 14 px) se escrevem a partir da escala: `calc(var(--espaco-2) + 2px)`. Tamanho de fonte em `rem` (13 px = `0.8125rem`), para crescer com o nível de fonte. Texto mínimo de 13 px.

---

## 4. Tipografia dos componentes

| Papel | Tamanho / altura de linha | Peso |
| --- | --- | --- |
| Título de diálogo e estado | Ateliê 28/32 · Laboratório 26/30 (diálogo) ou 20/24 (estado) · Pais 20/24 | 800 · 700 · 700 |
| Texto de diálogo e estado | 16/24, `--cor-texto-suave` | 400 |
| Sobrelinha | 12/16, maiúsculas, espaçamento 0,1 em, `--cor-peca` | 700 |
| Botão Mini / Padrão / Grande | Ateliê 15 / 17 / 22 · Laboratório e Pais 14 / 16 / 20 | seção 2 |
| Rótulo de campo | 14/21 | 600 |
| Rótulo de preferência (alternador, deslizante) | 16/24 | 600 |
| Valor do campo | 16/24 | 400 |
| Dica, descrição e erro | 13/18 | 400 |
| Selo de status | 13/18 | seção 2 |
| Etiqueta de habilidade | 14/19 | seção 2 |
| Carimbo | Ateliê 18/22 Baloo 2, espaçamento 0,14 em · Laboratório 13/16 Space Grotesk, 0,16 em; maiúsculas | 800 · 700 |
| Mensagem de aviso | 16/24 | 600 (700 no Ateliê) |

---

## 5. Componentes (`@taskbot/ui`)

Cada item diz: anatomia e medidas do Figma, estados, API e regras de uso.

### Botão — `Botao`
- `estilo`: **Primário** (fundo marca, texto sobre marca; degrau só no Ateliê) · **Suave** (fundo marca suave, borda 2 px marca, texto) · **Fantasma** (transparente, borda 2 px `--cor-borda`, texto) · **Neutro** (fundo superfície 2, sem borda, texto; ganha borda no alto contraste).
- `tamanho`: Mini 38 px (padding 4/12) · Padrão 48 px (10/18) · Grande 64 px (10/26, raio grande). Espaço entre ícone e texto: 8 px.
- `icone`: opcional, 24 px (28 px no Grande), antes do texto. Use `<Icone nome="…" />`.
- Estados: hover (seção 6; não está no Figma) · foco (anel por fora, afastado 3 px) · desabilitado (45%, sem sombra, **com o motivo por perto** via `aria-describedby`) · carregando (`carregando`: giro no lugar do ícone, mesmo tamanho, verbo no gerúndio, mantém o foco e ignora cliques).
- Uso: um único Primário por área. Ação secundária em diálogos: Fantasma.

### Selo de status — `SeloStatus`, `SeloPeca`
- Pílula (raio do selo), padding 3/10, sem borda. Símbolo + texto.
- `feita` ✓ Feito (feito) · `aguardando` ⏳ Aguardando confirmação (aguardando) · `a_fazer` A fazer (neutro, sem símbolo) · `em_andamento` ▶ Em andamento (marca suave + texto) · `pausada` ⏸ Pausada (neutro) · `pausada_ajuda` ⏸ Pausada · pediu ajuda (ajuda) · `em_revisao` ↺ Em revisão (ajuda) · `adiada` → Adiada · `cancelada` × Cancelada · `nao_realizada` ○ Não realizada (neutros, só para os responsáveis). `texto` troca o rótulo ("Adiada para sex").
- `SeloPeca`: "+1 peça" em peça suave + peça.
- Neutro = `--cor-superficie-2` + `--cor-texto-suave`.

### Etiqueta de habilidade — `EtiquetaHabilidade`
- 36 px de altura, padding 4/14/4/5, ícone de 28 px, espaço de 7 px. Fundo `--habilidade-*-suave`, texto `--cor-texto`.
- Estudos (livro) · Organização (calendário) · Autocuidado (escova de dentes) · **Ajudar em casa** (louça).

### Carimbo — `Carimbo`
- Fundo superfície, contorno sólido (4 px no Ateliê, 3 px nos outros), raio 14 px (Ateliê) ou 8 px, padding 1/12 (Ateliê) ou 1/8. **Sem rotação.**
- Aprovado e Concluído: contorno e texto `--cor-feito`. Enviado: contorno `--cor-aguardando`, texto `--cor-texto`.
- Animação "cai e assenta" (scale 1,6 → 1, 380 ms no Ateliê, 300 ms nos outros), parada no baixo estímulo.

### Barra de etapas — `BarraDeEtapas`
- `feitas` e `total`. Uma pílula por etapa, espaço de 6 px, altura 16 px (Ateliê) ou 8 px. Feitas cheias em `--habilidade-estudos-forte`; a atual no trilho com contorno de 2,5 px da mesma cor e um pouco mais larga; as próximas no trilho.
- Sem texto visível: o "Passo 3 de 5" fica na tela. A barra tem `aria-label` com o passo.

### Campos — `CampoTexto`, `Selecao`, `AreaDeTexto`
- Coluna com espaço de 6 px: rótulo (sempre visível; placeholder não substitui) → caixa → mensagem.
- Caixa: altura mínima 48 px, padding 12/14, borda 1,5 px `--cor-borda`, raio 8 px, fundo superfície.
- Estados: foco (borda 2 px marca + anel ciano colado) · preenchido · erro (borda 2 px `--cor-erro`; mensagem em `--cor-erro` com um círculo de 14 px; o erro **substitui** a dica; `aria-invalid`) · desabilitado (só a caixa: fundo superfície 2 e 60%; rótulo e motivo continuam legíveis).
- Seleção: `<select>` nativo com a seta ▾ em `--cor-texto-suave`. Área de texto: altura mínima de 130 px.
- `dica` serve também para o motivo do desabilitado. Mensagem ligada por `aria-describedby`.

### Caixa de seleção e opção — `CaixaDeSelecao`, `Opcao`
- Linha inteira clicável, altura mínima de 48 px, espaço de 10 px. Marcador de 22 px, contorno 2 px `--cor-texto-suave`, raio 5 px (caixa) ou círculo (opção).
- Marcada: caixa cheia de marca com ✓ branco; opção com contorno marca e ponto de 10 px.
- Desabilitada: linha inteira a 45%. Opções do mesmo grupo: mesmo `name`, dentro de `<fieldset>` com `<legend>`.

### Alternador segmentado — `AlternadorSegmentado`
- Grupo de rádio (2 a 4 opções) com `legenda` (16 px) e `descricao`. Segmentos do tamanho do texto, padding 8/14, separados por linha `--cor-borda`, borda externa de 1 px e raio de 10 px. Escolhido: fundo marca, texto sobre marca. Setas trocam a opção.

### Controle deslizante — `ControleDeslizante`
- `<input type="range">`: trilho de 6 px (`--cor-trilho`), parte cheia em marca, pegador de 22 px branco com contorno de 3 px marca. Valor ao lado (16/600), também em `aria-valuetext`.

### Diálogo — `Dialogo`
- `<dialog>` modal. Props: `titulo`, `sobrelinha`, `ilustracao` (mascote), `children` (texto), `acoes`.
- Largura: 440 px (pais), 460 px (Laboratório), 480 px (Ateliê). Espaço de 12 px entre os blocos. Fundo escurecido a 40%.
- Ações: pais = secundária e depois a principal, alinhadas à direita · Ateliê = principal primeiro, centralizadas · Laboratório = principal primeiro, à esquerda. No celular (< 768 px), empilhadas com a principal em cima.
- Tipos do Figma: Confirmação (pais), Pedir ajuda (Ateliê, mascote "pediu ajuda" + motivos em `--cor-ajuda-suave`), Celebração (Ateliê, sobrelinha + mascote "comemora com faíscas"), Manual desbloqueado (Laboratório, sobrelinha + mascote "feliz com ✓ aceso").

### Aviso (toast) — `Aviso`, `AreaDeAvisos`
- 420 px, padding 12/16, espaço de 12 px, raio 14 px, borda 1 px `--cor-borda`, `--sombra-botao-ajuda`. Ícone de 32 px → mensagem → ação opcional (Fantasma Mini) → ✕ em `--cor-texto-suave`.
- Fundo por tipo: sucesso (feito suave, ícone check) · informação (marca suave, sino) · enviado (peça suave, peça) · ajuda (ajuda suave, mão) · erro (erro suave, borda 1,5 px e texto `--cor-erro`, dúvida).
- `role="status"`. Some em 5 s e pausa com mouse ou foco; o de erro só sai quando alguém fecha. Na web, fica no canto inferior (`AreaDeAvisos`); no app, acima das abas.

### Estado da tela — `EstadoDaTela`
- Cartão centralizado de até 400 px, espaço de 10 px: ilustração → título → texto → ação.
- Criança: `ilustracao={<Mascote … />}` (120 px no Ateliê, 90 px no Laboratório). Pais: sem `ilustracao`, aparece o ícone de 44 px em círculo de 72 px (`--cor-marca-suave`; `--cor-erro-suave` no erro).
- Tipos: vazio (ação primária) · sem itens · erro ao carregar ("Tentar de novo" em Fantasma) · sem conexão (criança: "Pode continuar a tarefa").

### Carregando — `Esqueleto`, `Indicador`
- Esqueleto com a forma do conteúdo, em `--cor-trilho`, brilho lento (parado no baixo estímulo). Variantes: lista (contêiner dos pais, linhas de 60 px com quadrado de 36 px) e cartão de tarefa (Ateliê).
- Depois de 1 s aparece o `Indicador`: pílula com giro de 24 px (arco marca sobre trilho, 1 volta a cada 0,9 s) e "Carregando…" (16/600, texto suave).

### Ícones e mascote — `Icone`, `Mascote`
- `Icone nome tamanho`: Duotone, viewBox 64. Dois desenhos por ícone (Ateliê; Laboratório/pais), escolhidos pelo `data-modo`. Decorativo (`aria-hidden`): o texto ao lado dá o sentido. Disponíveis: check, sino, peca, ajuda, duvida, ferramentas, dificil, caixaDeFerramentas, conversa, livro, calendario, escovaDeDentes, louca.
- `Mascote expressao tamanho descricao`: feliz, incentivo, foco, pediuAjuda, esperando, comemora, felizComCheck, comemoraComFaiscas. Tem texto alternativo padrão; troque com `descricao` quando a tela tiver mais contexto.
- Ícone novo: exporte do Figma (página Ícones Duotone, as duas variantes) e acrescente em `packages/ui/src/ilustracoes.ts`, trocando as cores pelas variáveis (`#272343` → `--cor-icone-traco`, branco → `--cor-icone-preenchimento`, `#F7A8CC` → `--cor-icone-destaque`, `#E4DDFB` → `--cor-marca-suave`, `#FAD4E6` → `--cor-peca-suave`, `#C9F1F1` e `#FFE5C2` → suaves de organização e casa), em `style`, não em atributo.

---

## 6. Padrões de estado

| Estado | Regra |
| --- | --- |
| Foco | Seção 1, item 3. Nunca `outline: none` sem substituto |
| Desabilitado | Botão 45% e sem sombra; caixa de campo 60%; caixa e opção 45%. O motivo fica por perto e legível |
| Erro | Ícone + texto + borda. Pais: `--cor-erro`. Criança: sem vermelho, o robô ajuda |
| Carregando | Esqueleto com a forma do conteúdo; indicador depois de 1 s; botão com giro e gerúndio |
| Vazio | Diz o que aconteceu e o próximo passo; uma ação |
| Alto contraste | Superfícies viram fundo: o que dependia só de fundo para ter contorno (Neutro) ganha `--cor-borda` com `:global([data-contraste="alto"])` |
| Hover | O Figma não define. No botão: 12% de `--cor-texto` sobre o fundo do estilo (`color-mix`), com `transition: background-color var(--transicao)`, só em `@media (hover: hover)`. Escurece no claro e clareia no escuro, então o contraste só melhora. Não crie outros hovers sem o design |

---

## 7. Movimento e som

- Transições só de cor e borda, com `var(--transicao)`.
- Animações nomeadas em `animations` (tokens): carimbo, brilho do check, peça encaixando etc. No Laboratório, só brilho, carimbo e transições.
- Sempre com a saída para `prefers-reduced-motion` e `[data-baixo-estimulo="true"]`.
- Nenhum som de erro ou punição; todo som tem equivalente visual.

---

## 8. Como criar um componente novo

1. Ache o componente no Figma e leia as medidas (dá para usar a API REST com um token pessoal só de leitura: `GET /v1/files/HeYcknIKfnxDnOjRUPcXB0/nodes?ids=<id>`). Anote variantes, estados e o texto de regras ao lado.
2. Crie `packages/ui/src/<nome>.tsx` e `<nome>.module.css`. Exporte em `index.ts`. Props e nomes em português, como os demais.
3. CSS: só variáveis da seção 3; `box-sizing: border-box` em quem tem padding e largura; modo com `:global([data-modo="…"]) .classe`; foco, desabilitado e movimento pelas regras acima. Comentário no topo do CSS com a página do Figma.
4. Hooks do React (`useState`, `useEffect`) pedem `"use client"` no topo do arquivo.
5. História em `apps/storybook/src/componentes/<nome>.stories.tsx`, com `tags: ["autodocs"]`, uma história por variante e estado, usando os **textos do Figma** e `globals: { modo: "…" }` quando o Figma desenha o componente num modo só.
6. Valide antes do PR:
   - comparação lado a lado com a imagem exportada do Figma;
   - axe sem violação séria nos 3 modos, claro e escuro, contraste padrão e alto;
   - teclado (Tab, Enter, Espaço, setas, Esc);
   - celular (390 px) e desktop;
   - `pnpm lint`, `pnpm deps:check`, `pnpm test`, `pnpm turbo run typecheck --force` e os builds.

---

## 9. Divergências conhecidas no Figma e decisões

| Ponto | Figma | Decisão |
| --- | --- | --- |
| Raio do diálogo, estado e esqueleto | 28 px (Ateliê) e 16 px (Laboratório e pais) | Tokens de cartão: 26 px e 14 px |
| Cor de erro | `#B42318` e `#FDECEA` só nos componentes, sem variável | Tokens `erro` e `erroSuave`. No escuro, proposta própria (`#FF9C8F` e `#3F1D1A`) até o Figma definir |
| Texto do botão primário | Preto no conjunto "Botão", branco em "Botão · estados" e nas telas | `--cor-sobre-marca` |
| Texto do carimbo Enviado | Preto puro | `--cor-texto` |
| Campo, carimbo do Ateliê e alternador | Raios de 8, 14 e 10 px sem token | Valor fixo com comentário no CSS |
| Alvo de caixa e opção | "44 px na linha inteira" | 48 px, o mínimo do projeto |
| Símbolos ⏸ e ▶ do selo | Aparecem como emoji no Figma | Forçados como texto (`︎`), na cor do selo |
| Ícone dos botões | Sempre o desenho do Ateliê | Slot livre: a tela escolhe |
| Hover do botão | Não existe | 12% de `--cor-texto` sobre o fundo, com transição (seção 6). Validar com o design |

---

## 10. Componentes nativos (`@taskbot/ui-native`)

Mesmos nomes, props e textos de `@taskbot/ui` (seção 5). Aqui fica só o que muda no React Native.

- **Preferências:** `ProvedorDePreferencias valor={{ modo, tema, contraste, fonte, nivelFonte, baixoEstimulo }}` faz o papel dos atributos `data-*` do `<html>`. No app, `PreferenciasDaCrianca` (`apps/mobile/src/infra`) lê o perfil da criança; a área dos pais usa `PREFERENCIAS_PADRAO`. `useTokens()` devolve as cores resolvidas (`resolveColors`) e `usePreferencias()` o resto, inclusive `esquema` (claro ou escuro, já resolvido) e `animar`.
- **Cores e medidas:** dos tokens em TypeScript (`useTokens()`, `spacing`, `radius`, `shadowToCss`), nunca literais. É a mesma regra das variáveis CSS.
- **Texto:** sempre `<Texto papel="…">`, com os papéis de `typeScale`. Tamanho = token × nível (A a A+++) × escala do sistema (`allowFontScaling`, sem `maxFontSizeMultiplier`). Nenhum texto tem altura fixa e toda tela rola.
- **Fontes:** no Android, `fontWeight` não escolhe o arquivo, então cada peso tem um nome (`Nunito_800ExtraBold`), registrado com `expo-font` em `apps/mobile/src/shared/fontes.ts`. `estiloDaFonte(familia, peso)` escolhe o nome. Na web (Storybook), `fontes.web.ts` devolve a família e o peso servidos pelo `@fontsource`. A OpenDyslexic vem dos OTF oficiais em `apps/mobile/assets/fonts` (licença SIL OFL).
- **Acessibilidade:** `accessibilityRole` em todo componente interativo; `accessibilityState` com `disabled` e `busy` (botão, teclas) e `checked` (alternador, que é um `radiogroup`); `accessibilityLabel` quando o texto visível não basta (tecla ⌫ = "Apagar", etapas = "Passo X de Y"); `accessibilityLiveRegion` nas mensagens que mudam (PIN, aviso, carregando, erro da tela); `hitSlop` até 48 dp no Mini. O anel de foco usa `outline*` quando o componente recebe foco (teclado físico e web).
- **O que muda em relação à web:**
  - `Cartao` só existe no nativo: contêiner com a superfície, a borda, o raio e a sombra do modo.
  - `Dialogo` é um `Modal` transparente. O foco do leitor de tela vai para o título, e o botão Voltar do Android fecha.
  - `Aviso` não se fecha sozinho com o leitor de tela ligado, nem quando é erro.
  - Movimento (`Animated`) para com baixo estímulo ou com "Remover animações" do sistema (`reduceMotionChanged`).
  - Ícones, mascote e `Logo` usam os mesmos SVG de `@taskbot/ui/ilustracoes`; `svgComCores` troca as variáveis pelas cores do tema.
  - `CampoTexto` é um `TextInput` com rótulo, dica e erro (sem `Moldura`): o rótulo vira `accessibilityLabel` e a dica ou o erro, `accessibilityHint`.
- **Vitrine:** histórias em `apps/storybook/src/nativos/`, seção **Nativos**. O decorador `comPreferencias` liga os globals de modo, tema, contraste e fonte ao provedor.
- **Validar no aparelho**, além da seção 8: TalkBack (nome, papel e estado), fonte do sistema no máximo com o nível A+++ e os acentos na OpenDyslexic.
