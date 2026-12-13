# Alocação do time — 3 devs

**Estratégia:** 3 tracks paralelos por responsabilidade. Cada dev é dono de uma vertical nas 5 sprints, o que reduz troca de contexto e sobreposição.

> Voltar para o [PLANO.md](./PLANO.md)

---

## Tracks

| Handle | Track | Foco | Habilidades |
| --- | --- | --- | --- |
| **Dev 1 — `dev1-dados`** | **Dados, segurança e plataforma** | Supabase (migrações, RLS por papel, RPCs atômicas, acesso da criança, Realtime), adaptador, testes de integração e esqueleto do E2E, CI/CD, dados de demonstração, segurança e LGPD, telas do responsável no app e loja | Postgres e SQL, Supabase, Vitest, GitHub Actions, Expo |
| **Dev 2 — `dev2-web`** | **Domínio e área dos pais (web)** | Casos de uso e regras (tarefas, ocorrências, execução, escolhas, gamificação), sessão web, painel, tarefas, família, agenda, recompensas, alertas, preferências, área da criança na web, E2E e documentos de regras | TypeScript, Next.js 16 (Server Components e Actions), Playwright |
| **Dev 3 — `dev3-app`** | **Design System, app da criança e acessibilidade** | Tokens, Storybook e módulos dos apps, componentes web e nativos, fila da web, Meu dia, tarefa guiada, foco, escolhas, oficina, preferências aplicadas, auditoria de acessibilidade | React, React Native e Expo, CSS, Storybook, WCAG, TalkBack e NVDA |

**Princípios:**

1. **Cada dev tem 1 track principal** e pega tarefa de outro track quando ficar sem dependência.
2. **Contrato primeiro:** no D6, o Dev 2 publica as entidades e portas novas (só tipos) e o Dev 1 o esboço do schema. Os dois revisam juntos antes de implementar.
3. **Dependências marcadas** (`⬅ depende de`) em cada tabela, para sequenciar.
4. **Componente antes de tela:** o Dev 3 entrega os componentes um sprint antes das telas que os usam (S1-08 no Sprint 0, S2-09 no Sprint 1).
5. **Pares nas fronteiras:** RPC ↔ porta (Dev 1 + Dev 2), componente ↔ tela web (Dev 3 + Dev 2), sessão da criança ↔ app (Dev 1 + Dev 3).
6. **Demonstração contínua:** a partir do Sprint 2, todo gate mostra a jornada web → mobile → web com dados reais.
7. **Feriados:** nenhuma task P0 planejada para 24–25/12 e 31/12–01/01.

**Capacidade:** 3 devs × dias do sprint, descontando feriados. A alocação fica entre 55% e 75%; a folga absorve revisão, pareamento e imprevistos.

---

## Sprint 0 — Fundação

**5 dias · 30/11 → 04/12**

| # | Tarefa | Owner | Dias | Prio | Depende de |
| --- | --- | --- | --- | --- | --- |
| 01 | Board, fluxo de Git e templates | Dev 1 | 0.5 | P0 | — |
| 02 | Supabase gratuito e ambiente local | Dev 1 | 1 | P0 | — |
| 03 | ADR-001 · Regras de tarefas | Dev 2 | 1.5 | P0 | — |
| 04 | ADR-002 · Gamificação | Dev 2 | 1 | P0 | 03 (rascunho) |
| 05 | ADR-003 e ADR-004 · Acesso da criança, permissões e consistência | Dev 1 | 1 | P0 | 06 (Spike A) |
| 06 | Spikes de risco (um por dev) | Todos | 0.5 cada | P0 | — |
| 07 | Módulos por funcionalidade e regra de dependência na CI | Dev 3 | 0.5 | P0 | — |
| S1-08 | Componentes web base (`@taskbot/ui`), adiantada do Sprint 1 | Dev 3 | 2.5 | P0 | — |
| — | **Gate** | Todos | 0.5 cada | P0 | tudo acima |

**Alocado:** Dev 1 ~3.5 · Dev 2 ~3.5 · Dev 3 ~4, de 15 dev-days. As tasks feitas em 28/11 (tokens, Storybook e inventário de telas) saíram do plano. Com os dias que ficaram livres, o Dev 3 adianta o S1-08, que só depende do Storybook.
**Dep crítica:** os ADRs 001 a 004 definem o schema do Sprint 1 e precisam estar aprovados até o D5. O acesso da criança já foi decidido (28/11); o Spike A valida a decisão no D2–D3, e um eventual plano B entra no ADR-003 sem atrasar o Sprint 1.

---

## Sprint 1 — Núcleo

**9 dias · 05/12 → 13/12**

