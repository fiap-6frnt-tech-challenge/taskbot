# Sprint 4 — Qualidade e entrega

**Duração:** 8 dias · 01/01 → 08/01 (D33–D40) · **feriado:** 01/01
**Time:** Dev 1 (Dados, segurança e plataforma) · Dev 2 (Domínio e área dos pais) · Dev 3 (Design System, app e acessibilidade)
**Objetivo:** Produzir as evidências que a avaliação pede: E2E da jornada principal, auditoria de acessibilidade com registro, documentação completa no README, vídeo de até 15 minutos, release `v1.0.0` com o APK e o arquivo de entrega na plataforma da FIAP. Sem funcionalidades novas (congelamento desde 31/12).

> Voltar para o [PLANO.md](../PLANO.md) · Alocação: [alocacao-do-time.md](../alocacao-do-time.md#sprint-4--qualidade-e-entrega) · Anterior: [Sprint 3](../sprint-3-gamificacao-e-preferencias/README.md)

## Ordem de execução

| # | Status | Task | Owner | Duração | Prio | Paralela? | Arquivo |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 01 | 🟢 | E2E com Playwright | Dev 2 | 1 dia | P0 | ✅ D34 | [01-e2e-playwright.md](./01-e2e-playwright.md) |
| 02 | ⏳ | Auditoria de acessibilidade e evidências | Dev 3 | 2 dias | P0 | ✅ D34 | [02-auditoria-de-acessibilidade.md](./02-auditoria-de-acessibilidade.md) |
| 03 | ⏳ | CI final e release automatizada | Dev 1 | 0.5 dia | P0 | ⬅ 01 | [03-ci-final-e-release.md](./03-ci-final-e-release.md) |
| 04 | 🟢 | Documentação técnica e README final | Dev 1 | 2 dias | P0 | ✅ D34 | [04-documentacao-tecnica.md](./04-documentacao-tecnica.md) |
| 05 | 🟢 | Documentação de produto, regras e gamificação | Dev 2 | 1 dia | P0 | ✅ | [05-documentacao-de-produto.md](./05-documentacao-de-produto.md) |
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

## O que falta para finalizar

Situação conferida em 27/12/2026, nesta ordem de prioridade. Quem resolver um item tira a linha daqui.

### Trava a entrega

| # | O que falta | Situação hoje | Pronto quando | Depende de |
| --- | --- | --- | --- | --- |
| 1 | **Deploy da web** (S3-02) | O workflow falha em "Aplicar as migrações": o runner do GitHub só tem IPv4, e `supabase db push` tenta o endereço direto do banco, que é IPv6. O log pede a URL do *connection pooler* em `--remote`. Como o passo falha, a web não é publicada, e o endereço responde 404 | `deploy-web.yml` verde e https://taskbot-beta.vercel.app abrindo | A URL do pooler, com senha, como secret |
| 2 | **Migrações no Supabase hospedado** (S3-00, #82) | Sem confirmação de que chegaram até a `20261225000000`. O deploy as aplicaria, mas falha antes | `supabase migration list` igual à `main` | 1, ou aplicar à mão |
| 3 | **Auth do hospedado** (S3-00) | A conferir: login anônimo ligado, limite por IP, região São Paulo, *Site URL* e *Redirect URLs* com o endereço da web | Criar conta, aceitar convite e entrar com PIN na web publicada | 1 e 2 |
| 4 | **Conta do avaliador** (S3-01) | A conferir no hospedado. A senha vai só no arquivo de entrega | A conta entra na web publicada e vê a família de exemplo | 2 e 3 |
| 5 | **Primeiro APK** (S3-02) | Nenhuma tag foi criada, então o `release.yml` nunca rodou | Tag de teste gera o APK, e ele instala e abre num Android com os dados do hospedado | 2 |
| 6 | **Auditoria de acessibilidade** (S4-02) | Em andamento | Relatório com teclado, axe e TalkBack | 5, para o TalkBack no APK |
| 7 | **Correções da auditoria** (S4-06) | Não começou | Achados graves corrigidos ou justificados | 6 |
| 8 | **CI final** (S4-03) | "Integração com o Supabase" e "E2E da web" rodam, mas não são obrigatórios na `main`. A tag gera o APK sem rodar a CI | Os seis checks obrigatórios, e a tag `v1.0.0-rc.1` gera a release completa | Admin do repositório |
| 9 | **Vídeo de até 15 minutos** (S4-08) | Não começou | Link abre em janela anônima | 1, 5 e 7 |
| 10 | **Release e arquivo de entrega** (S4-09) | Não começou | Tag `v1.0.0`, CI verde e arquivo enviado até 08/01 | Todos |

### Documentação

- [ ] **README, tabela "Versão avaliada":** trocar os avisos *(a publicar)* e *(ainda não publicada)* pelos links da web, do APK e do vídeo.
- [ ] **README:** badge da CI e link da execução verde da versão entregue (S4-03).
- [ ] **Smoke em clone limpo**, seguindo só o README, por quem não o escreveu (S4-04).
- [ ] **Revisão cruzada** das regras: uma pessoa confere as telas, e outra, as RPCs (S4-05).
- [ ] **Evidências de acessibilidade** ligadas no README, quando a S4-02 terminar.

### Decisões do time

- [ ] **"Corrigir autonomia" não tem tela.** O ADR-002 e o domínio têm a regra, e o Cenário C do briefing pergunta por ela. Decidir entre fazer o botão em "Aprovadas hoje" ou manter como [limitação](../../gamificacao.md#19-limitações-conhecidas).
- [ ] **Tarefa que sai do dia com a criança nela.** Hoje aparece o aviso de falha ao salvar, que fala de internet. Decidir se o texto próprio entra na S4-06.

### Organização

- [ ] Fechar as issues já concluídas que continuam abertas: #3, #4, #5, #6 e #12.
- [ ] Atualizar o status da S3-00 e da S3-01 no [README do Sprint 3](../sprint-3-gamificacao-e-preferencias/README.md), depois dos itens 2 a 4.
- [ ] Rodar o keep-alive uma vez à mão e conferir que passa.

## Gate final — D40 (08/01)

- [ ] [Verificação final](../PLANO.md#verificação-final-cenários-de-aceite-do-briefing) inteira executada em clone limpo
- [ ] CI verde na tag `v1.0.0` (lint, typecheck, unitários, integração, E2E, builds) e link da execução no README
- [ ] Web publicada, APK na release e Storybook publicado
- [ ] Vídeo de até 15 minutos com acesso liberado
- [ ] Arquivo de entrega enviado na plataforma da FIAP

## Critério de aceite do sprint

- [ ] Checklist do briefing (p. 50) todo marcado
- [ ] Repositório público, sem segredos, com a versão identificada
