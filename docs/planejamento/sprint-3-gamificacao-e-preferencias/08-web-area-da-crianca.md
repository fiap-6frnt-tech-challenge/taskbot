# S3-08 — Web: área da criança mínima

| | |
| --- | --- |
| **Sprint** | [Sprint 3 — Gamificação e preferências](./README.md) |
| **Owner** | Dev 2 (Domínio e área dos pais) |
| **Duração** | 1 dia |
| **Prioridade** | P0 |
| **Branch** | `dev2-web/area-da-crianca` |
| **Depende de** | S1-05, S2-09 |
| **Desbloqueia** | S4-01 |

## Contexto

A área da criança na web é opcional (briefing p. 6), mas o E2E automatizado precisa executar uma tarefa. Uma versão mínima na web deixa a jornada inteira no Playwright, por isso ela é P0, mesmo sendo opcional no briefing. O Figma tem todas as telas da criança também nos formatos web. Aqui entram só Quem vai usar, PIN, Meu dia e Tarefa guiada; o resto é P2 ([inventário](../../telas.md#criança)).

## Implementação

1. Rota `(crianca)` com seleção de perfil e PIN (mesmo fluxo do ADR-003 na web), usando o campo de PIN e o teclado numérico de "Formulários e feedback".
2. Meu dia com os componentes de rotina e a tarefa com etapas, "Preciso de ajuda" e envio.
3. Preferências da criança aplicadas (mesmos atributos dos tokens).

## Validação

- [x] Fluxo completo pelo teclado
- [x] Usado pelo E2E do S4-01: `e2e/jornada.e2e.ts` faz a tarefa na área da criança da web, e `e2e/excecoes.e2e.ts` confere que ela não entra na área dos pais

## Cuidados

- **Entrega do aparelho (ADR-003):** "Entregar para a criança" fica nas ações do perfil, na área dos pais. Os perfis vão para o cookie httpOnly `taskbot-perfis`, porque a sessão anônima não lê a lista de crianças. A sessão do responsável sai e a anônima entra; o PIN vincula a criança. "Trocar perfil" desfaz o vínculo e volta a "Quem vai usar?". "Sair deste aparelho" esquece os perfis e pede a senha de novo.
- **PIN:** campo e teclado da tela aceitam digitação e clique. Durante o envio, nada é desabilitado, para o foco não sair do lugar; a digitação só é ignorada. PIN errado limpa o campo e mantém o foco.
- **Tarefa guiada:** rota `/tarefa/[id]?data=`, com os rótulos do app ("Fiz este passo", "Terminei", "Voltar à tarefa", "Continuar"). Depois de "Terminei", o foco vai para "Voltar ao dia". "Pedir ajuda" pausa a tarefa em andamento; com a tarefa enviada ou a escolha pendente, vira ajuda geral. "Eu escolho" mostra as opções antes da tarefa.
- **Cartão de tarefa na web:** sem etapas (como no "Eu escolho"), não mostra passo nem barra, como no app. No celular o carimbo não sobe sobre a legenda.
- **Mascote decorativo:** `descricao=""` tira o mascote do leitor de tela (antes ficava uma imagem sem nome).
- **Preferências:** o layout da criança aplica `data-modo`, `data-tema`, `data-contraste`, `data-fonte`, `data-baixo-estimulo` e a escala da fonte, os mesmos atributos dos tokens.
- **Fora do escopo:** Oficina, Loja e conquistas (P2), relógio da tarefa com tempo e foco.
- **Medidas do Figma (1440 e 390 px):** títulos 44/48 e 32/35 (Quem vai usar), 38/42 e 27/30 (PIN e Tarefa), 38/42 e 26/29 (Meu dia), 32/37 e 26/30 (Missões); nomes 28/32 (Lia) e 26/30 (Theo); sobrelinha Inter 700 12/16; período 20/23; "Todos os passos" 20/23. As teclas do PIN têm 30/36, e o Figma pede 30/34: a altura da tecla é fixa, então não muda nada na tela.
- **E2E:** `e2e/crianca.e2e.ts` faz a jornada só com Tab e Enter e roda o axe em cada tela. O `semViolacoesGraves` agora espera o título da página, que o Next troca um instante depois do conteúdo.
- **Testado** em modo demonstração no navegador, em 1440 e 390 px (Lia no Ateliê, Theo no Laboratório), e no E2E contra o Supabase local.
- **Falta testar** as preferências com valores diferentes do padrão (tema escuro, alto contraste, fonte maior), leitor de tela de verdade e o Supabase hospedado.
