# S4-04 — Documentação técnica e README final

| | |
| --- | --- |
| **Sprint** | [Sprint 4 — Qualidade e entrega](./README.md) |
| **Owner** | Dev 1 (Dados, segurança e plataforma) |
| **Duração** | 2 dias |
| **Prioridade** | P0 |
| **Branch** | `dev1-dados/documentacao-tecnica` |
| **Depende de** | S3-03 |
| **Desbloqueia** | S4-09 |

## Contexto

O README deve apontar para visão do produto, arquitetura, regras de tarefas, gamificação, design e acessibilidade, e qualidade e operação (briefing p. 45), e permitir que outra pessoa execute tudo (p. 31 e 44).

## Implementação

1. `docs/arquitetura.md`:
   - diagrama de componentes;
   - dependências entre pacotes e módulos (diagrama gerado pela regra de dependência do S0-07);
   - persistência (tabelas, RLS, RPCs);
   - comunicação (Realtime);
   - decisões, com link para os ADRs.
2. `docs/qualidade-e-operacao.md`:
   - testes (o que cada nível cobre e como rodar) e CI/CD (workflows e o que bloqueia);
   - segurança (versão final do S3-03) e limitações conhecidas.
3. README final:
   - integrantes, produto e versão avaliada (tag e SHA);
   - links (web publicada, APK, Storybook, vídeo);
   - como rodar web, mobile (APK e emulador Android) e Supabase (local e demonstração);
   - variáveis do `.env.example`, conta do avaliador ou procedimento de cadastro;
   - índice dos documentos.
4. Smoke em clone limpo seguindo só o README (feito por quem não escreveu).

## Validação

- [ ] Todos os 6 tópicos do briefing localizáveis a partir do README
- [ ] Clone limpo → app rodando sem ajuda verbal
