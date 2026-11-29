# S1-09 — Navegação, layouts e telas de entrada

| | |
| --- | --- |
| **Sprint** | [Sprint 1 — Núcleo](./README.md) |
| **Owner** | Dev 3 (Design System, app e acessibilidade) |
| **Duração** | 1.5 dia |
| **Prioridade** | P0 |
| **Branch** | `dev3-app/navegacao-web` |
| **Depende de** | S1-07, S1-08 |
| **Desbloqueia** | S2-05 a S2-08 |

## Contexto

O layout `(pais)` é uma lista de 2 links. O [Mapa de navegação](../../telas.md#navegação) do Figma define:

- o contêiner de cada plataforma: barra lateral no desktop, barra compacta no tablet e cabeçalho com abas inferiores no web mobile;
- os destinos de cada área, com os contadores;
- o fluxo das telas de acesso.

## Implementação

1. Componentes **Barra lateral**, **Barra lateral compacta**, **Item de menu** (padrão, ativo, com contador), **Barra de abas inferior** e **Cabeçalho mobile** em `@taskbot/ui`, com histórias.
2. Layout `(pais)` responsivo, com os pontos de quebra do mapa:
   - **≥ 1200 px:** barra lateral de 16 rem;
   - **768–1199 px:** barra compacta de 88 px;
   - **< 768 px:** cabeçalho e abas.

   Itens, na ordem do Figma: Painel da semana, Fila de confirmação, Trocas e extrato, Tarefas, Recompensas, Agenda escolar, Família, Alertas e Preferências. Fila, Trocas e Alertas têm contador. No web mobile, as abas são Painel, Fila, Tarefas, Família e Mais.
3. Telas de entrada do Figma (linha "Acesso"):
   - Entrar. O link "Esqueci minha senha" fica escondido: a recuperação de senha é P2, porque precisa de SMTP próprio (o padrão do Supabase gratuito tem limite baixo);
   - Criar conta e Criar família, em etapas (Conta → Família → Pronto). Neste sprint, a etapa Família cria só a família; crianças, PIN e convite entram com os casos de uso do S2-08.

   Aceitar convite (rota `/convite/<codigo>`) não tem tela própria: usa o Criar conta com o convite preenchido.
4. Fundo de protoboard na área dos pais (some em alto contraste e baixo estímulo).
5. Link "Pular para o conteúdo", `aria-current` no item ativo, títulos de página únicos.

## Validação

- [ ] Navegação completa só com teclado, com foco visível, nos 3 tamanhos de tela
- [ ] Zoom de 200% e nível A+++ sem perder conteúdo nem função
- [ ] Lighthouse Acessibilidade ≥ 95 nas telas de entrada

## Cuidados

- As descrições das páginas de telas do Figma ainda falam em 1024 e 600 px. Valem os pontos de quebra do Mapa de navegação.
