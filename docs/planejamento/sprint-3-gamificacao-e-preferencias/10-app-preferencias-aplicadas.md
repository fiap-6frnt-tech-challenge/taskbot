# S3-10 — App: preferências aplicadas, sons e baixo estímulo

| | |
| --- | --- |
| **Sprint** | [Sprint 3 — Gamificação e preferências](./README.md) |
| **Owner** | Dev 3 (Design System, app e acessibilidade) |
| **Duração** | 1.5 dia |
| **Prioridade** | P0 |
| **Branch** | `dev3-app/preferencias-aplicadas` |
| **Depende de** | S1-10, S3-07 |
| **Desbloqueia** | S4-02 |

## Contexto

As preferências precisam ser reaplicadas em novos acessos e mudar de fato a experiência (briefing p. 12). O provedor de preferências do S1-10 já lê o perfil; falta aplicar tudo em todas as telas da criança.

## Implementação

1. **Leitura:** 4 níveis somados ao `fontScale` do sistema; Atkinson (×1,12) e OpenDyslexic (×1,22) com o espaçamento dos tokens.
2. **Cores:** tema claro, escuro ou do sistema; alto contraste sem aurora nem pontilhado.
3. **Modo simples:** uma tarefa por tela; sem patentes, peças raras, estatísticas e escolhas extras.
4. **Baixo estímulo:** sem animações nem transições; sons desligados por padrão; mascote parado; respeitar também o "reduzir movimento" do sistema (`useReducedMotion`).
5. **Sons:** os 6 sons aprovados (CC0 ou gerados, menos de 1 s), com volume próprio e um aviso visual equivalente para cada um.

## Validação

- [ ] Cenário "Persistência": fechar e abrir o app mantém as preferências da Lia
- [ ] Cada preferência demonstrável lado a lado (capturas para o S4-02)
- [ ] Nenhum som toca com baixo estímulo ou volume zero
