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

- [x] Cenário "Família" do briefing: criar responsável, dois filhos e convidar outro responsável, que aceita pelo código
- [x] Convite vencido, já usado ou aberto com outro e-mail mostra mensagem clara
- [x] Evento escolar criado aparece no Meu dia da criança no app

## Cuidados

- **Banco:** a migração `20261213000000_robo_da_crianca.sql` cria a cor do robô (`robot_color`) e torna o nome obrigatório. A aplicação no projeto hospedado ficou na [S3-00](../sprint-3-gamificacao-e-preferencias/00-migracao-do-supabase-hospedado.md).
- **Convite:** quem não tem conta vai para o Criar conta com o convite. Quem já entrou vê a tela `/convite/<codigo>`, que aceita ou diz o motivo da recusa. O banco confere o e-mail antes do resto: quem abre o link com outra conta vê "Este convite é para outro e-mail", mesmo se ele venceu ou já foi usado.
- **Convidar de novo** o mesmo e-mail devolve o convite que ainda vale. Se ele venceu, sai um código novo.
- **Criar família** grava a família, depois cada criança, o PIN e o convite. Se uma parte falhar, a etapa "Pronto" avisa e o resto se completa em Família.
- **Meu dia** traz os compromissos de hoje e dos 6 dias seguintes, como no Figma ("Da escola").
- **App:** "Quem vai usar?" guarda o nome e a cor do robô no aparelho. A lista é refeita a cada entrega para a criança, para incluir quem foi cadastrado na web depois do login.
- **Diferente do Figma, a confirmar com o design:**
  - data de nascimento no lugar de "Idade", porque a interface muda sozinha no aniversário;
  - horário no lugar de "Detalhes" na agenda;
  - cor do robô, "Editar" da criança e "Editar" do compromisso não têm desenho;
  - responsáveis sem parentesco ("Mãe", "Avó"), que não é guardado;
  - "Criar convite" no lugar de "Enviar convite", porque nenhum e-mail sai;
  - "Abrir área de…" fica para o S3-08 e "Ver histórico completo", para o S3-06.
- **Falta testar** com leitor de tela (NVDA na web, TalkBack no app) e o app em aparelho: a validação do app foi no Expo web.
