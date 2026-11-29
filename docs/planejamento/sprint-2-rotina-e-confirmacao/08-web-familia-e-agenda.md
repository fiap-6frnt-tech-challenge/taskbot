# S2-08 — Web: Família e agenda escolar

| | |
| --- | --- |
| **Sprint** | [Sprint 2 — Rotina e confirmação](./README.md) |
| **Owner** | Dev 2 (Domínio e área dos pais) |
| **Duração** | 1.5 dia |
| **Prioridade** | P0 |
| **Branch** | `dev2-web/familia-e-agenda` |
| **Depende de** | S1-07, S1-08, S1-09 |
| **Desbloqueia** | S2-03, S3-01 |

## Contexto

O briefing pede gestão de vários filhos, convite com aceite para outro responsável e agenda escolar (p. 10 e 11). Os casos de uso dessas áreas nascem aqui, junto com as telas. No Figma, são as telas "Pais · Família" (crianças, responsáveis e "Quem fez o quê") e "Pais · Agenda escolar".

## Implementação

1. **Crianças:** `createChild`, `updateChild` e `setChildPin`. Dados: nome ou apelido, data de nascimento, interface "por idade" ou fixa (Ateliê ou Laboratório), nome e cor do robô, ano escolar (opcional) e PIN. Só os dados necessários (minimização).
2. **Responsáveis:**
   - `inviteGuardian(email)` guarda o e-mail do convidado e gera um link `/convite/<codigo>`, com código de 8 caracteres válido por 48 h, para copiar ou compartilhar;
   - a lista mostra "Convite enviado" até o aceite. Enviar e-mail de verdade fica P2, porque o briefing não exige (p. 11);
   - `acceptInvite` confere se o e-mail da conta é o do convite;
   - revogar convite;
   - lista de responsáveis com as mesmas permissões.
3. **Agenda:** `createSchoolEvent`, `updateSchoolEvent` e `deleteSchoolEvent` (prova, entrega ou evento, criança, data e horário); aparece no Meu dia e no painel. Só cadastro manual ("Adicionar compromisso"): a integração com a FIAP School citada no Figma é opcional no briefing (p. 13) e fica fora.
4. Tudo registrado no `activity_log`.
5. **Criar família:** ligar ao cadastro em etapas do S1-09 as etapas de crianças, PIN e convite.

## Validação

- [ ] Cenário "Família" do briefing: criar responsável, dois filhos e convidar outro responsável, que aceita pelo código
- [ ] Convite vencido, já usado ou aberto com outro e-mail mostra mensagem clara
- [ ] Evento escolar criado aparece no Meu dia da criança no app
