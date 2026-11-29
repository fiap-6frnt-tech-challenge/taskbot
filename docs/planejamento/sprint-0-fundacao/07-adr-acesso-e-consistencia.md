# S0-07 — ADR-003 e ADR-004 · Acesso da criança, permissões e consistência

| | |
| --- | --- |
| **Sprint** | [Sprint 0 — Fundação](./README.md) |
| **Owner** | Dev 1 (Dados, segurança e plataforma) |
| **Duração** | 1 dia |
| **Prioridade** | P0 |
| **Branch** | `dev1-dados/adr-acesso-e-consistencia` |
| **Depende de** | S0-08 (Spike A) |
| **Desbloqueia** | S1-01, S1-02, S2-03 |

## Contexto

Hoje a criança usa o perfil com PIN dentro da sessão do responsável. No backend, ela tem o mesmo poder que ele, e o briefing exige separação de permissões no backend (p. 26). Além disso, aprovar e trocar fazem ler-modificar-gravar no saldo, o que duplica ou perde crédito com dois responsáveis (Cenário C, p. 17).

## Implementação

1. **ADR-003 · Acesso da criança** (`docs/adr/0003-acesso-da-crianca.md`, status **aceito** em 28/11):
   - Decisão: o responsável entra no aparelho, escolhe "entregar para a criança", o app encerra a sessão dele e abre uma sessão anônima; a RPC `sign_in_child(child, pin)` confere o PIN e vincula a sessão ao perfil em `child_sessions`, com validade.
   - Limite de 5 tentativas erradas e bloqueio de 15 min, contado no banco.
   - Políticas: responsável por `current_family_id()`; criança por `current_child_id()`, só os próprios dados, escrita só pelas RPCs da criança.
   - Volta à área dos pais pede e-mail e senha de novo (no Figma: "Responsáveis · com senha").
   - O PIN fica guardado só como hash: o responsável troca o PIN, mas não consegue vê-lo. O texto do Figma ("ele vê e troca o PIN") precisa mudar.
   - Plano B (se o Spike A mostrar limitação): usuário por criança criado por Edge Function. Se ele for usado, o ADR registra o motivo.
2. **ADR-004 · Consistência e concorrência** (`docs/adr/0004-consistencia.md`):
   - RPCs atômicas com guarda de status (`update ... where status = 'aguardando' returning`).
   - Chave única por efeito no extrato (`unique (kind, ref_id)`).
   - Lote numa transação.
   - Pedido de troca idempotente (um pendente por criança e experiência).
   - Versão na tarefa e erro `conflito_de_versao` na edição simultânea.
   - Desfazer aprovação por até 10 minutos (decisão aceita em 28/11), com estorno no extrato.
   - Resposta para quem chega depois: "já aprovada por Ana às 18h02".
3. Diagrama de sequência (Mermaid) do acesso da criança e do caso "dois responsáveis aprovam juntos".

## Validação

- [ ] Os cenários C e E têm resposta para cada pergunta do briefing
- [ ] Lista de testes de integração que comprovam cada regra (vira o S2-01)
- [ ] Revisado pelo Dev 2 (portas do domínio) e pelo Dev 3 (fluxo no app)
