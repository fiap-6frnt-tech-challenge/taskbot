# S3-01 — Dados de demonstração e conta do avaliador

| | |
| --- | --- |
| **Sprint** | [Sprint 3 — Gamificação e preferências](./README.md) |
| **Owner** | Dev 1 (Dados, segurança e plataforma) |
| **Duração** | 1 dia |
| **Prioridade** | P0 |
| **Branch** | `dev1-dados/dados-de-demonstracao` |
| **Depende de** | S2-08, S3-00 |
| **Desbloqueia** | S3-02, S4-04, S4-08 |

## Contexto

O briefing pede conta de demonstração de privilégios limitados ou procedimento de cadastro, e um procedimento para obter dados de teste (p. 31). O `seed.sql` é vazio de propósito; os dados fictícios (Família Souza) vivem nas fixtures do domínio.

## Implementação

1. Botão "Carregar família de exemplo" no onboarding: usa os casos de uso (com a sessão do responsável e a RLS) para criar Lia e Theo, tarefas, agenda, experiências e algumas ocorrências passadas.
2. Conta do avaliador no Supabase de demonstração (e-mail fictício e senha só no arquivo de entrega da FIAP, nunca no repositório) com a família pronta e os PINs das crianças de exemplo no mesmo arquivo; é um responsável comum, sem nada administrativo.
3. "Restaurar dados de exemplo" na área da família, para o avaliador começar do zero.
4. Script `pnpm demo:reset` para o Supabase local (usa a `service_role` local do `supabase start`, nunca a de produção).

## Validação

- [x] Do zero ao painel com dados em menos de 1 minuto, seguindo só o README (web no Supabase local: criar a conta, um clique e o painel)
- [ ] A conta do avaliador não enxerga nenhuma outra família (testado no Supabase local entre duas famílias; falta a conta no hospedado)

## Cuidados

- **RPC, e não casos de uso.** `load_example_family` (migração `20261225000000_familia_de_exemplo.sql`) cria tudo em uma transação. Os casos de uso não servem: nem o responsável, nem a criança podem gravar execução de dias passados, e abrir essa exceção valeria para as crianças de verdade.
- **O que é de exemplo fica anotado** em `private.example_items`. Restaurar mexe só nesses perfis e recompensas; uma criança de verdade chamada Lia não é tocada.
- **Restaurar cria perfis novos.** Quem estiver com o perfil de Lia ou Theo aberto sai e entra de novo com o PIN.
- **O PIN de exemplo é fixo e público** (`1234`, o mesmo do modo demonstração). Ele só funciona em um aparelho com a conta do responsável aberta, e por isso o segredo é a senha da conta.
- **`pnpm demo:reset` usa só a chave pública**, sem a `service_role`: cadastra a conta e chama as mesmas RPCs do app.
- **Conta do avaliador (pendente).** No hospedado, depois desta migração: criar a conta pela web e clicar em "Carregar família de exemplo". O e-mail e a senha vão só no arquivo de entrega.
