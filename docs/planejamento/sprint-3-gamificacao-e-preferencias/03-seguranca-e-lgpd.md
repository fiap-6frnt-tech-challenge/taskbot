# S3-03 — Revisão de segurança e LGPD

| | |
| --- | --- |
| **Sprint** | [Sprint 3 — Gamificação e preferências](./README.md) |
| **Owner** | Dev 1 (Dados, segurança e plataforma) |
| **Duração** | 1 dia |
| **Prioridade** | P0 |
| **Branch** | `dev1-dados/seguranca-e-lgpd` |
| **Depende de** | S2-01 |
| **Desbloqueia** | S4-04 |

## Contexto

O sistema lida com dados de crianças. O briefing pede separação de permissões no backend, isolamento entre famílias, convite com validação, histórico por responsável, minimização de dados e a documentação das escolhas de privacidade com base na LGPD e no melhor interesse da criança (p. 26).

## Implementação

1. Revisar todas as políticas e RPCs com o checklist: papel conferido no início, `search_path` fixo, nenhuma tabela sem RLS, nenhuma RPC de responsável acessível à criança.
2. Exclusão de dados: "Excluir perfil da criança" e "Excluir família" (cascata controlada, com confirmação).
3. Minimização:
   - da criança, só nome ou apelido, data de nascimento, nome do robô e ano escolar (opcional);
   - sem fotos, nome da escola ou documento;
   - e-mail só do responsável.
4. Limites: tentativas de PIN, validade do convite, taxa de login anônimo; mensagens genéricas de erro.
5. Rascunho de `docs/seguranca-e-privacidade.md`:
   - papéis e permissões;
   - dados guardados e por quê;
   - região no Brasil;
   - consentimento do responsável;
   - exclusão de dados;
   - nada de rastreamento ou anúncios;
   - limitações conhecidas.
6. Varredura de segredos no histórico (`gitleaks` via Docker) e `pnpm audit --prod`.

## Validação

- [ ] Cenário "Permissões" do briefing comprovado pelos testes do S2-01
- [ ] Nenhum segredo no repositório nem no histórico
- [ ] `pnpm audit --prod` sem vulnerabilidades altas ou críticas (ou justificativa registrada)
