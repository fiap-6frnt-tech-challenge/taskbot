# Sprint 4 — Qualidade e entrega

**Duração:** 8 dias · 01/01 → 08/01 (D33–D40) · **feriado:** 01/01
**Time:** Dev 1 (Dados, segurança e plataforma) · Dev 2 (Domínio e área dos pais) · Dev 3 (Design System, app e acessibilidade)
**Objetivo:** Produzir as evidências que a avaliação pede: E2E da jornada principal, auditoria de acessibilidade com registro, documentação completa no README, vídeo de até 15 minutos, release `v1.0.0` com o APK e o arquivo de entrega na plataforma da FIAP. Sem funcionalidades novas (congelamento desde 31/12).

> Voltar para o [PLANO.md](../PLANO.md) · Alocação: [alocacao-do-time.md](../alocacao-do-time.md#sprint-4--qualidade-e-entrega) · Anterior: [Sprint 3](../sprint-3-gamificacao-e-preferencias/README.md)

## Ordem de execução

| # | Status | Task | Owner | Duração | Prio | Paralela? | Arquivo |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 01 | ⏳ | E2E com Playwright | Dev 2 | 1 dia | P0 | ✅ D34 | [01-e2e-playwright.md](./01-e2e-playwright.md) |
| 02 | ⏳ | Auditoria de acessibilidade e evidências | Dev 3 | 2 dias | P0 | ✅ D34 | [02-auditoria-de-acessibilidade.md](./02-auditoria-de-acessibilidade.md) |
| 03 | ⏳ | CI final e release automatizada | Dev 1 | 0.5 dia | P0 | ⬅ 01 | [03-ci-final-e-release.md](./03-ci-final-e-release.md) |
| 04 | ⏳ | Documentação técnica e README final | Dev 1 | 2 dias | P0 | ✅ D34 | [04-documentacao-tecnica.md](./04-documentacao-tecnica.md) |
| 05 | ⏳ | Documentação de produto, regras e gamificação | Dev 2 | 1 dia | P0 | ✅ | [05-documentacao-de-produto.md](./05-documentacao-de-produto.md) |
| 06 | ⏳ | Correções da auditoria | Dev 2 + Dev 3 | 1 dia cada | P0 | ⬅ 02 | [06-correcoes-da-auditoria.md](./06-correcoes-da-auditoria.md) |
| 07 | ⏳ | Storybook final | Dev 3 | 0.5 dia | P1 | ⬅ 06 | [07-storybook-final.md](./07-storybook-final.md) |
| 08 | ⏳ | Vídeo de apresentação (até 15 min) | Todos | 1 dia cada | P0 | ⬅ 06 | [08-video.md](./08-video.md) |
| 09 | ⏳ | Release v1.0.0 e entrega na FIAP | Todos | 0.5 dia cada | P0 | ⬅ tudo | [09-release-e-entrega.md](./09-release-e-entrega.md) |

## Dependências

```
01 (E2E) ──→ 03 (CI final)
02 (auditoria) ──→ 06 (correções) ──→ 07 (Storybook final), 08 (vídeo)
04, 05 (documentação) em paralelo desde o D34
tudo ──→ 09 (release e entrega, D40)
```

## Gate final — D40 (08/01)

- [ ] [Verificação final](../PLANO.md#verificação-final-cenários-de-aceite-do-briefing) inteira executada em clone limpo
- [ ] CI verde na tag `v1.0.0` (lint, typecheck, unitários, integração, E2E, builds) e link da execução no README
- [ ] Web publicada, APK na release e Storybook publicado
- [ ] Vídeo de até 15 minutos com acesso liberado
- [ ] Arquivo de entrega enviado na plataforma da FIAP

## Critério de aceite do sprint

- [ ] Checklist do briefing (p. 50) todo marcado
- [ ] Repositório público, sem segredos, com a versão identificada
