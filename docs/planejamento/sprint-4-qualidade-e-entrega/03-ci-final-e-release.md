# S4-03 — CI final e release automatizada

| | |
| --- | --- |
| **Sprint** | [Sprint 4 — Qualidade e entrega](./README.md) |
| **Owner** | Dev 1 (Dados, segurança e plataforma) |
| **Duração** | 0.5 dia |
| **Prioridade** | P0 |
| **Branch** | `dev1-dados/ci-final` |
| **Depende de** | S4-01, S3-02 |
| **Desbloqueia** | S4-09 |

## Contexto

O briefing pede pipeline versionado acionado por push ou PR, com verificação de qualidade, build web e testes, falhas sinalizando erro e evidência de uma execução bem-sucedida da versão entregue (p. 30 e 44).

## Implementação

1. Job `e2e` do S2-13 rodando a jornada completa do S4-01, com o relatório como artefato.
2. Checks obrigatórios na `main`: qualidade, integração, E2E e os 3 builds.
3. `release.yml` na tag: CI completa + APK + notas de versão geradas a partir dos commits.
4. Badge da CI e link da última execução verde no README.
5. Cobertura do domínio no relatório do Vitest (meta de 90%).

## Validação

- [ ] Um PR com teste quebrado fica vermelho e não pode ser mergeado
- [ ] Tag `v1.0.0-rc.1` gera a release completa

## Notas da implementação

- O job `E2E da web` já executa toda a suíte do S4-01 e anexa `relatorio-e2e` por 14 dias.
- A release chama a mesma CI no commit da tag; o APK e a publicação ficam bloqueados até todos os jobs passarem. As notas são geradas pelo GitHub e tags com sufixo são pré-lançamentos.
- A cobertura V8 mede `packages/domain/src`, exceto os utilitários `testing`, e publica `cobertura-dominio` por 14 dias. A meta informativa é 90% de linhas, sem limiar obrigatório na CI. Na execução local: 239 testes passaram, 92,42% de linhas, 86,50% de instruções e 80,95% de ramos.
- A lista dos seis checks está no README. Sua obrigatoriedade exige configuração de proteção de branch ou ruleset no GitHub; o workflow não a configura.
- A confirmação de bloqueio de merge e a release de `v1.0.0-rc.1` dependem de execução e configuração no GitHub; permanecem pendentes acima.