| # | Tarefa | Owner | Dias | Prio | Depende de |
| --- | --- | --- | --- | --- | --- |
| 01 | Migração v2 do banco | Dev 1 | 2 | P0 | S0-03, S0-04, S0-05 |
| 02 | RLS por papel, acesso da criança e RPCs atômicas | Dev 1 | 2.5 | P0 | 01 |
| 03 | Adaptador Supabase v2 | Dev 1 | 1.5 | P0 | 02, 04 (portas) |
| 04 | Domínio: tarefas, recorrência e ocorrências | Dev 2 | 2 | P0 | S0-03 |
| 05 | Domínio: execução guiada e "Eu escolho" | Dev 2 | 1.5 | P0 | 04 |
| 06 | Domínio: gamificação, extrato e trocas | Dev 2 | 1.5 | P0 | S0-04 |
| 07 | Web: sessão e autenticação dos responsáveis | Dev 2 | 1 | P0 | S0-02, S0-06 (Spike B) |
| 08 | Componentes web base (`@taskbot/ui`): adiantada para o Sprint 0 | Dev 3 | — | P0 | — |
| 09 | Navegação, layouts e telas de entrada | Dev 3 | 1.5 | P0 | 07, 08 |
| 10 | Componentes nativos base, formulários e feedback, fontes no app | Dev 3 | 2 | P0 | S0-06 (Spike C) |
| S2-09 | Componentes de rotina (web e nativo), adiantada do Sprint 2 | Dev 3 | 1.5 | P0 | 08, 10 |
| — | Testes + smoke + gate | Todos | 0.5 cada | P0 | impl |

**Alocado:** Dev 1 ~6.5 · Dev 2 ~6.5 · Dev 3 ~5.5, de 27 dev-days.
**Deps críticas:** o adaptador (03) espera as portas novas do domínio (04 a 06). Mitigação: no D6 o Dev 2 abre um PR só com tipos e portas; o Dev 1 implementa as RPCs contra esse contrato. A tela de login (09) espera a sessão (07, ~D8); até lá o Dev 3 faz os nativos (10) e, no fim do sprint, os componentes de rotina (S2-09).

---

## Sprint 2 — Rotina e confirmação

**9 dias · 14/12 → 22/12**

| # | Tarefa | Owner | Dias | Prio | Depende de |
| --- | --- | --- | --- | --- | --- |
| 01 | Testes de integração com Supabase local | Dev 1 | 1.5 | P0 | S1-03 |
| 02 | Alertas persistidos e tempo real | Dev 1 | 1 | P0 | S1-02 |
| 03 | App: acesso do responsável, perfis e PIN | Dev 1 | 1.5 | P0 | S1-02, S1-10 |
| 04 | App: alertas e fila do responsável | Dev 1 | 1.5 | P0 | 02, 03 |
| 05 | Web: Painel da semana | Dev 2 | 1.5 | P0 | S1-09, 09 |
| 06 | Web: Fila de confirmação | Dev 3 | 1 | P0 | S1-03, 09 |
| 07 | Web: Tarefas (rotina combinada), com "Só hoje" | Dev 2 | 2.5 | P0 (0.5 P1) | S1-04, S1-08 |
| 08 | Web: Família e agenda escolar | Dev 2 | 1.5 | P0 | S1-07, S1-08 |
| 09 | Componentes de rotina (web e nativo): adiantada para o Sprint 1 | Dev 3 | — | P0 | — |
| 10 | App: Meu dia | Dev 3 | 1.5 | P0 | 03, 09 |
| 11 | App: tarefa guiada, temporizador, foco e ajuda, com envio depois sem internet | Dev 3 | 2.5 | P0 (0.5 P1) | S1-05, 10 |
| 12 | App: Eu escolho | Dev 3 | 0.5 | P0 | S1-05, 10 |
| 13 | E2E: esqueleto na CI | Dev 1 | 0.5 | P0 | S1-07, 01 |
| — | Testes + demonstração web → mobile → web + gate | Todos | 0.5 cada | P0 | impl |

**Alocado:** Dev 1 ~6.5 · Dev 2 ~6 (0.5 P1) · Dev 3 ~6 (0.5 P1), de 27 dev-days. Se o sprint atrasar, as partes P1 do 07 ("Só hoje") e do 11 (offline) são as primeiras a sair. A fila da web (06) passou para o Dev 3, que já faz a Linha de aprovação no S2-09; com isso, o Dev 2 sai de ~7 para ~6.
**Deps críticas:** o Meu dia (10) precisa do acesso da criança (03) para rodar com dados reais. Mitigação: o Dev 3 começa em modo demonstração e troca o container quando o 03 estiver mergeado (~D17). Os componentes de rotina (09) chegam prontos do Sprint 1, então painel, fila e Meu dia começam no D15.

---

## Sprint 3 — Gamificação e preferências

