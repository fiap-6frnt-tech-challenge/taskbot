# Sprint 3 — Gamificação e preferências

**Duração:** 9 dias · 23/12 → 31/12 (D24–D32) · **feriados:** 24/12 à tarde, 25/12 e 31/12 à tarde
**Time:** Dev 1 (Dados, segurança e plataforma) · Dev 2 (Domínio e área dos pais) · Dev 3 (Design System, app e acessibilidade)
**Objetivo:** Fechar as funcionalidades obrigatórias: oficina com conquistas, loja e trocas, recompensas, alertas e histórico, preferências com prévia ao vivo e aplicadas no app. Também a entrega contínua (web publicada e APK), os dados de demonstração e a revisão de segurança e LGPD. Em 31/12, **congelamento de funcionalidades**: daí em diante, só correção, teste e documentação.

> Voltar para o [PLANO.md](../PLANO.md) · Alocação: [alocacao-do-time.md](../alocacao-do-time.md#sprint-3--gamificação-e-preferências) · Anterior: [Sprint 2](../sprint-2-rotina-e-confirmacao/README.md) · Próximo: [Sprint 4](../sprint-4-qualidade-e-entrega/README.md)

## Ordem de execução

| # | Status | Task | Owner | Duração | Prio | Paralela? | Arquivo |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 00 | ⏳ | Migração do Supabase hospedado | Dev 1 | 0.5 dia | P0 | ✅ D24, a primeira | [00-migracao-do-supabase-hospedado.md](./00-migracao-do-supabase-hospedado.md) |
| 01 | ⏳ | Dados de demonstração e conta do avaliador | Dev 1 | 1 dia | P0 | ⬅ 00 | [01-dados-de-demonstracao.md](./01-dados-de-demonstracao.md) |
| 02 | ⏳ | Entrega contínua: web, APK e keep-alive | Dev 1 | 1.5 dia | P0 | ⬅ 01 (variáveis) | [02-entrega-continua.md](./02-entrega-continua.md) |
| 03 | ⏳ | Revisão de segurança e LGPD | Dev 1 | 1 dia | P0 | ✅ | [03-seguranca-e-lgpd.md](./03-seguranca-e-lgpd.md) |
| 04 | 🟢 | App: Loja de trocas | Dev 1 | 1 dia | P0 | ✅ | [04-app-loja-de-trocas.md](./04-app-loja-de-trocas.md) |
| 05 | 🟢 | Web: Recompensas, trocas e acompanhamento | Dev 2 | 1.5 dia | P0 | ✅ D24 | [05-web-recompensas-e-trocas.md](./05-web-recompensas-e-trocas.md) |
| 06 | 🟢 | Web: Alertas e "Quem fez o quê" | Dev 2 | 1 dia | P0 | ✅ | [06-web-alertas-e-historico.md](./06-web-alertas-e-historico.md) |
| 07 | 🟢 | Web: Preferências com prévia ao vivo | Dev 2 | 1 dia | P0 | ✅ | [07-web-preferencias.md](./07-web-preferencias.md) |
| 08 | 🟢 | Web: área da criança mínima | Dev 2 | 1 dia | P0 | ⬅ 05–07 | [08-web-area-da-crianca.md](./08-web-area-da-crianca.md) |
| 09 | 🟢 | App: Oficina, conquistas e mascote | Dev 3 | 2 dias | P0 | ✅ D24 | [09-app-oficina-e-conquistas.md](./09-app-oficina-e-conquistas.md) |
| 10 | 🟢 | App: preferências aplicadas, sons e baixo estímulo | Dev 3 | 1.5 dia | P0 | ✅ | [10-app-preferencias-aplicadas.md](./10-app-preferencias-aplicadas.md) |
| 11 | ⏳ | Storybook: componentes nativos e estados | Dev 3 | 0.5 dia | P1 | ⬅ 09, 10 | [11-storybook-nativo.md](./11-storybook-nativo.md) |

## Dependências

```
00 (Supabase hospedado) ──→ 01 (conta do avaliador), 02 (deploy)
01 (dados de demonstração) ──→ 02 (variáveis do APK e da web publicada)
S1-06 (regras) ──→ 04 (loja), 05 (trocas), 09 (oficina)
07 (preferências na web) ──→ 10 (preferências aplicadas no app)
11 (P1) só depois das P0 do Dev 3, até o D29
```

## Gate — D32 (31/12, meio período)

- [ ] Cenários "Gamificação" e "Saldo insuficiente" (briefing p. 33 e 34) demonstráveis
- [ ] Supabase hospedado com todas as migrações da `main` e o Auth conferido (S3-00)
- [ ] Web publicada na Vercel e APK gerado pela CI a partir de uma tag de teste (`v0.9.0`)
- [ ] Preferências de Lia (dislexia, alto contraste, baixo estímulo, A+++) mudam a prévia na web e o app
- [ ] Conta do avaliador funcionando no Supabase de demonstração

## Critério de aceite do sprint

- [ ] Todas as P0 mergeadas; P1 mergeadas ou cortadas e registradas
- [ ] **Congelamento de funcionalidades** anunciado no board
- [ ] Gate aprovado
