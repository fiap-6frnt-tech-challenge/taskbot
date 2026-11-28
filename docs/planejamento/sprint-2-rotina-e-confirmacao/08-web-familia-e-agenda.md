# S2-08 — Web: Família e agenda escolar

| | |
| --- | --- |
| **Sprint** | [Sprint 2 — Rotina e confirmação](./README.md) |
| **Owner** | Dev 2 (Domínio e área dos pais) |
| **Duração** | 1.5 dia |
| **Prioridade** | P0 |
| **Branch** | `dev2-web/familia-e-agenda` |
| **Depende de** | S1-07, S1-08 |
| **Desbloqueia** | S2-03, S3-01 |

## Contexto

O briefing pede gestão de vários filhos, convite com aceite para outro responsável e agenda escolar (p. 10 e 11). Os casos de uso dessas áreas nascem aqui, junto com as telas.

## Implementação

1. **Crianças:** `createChild`, `updateChild` e `setChildPin`; nome ou apelido, data de nascimento, interface "por idade" ou fixa (Ateliê ou Laboratório), cor do robô e PIN. Só os dados necessários (minimização).
2. **Responsáveis:** `inviteGuardian` gera um código de 8 caracteres válido por 48 h (link `/convite/<codigo>`); `acceptInvite` com o nome; revogar convite; lista de responsáveis com as mesmas permissões.
3. **Agenda:** `createSchoolEvent`, `updateSchoolEvent` e `deleteSchoolEvent` (prova, entrega ou evento, criança, data e horário); aparece no Meu dia e no painel.
4. Tudo registrado no `activity_log`.

## Validação

- [ ] Cenário "Família" do briefing: criar responsável, dois filhos e convidar outro responsável, que aceita pelo código
- [ ] Convite vencido ou já usado mostra mensagem clara
- [ ] Evento escolar criado aparece no Meu dia da criança no app