**9 dias · 23/12 → 31/12 · feriados: 24/12 à tarde, 25/12 e 31/12 à tarde**

| # | Tarefa | Owner | Dias | Prio | Depende de |
| --- | --- | --- | --- | --- | --- |
| 00 | Migração do Supabase hospedado | Dev 1 | 0.5 | P0 | S2-08 e migrações na `main` |
| 01 | Dados de demonstração e conta do avaliador | Dev 1 | 1 | P0 | 00, S2-08 |
| 02 | Entrega contínua: web na Vercel, APK e keep-alive | Dev 1 | 1.5 | P0 | 00, S1-07 |
| 03 | Revisão de segurança e LGPD | Dev 1 | 1 | P0 | S2-01 |
| 04 | App: Loja de trocas | Dev 1 | 1 | P0 | S1-06, S2-03 |
| 05 | Web: Recompensas, trocas e acompanhamento | Dev 2 | 1.5 | P0 | S1-06 |
| 06 | Web: Alertas e "Quem fez o quê" | Dev 2 | 1 | P0 | S2-02 |
| 07 | Web: Preferências com prévia ao vivo | Dev 2 | 1 | P0 | S1-08 |
| 08 | Web: área da criança mínima | Dev 2 | 1 | P0 | S1-05 |
| 09 | App: Oficina, conquistas e mascote | Dev 3 | 2 | P0 | S1-06, S2-09 |
| 10 | App: preferências aplicadas, sons e baixo estímulo | Dev 3 | 1.5 | P0 | S1-10 |
| 11 | Storybook: componentes nativos e estados | Dev 3 | 0.5 | P1 | S0-06 (Spike C), S2-09 |
| — | **Congelamento de funcionalidades** + gate | Todos | 0.5 cada | P0 | tudo |

**Alocado:** Dev 1 ~5.5 · Dev 2 ~5 · Dev 3 ~4.5, de ~20 dev-days efetivos.
**Deps críticas:** a conta do avaliador (01) e o primeiro deploy (02) só funcionam com o banco hospedado migrado (00). O APK (02) precisa das variáveis do Supabase de demonstração (01). A loja (04) e a oficina (09) usam as regras do S1-06. A área da criança na web (08) passou a P0 porque o E2E depende dela. A task P1 (11) só começa com as P0 do Dev 3 mergeadas até o D29.

---

## Sprint 4 — Qualidade e entrega

**8 dias · 01/01 → 08/01 · feriado: 01/01**

| # | Tarefa | Owner | Dias | Prio | Depende de |
| --- | --- | --- | --- | --- | --- |
| 01 | E2E com Playwright | Dev 2 | 1 | P0 | S2-13, S3-08 |
| 02 | Auditoria de acessibilidade e evidências | Dev 3 | 2 | P0 | S3-07, S3-10 |
| 03 | CI final e release automatizada | Dev 1 | 0.5 | P0 | 01 |
| 04 | Documentação técnica e README final | Dev 1 | 2 | P0 | S3-03 |
| 05 | Documentação de produto, regras e gamificação | Dev 2 | 1 | P0 | S0-03, S0-04 |
| 06 | Correções da auditoria | Dev 2 + Dev 3 | 1 cada | P0 | 02 |
| 07 | Storybook final | Dev 3 | 0.5 | P1 | S3-11 |
| 08 | Vídeo de apresentação (até 15 min) | Todos | 1 cada | P0 | tudo |
| 09 | Release v1.0.0 e entrega na FIAP | Todos | 0.5 cada | P0 | tudo |

**Alocado:** Dev 1 ~4 · Dev 2 ~4.5 · Dev 3 ~5, de ~21 dev-days efetivos. O esqueleto do E2E (S2-13) encurta o 01 e o 03. Sobram de 2 a 3 dias de folga por dev para o prazo de 08/01.

---

## Resumo de esforço por dev

| Dev | S0 | S1 | S2 | S3 | S4 | Total (dev-days) |
| --- | --- | --- | --- | --- | --- | --- |
| **Dev 1 — Dados, segurança e plataforma** | 3.5 | 6.5 | 6.5 | 5.5 | 4 | ~26 |
| **Dev 2 — Domínio e área dos pais** | 3.5 | 6.5 | 6 (0.5 P1) | 5 | 4.5 | ~25.5 |
| **Dev 3 — Design System, app e acessibilidade** | 4 | 5.5 | 6 (0.5 P1) | 4.5 (0.5 P1) | 5 (0.5 P1) | ~25 |

O Dev 1 concentra o esforço nos Sprints 1 e 2 (banco, integração e app do responsável) e o Dev 2 nos Sprints 1 e 2 (domínio e telas dos pais). O Dev 3 adianta os componentes para os Sprints 0 e 1, o que libera o Sprint 2 para as telas do app e a fila da web.
