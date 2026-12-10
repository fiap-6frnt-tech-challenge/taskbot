# Sprint 2 — Rotina e confirmação

**Duração:** 9 dias · 14/12 → 22/12 (D15–D23)
**Time:** Dev 1 (Dados, segurança e plataforma) · Dev 2 (Domínio e área dos pais) · Dev 3 (Design System, app e acessibilidade)
**Objetivo:** Ligar as duas plataformas pelo mesmo banco. Na web: painel da semana, fila de confirmação, tarefas, família e agenda. No mobile: acesso do responsável, perfis e PIN, Meu dia, tarefa guiada com foco e ajuda, Eu escolho, alertas e fila do responsável. Com testes de integração na CI. No fim do sprint, a jornada "criar tarefa na web → fazer no app → aprovar na web" funciona com dados reais.

> Voltar para o [PLANO.md](../PLANO.md) · Alocação: [alocacao-do-time.md](../alocacao-do-time.md#sprint-2--rotina-e-confirmação) · Anterior: [Sprint 1](../sprint-1-nucleo/README.md) · Próximo: [Sprint 3](../sprint-3-gamificacao-e-preferencias/README.md)

## Ordem de execução

| # | Status | Task | Owner | Duração | Prio | Paralela? | Arquivo |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 01 | ⏳ | Testes de integração com Supabase local | Dev 1 | 1.5 dia | P0 | ✅ D15 | [01-testes-de-integracao.md](./01-testes-de-integracao.md) |
| 02 | ⏳ | Alertas persistidos e tempo real | Dev 1 | 1 dia | P0 | ✅ | [02-alertas-e-tempo-real.md](./02-alertas-e-tempo-real.md) |
| 03 | ⏳ | App: acesso do responsável, perfis e PIN | Dev 1 | 1.5 dia | P0 | ✅ D15 | [03-app-acesso-e-perfis.md](./03-app-acesso-e-perfis.md) |
| 04 | ⏳ | App: alertas e fila do responsável | Dev 1 | 1.5 dia | P0 | ⬅ 02, 03 | [04-app-area-do-responsavel.md](./04-app-area-do-responsavel.md) |
| 05 | 🟢 | Web: Painel da semana | Dev 2 | 1.5 dia | P0 | ✅ D15 | [05-web-painel-da-semana.md](./05-web-painel-da-semana.md) |
| 06 | ⏳ | Web: Fila de confirmação | Dev 3 | 1 dia | P0 | ✅ D15 | [06-web-fila-de-confirmacao.md](./06-web-fila-de-confirmacao.md) |
| 07 | ⏳ | Web: Tarefas (rotina combinada), com "Só hoje" | Dev 2 | 2.5 dias | P0 (0.5 P1) | ✅ D15 | [07-web-tarefas.md](./07-web-tarefas.md) |
| 08 | ⏳ | Web: Família e agenda escolar | Dev 2 | 1.5 dia | P0 | ✅ | [08-web-familia-e-agenda.md](./08-web-familia-e-agenda.md) |
| 09 | ⏳ | Componentes de rotina (web e nativo) | Dev 3 | 1.5 dia | P0 | adiantada: Sprint 1 | [09-componentes-de-rotina.md](./09-componentes-de-rotina.md) |
| 10 | ⏳ | App: Meu dia | Dev 3 | 1.5 dia | P0 | ⬅ 03, 09 | [10-app-meu-dia.md](./10-app-meu-dia.md) |
| 11 | ⏳ | App: tarefa guiada, temporizador, foco e ajuda, com envio depois sem internet | Dev 3 | 2.5 dias | P0 (0.5 P1) | ⬅ 10 | [11-app-tarefa-guiada-e-foco.md](./11-app-tarefa-guiada-e-foco.md) |
| 12 | ⏳ | App: Eu escolho | Dev 3 | 0.5 dia | P0 | ⬅ 10 | [12-app-eu-escolho.md](./12-app-eu-escolho.md) |
| 13 | ⏳ | E2E: esqueleto na CI | Dev 1 | 0.5 dia | P0 | ⬅ 01 | [13-e2e-esqueleto.md](./13-e2e-esqueleto.md) |

## Dependências

```
09 (componentes de rotina, feitos no Sprint 1) ──→ 05 (painel), 06 (fila), 10 (Meu dia)
03 (acesso e perfis) ──→ 10 ──→ 11 (tarefa guiada), 12 (Eu escolho)
02 (alertas) ──→ 04 (área do responsável no app)
07 (tarefas) e 08 (família) ──→ dados reais para 10 e 11
01 (integração) em paralelo, sobre o S1-03 ──→ 13 (esqueleto do E2E)
```

## Gate — D23 (22/12)

- [ ] Demonstração ao vivo: tarefa criada na web aparece no app; a criança faz em modo foco e pede ajuda; o alerta chega na web; o responsável aprova e o app atualiza
- [ ] Job de integração verde na CI (isolamento, permissões, repetição e concorrência)
- [ ] Job `e2e` (esqueleto) verde na CI
- [ ] Telas novas sem violações sérias no axe (web) e navegáveis no TalkBack (app)

## Critério de aceite do sprint

- [ ] Cenários de aceite "Família", "Rotina", "Execução" e "Confirmação" (briefing p. 33) demonstráveis
- [ ] Nenhuma tela nova usa `DEMO_*`: tudo vem da sessão
- [ ] Gate aprovado
