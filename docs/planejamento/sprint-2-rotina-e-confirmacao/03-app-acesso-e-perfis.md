# S2-03 — App: acesso do responsável, perfis e PIN

| | |
| --- | --- |
| **Sprint** | [Sprint 2 — Rotina e confirmação](./README.md) |
| **Owner** | Dev 1 (Dados, segurança e plataforma) |
| **Duração** | 1.5 dia |
| **Prioridade** | P0 |
| **Branch** | `dev1-dados/app-acesso` |
| **Depende de** | S1-02, S1-10 |
| **Desbloqueia** | S2-04, S2-10, S3-04 |

## Contexto

O briefing pede no mobile o acesso inicial pelo responsável e o acesso da criança (p. 6). O app hoje abre direto no Meu dia da Lia em modo demonstração.

## Implementação

1. Cliente Supabase do app com sessão persistida (padrão do Supabase para Expo) e TanStack Query para cache e recarga ao voltar ao app.
2. Fluxo do ADR-003:
   - entrada do responsável (e-mail e senha);
   - escolha "área dos pais" ou "entregar para a criança";
   - lista de perfis (nome e cor do robô, guardados no aparelho);
   - teclado de PIN grande e acessível;
   - sessão da criança.
3. Mensagens sem culpa no PIN errado e no bloqueio ("Vamos tentar de novo daqui a pouco").
4. Rotas e abas: grupo `(crianca)` (Meu dia, Oficina, Loja) e grupo `(pais)` (Alertas, Fila, Painel); guarda de rota por papel.
5. Sair da criança volta para a lista de perfis; voltar à área dos pais pede e-mail e senha.

## Validação

- [ ] Com a sessão da criança, nenhuma tela ou chamada de responsável funciona (testar chamando a RPC direto)
- [ ] Fechar e abrir o app mantém o perfil da criança até a validade da sessão
- [ ] TalkBack anuncia cada dígito do PIN como "dígito inserido", sem ler o valor
