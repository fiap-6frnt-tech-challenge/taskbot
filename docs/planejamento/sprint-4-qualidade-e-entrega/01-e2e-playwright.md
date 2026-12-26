# S4-01 — E2E com Playwright

| | |
| --- | --- |
| **Sprint** | [Sprint 4 — Qualidade e entrega](./README.md) |
| **Owner** | Dev 2 (Domínio e área dos pais) |
| **Duração** | 1 dia |
| **Prioridade** | P0 |
| **Branch** | `dev2-web/e2e` |
| **Depende de** | S2-13, S3-08 |
| **Desbloqueia** | S4-03 |

## Contexto

O briefing pede pelo menos um fluxo principal automatizado: criar atividade, executar, confirmar quando exigido e verificar o resultado (p. 29).

## Implementação

1. Partir do esqueleto do S2-13: Playwright, `@axe-core/playwright` e o job `e2e` com Supabase local já rodam na CI.
2. **Jornada principal:**
   - responsável cria criança e tarefa com confirmação;
   - a criança executa a tarefa na área da criança da web (S3-08);
   - o responsável aprova "fez sozinho";
   - peças e evolução conferidas no painel e no extrato.
3. **Exceções:**
   - aprovação repetida (1 crédito);
   - troca com saldo insuficiente (sem débito);
   - criança não acessa a área dos pais;
   - tarefa não realizada no fim do dia (relógio controlado).
4. **Acessibilidade:** axe nas telas principais (entrar, painel, fila, tarefas, preferências), falhando com violação séria ou crítica.
5. Relatório HTML do Playwright como artefato da CI.

## Validação

- [x] Roda 3 vezes seguidas sem falha intermitente: 7 de 7 nas três rodadas de `pnpm test:e2e`, sem nova tentativa, com build e `next start` novos em cada uma (146 s, 139 s e 73 s na máquina, com o build)
- [ ] Menos de 5 minutos na CI: conferir no PR. Os testes levam cerca de 1 min com 2 workers. O S2-13 mediu de 2 a 4 min para o job inteiro, e quem manda é a subida do Supabase local

## Cuidados

- **Arquivos:**
  - `e2e/jornada.e2e.ts`: a jornada principal.
  - `e2e/excecoes.e2e.ts`: as quatro exceções.
  - `e2e/responsavel.e2e.ts`: o axe nas telas dos pais.
  - `e2e/crianca.e2e.ts`: o fluxo da criança só pelo teclado (S3-08).
  - Em `e2e/apoio.ts` ficam os três *fixtures*: `familia` (responsável sem criança), `responsavel` (com Lia e o PIN) e `relogio`.
- **Jornada principal, toda pela tela:**
  - o responsável cadastra Lia com o PIN em Família e cria a tarefa com "Responsável confirma";
  - entrega o aparelho, e Lia faz Começar e Terminei;
  - o responsável entra de novo, marca "Fez sozinho" e aprova;
  - o painel mostra "1 de 1 feita" e "1 de 1 vez por conta própria" em Organização;
  - o extrato mostra um lançamento de +3 e "Saldo 3 peças".

  A web não mostra os pontos de evolução. Os +25 pontos de `sozinho` ([gamificação, seção 5](../../gamificacao.md#5-pontos-de-evolução)) são conferidos pela API, na ocorrência.
- **Aprovação repetida:** a aba antiga aprova de novo a mesma tarefa:
  - ela foi aberta antes da primeira aprovação e está com o tempo real bloqueado (`routeWebSocket`);
  - com o mesmo responsável e a mesma autonomia, o banco devolve a ocorrência como está;
  - o extrato continua com um lançamento só.

  Clicar nas duas abas ao mesmo tempo dependeria de o tempo real não tirar a linha antes do segundo clique.
- **Troca sem saldo:**
  - a Loja só existe no app, então o pedido vai pela API, com a sessão da criança (anônima e vinculada pelo PIN) e a mesma RPC `request_redemption`;
  - a resposta é `saldo_insuficiente`;
  - a web confere que não há pedido, que o saldo continua 3 e que nada saiu do extrato.
- **Criança na área dos pais:**
  - com a sessão da criança, todas as rotas de `ROTAS_DO_RESPONSAVEL` mandam para `/entrar`, exceto `/criar-familia`, que não é testada;
  - Meu dia continua aberto.
- **Relógio controlado:**
  - **Por que não `page.clock`:** o "hoje" vem do `Clock` do domínio, no servidor da web, e não do navegador.
  - **Como funciona:** `src/infra/relogio-do-e2e.ts` troca o `Clock` pela hora do cookie `taskbot-e2e-agora`. Isso só vale com `TASKBOT_E2E=1` no servidor e o Supabase local, e o `playwright.config.ts` passa a variável. Na produção, o código não faz nada.
  - **O que o teste faz:** cria a tarefa na quarta, 02/12, às 23:50, e vê o painel na quinta, às 00:10. A tarefa passa de "pendente" para "não realizada", e o Meu dia de Lia na quinta não mostra nada dela. Nas duas horas, o banco continua no horário real.
  - **Por que datas fixas:** o painel vai de segunda a domingo. Com "ontem" de verdade, o teste não veria nada numa segunda-feira.
  - **Com um servidor próprio na porta 3100:** suba com `TASKBOT_E2E=1`. Sem a variável, o teste do relógio falha.
- **Acessibilidade:** o axe roda nas telas dos pais e nas quatro telas da criança:
  - entrar, painel e tarefas;
  - a fila, vazia e com uma tarefa;
  - preferências.

  Nenhuma tem violação séria ou crítica.
- **Idade da Lia:** a data de nascimento é calculada no dia (8 anos), para a interface continuar o Ateliê. Com a data fixa de antes, o teste mudaria sozinho para o Laboratório em 2028.
- **O PIN espera o foco:** o campo recebe o foco só depois da hidratação. Digitar antes perdia números.
- **2 workers e 60 s por teste:**
  - um só `next start` atende todos os navegadores;
  - com 4 workers numa máquina de 8 GB, a jornada passou dos 30 s do padrão e falhou por tempo, sem nenhuma conferência errada;
  - fixo em 2, o número deixa de depender dos núcleos da máquina ou do runner da CI (o padrão do Playwright é metade deles).
