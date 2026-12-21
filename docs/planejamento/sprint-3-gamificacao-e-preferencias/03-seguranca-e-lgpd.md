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

- [x] Cenário "Permissões" do briefing comprovado pelos testes do S2-01
- [x] Nenhum segredo no repositório nem no histórico
- [x] `pnpm audit --prod` sem vulnerabilidades altas ou críticas (ou justificativa registrada)

## Cuidados

- **Resultado da revisão:** está em [seguranca-e-privacidade.md](../../seguranca-e-privacidade.md), com os dados guardados, a justificativa do `pnpm audit` (`plist`, só no Expo CLI) e as limitações.
- **As regras viraram teste.** `supabase/tests/seguranca.test.sql` lê o catálogo do banco. RPC nova entra também nas listas de `rls-e-rpcs.test.sql` e de `test/integracao/familia.ts`, que cobrem quem pode chamar.
- **Exclusão definitiva.** A migração `20261223000000_exclusao_de_dados.sql` cria `delete_child` e `delete_family`. Não há lixeira. A tela pede o nome escrito, e o caso de uso confere no servidor.
- **Excluir a família apaga as contas de todos os responsáveis.** O e-mail, a senha e o consentimento ficam no Auth, e deixar a conta guardaria um dado sem uso. Qualquer responsável pode excluir, porque as permissões são iguais; o diálogo diz de quem são as contas.
- **O histórico guarda só que um perfil foi excluído**, por quem e quando, sem nome nem id.
- **Modo demonstração:** excluir o perfil funciona na memória; excluir a família é recusado.
- **`gitleaks`:** 5 avisos falsos, de contas de teste dos spikes. Para repetir: `docker run --rm -v "$PWD:/repo" zricethezav/gitleaks:latest git /repo --redact`.
- **No hospedado (S3-00):** aplicar a migração, conferir a região e o limite de login anônimo.
