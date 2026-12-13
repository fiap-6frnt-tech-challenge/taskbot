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

- [ ] Do zero ao painel com dados em menos de 1 minuto, seguindo só o README
- [ ] A conta do avaliador não enxerga nenhuma outra família
