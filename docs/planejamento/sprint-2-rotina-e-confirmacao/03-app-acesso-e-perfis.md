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
2. Fluxo do ADR-003, com as telas Entrar, Quem vai usar e PIN da criança do Figma (formato App):
   - entrada do responsável (e-mail e senha). "Criar conta" abre a web, porque o cadastro no app é P2;
   - escolha "área dos pais" ou "entregar para a criança";
   - lista de perfis (nome e cor do robô, guardados no aparelho);
   - teclado de PIN do S1-10;
   - sessão da criança.
3. Mensagens sem culpa:
   - PIN errado e bloqueio: "Vamos tentar de novo daqui a pouco";
   - PIN esquecido: "Esqueceu? Chame um responsável: ele troca o PIN na área da família".
4. Rotas e abas do Mapa de navegação: grupo `(crianca)` (Meu dia, Oficina, Loja) e grupo `(pais)` (Painel, Fila, Alertas); guarda de rota por papel.
5. Para trocar de perfil, a criança segura o avatar e volta à lista de perfis. Voltar à área dos pais pede e-mail e senha.

## Validação

- [ ] Com a sessão da criança, nenhuma tela ou chamada de responsável funciona (testar chamando a RPC direto)
- [ ] Fechar e abrir o app mantém o perfil da criança até a validade da sessão
- [ ] TalkBack anuncia cada dígito do PIN como "dígito inserido", sem ler o valor
