# S3-06 — Web: Alertas e "Quem fez o quê"

| | |
| --- | --- |
| **Sprint** | [Sprint 3 — Gamificação e preferências](./README.md) |
| **Owner** | Dev 2 (Domínio e área dos pais) |
| **Duração** | 1 dia |
| **Prioridade** | P0 |
| **Branch** | `dev2-web/alertas-e-historico` |
| **Depende de** | S2-02 |
| **Desbloqueia** | S4-01 |

## Contexto

A visão geral tem as telas "Alertas" ("Só o que importa", resumo diário às 18h) e "Família → Quem fez o quê". O briefing pede central de alertas com resumo, pendências e pedidos de ajuda (p. 13) e histórico de ações por responsável (p. 26).

## Implementação

1. **Alertas:** pedidos de ajuda no topo, pendências (fila e trocas), agenda de amanhã; marcar como visto; atualização em tempo real e contador no menu.
2. **Resumo do dia:** cartão "Resumo das 18h" com `dailySummary` (o que foi feito, o que aguarda, pedidos de ajuda). Aparece no horário escolhido pela família (18h por padrão), no fuso dela.
3. **O que avisar:**
   - tipos de alerta: pedido de ajuda, tarefa para confirmar, pedido de troca, tarefa atrasada, resumo diário e agenda escolar;
   - para cada tipo, a família escolhe "na hora", "com som" ou "só no resumo";
   - o pedido de ajuda sempre chega.
4. **Quem fez o quê:** histórico paginado do `activity_log`, com quem fez (responsável ou criança), a ação e o horário. Entram aprovações, edições (com o antes e o depois), convites e trocas.

## Validação

- [x] Fechar e abrir o navegador mantém os alertas
- [x] O histórico mostra Ana e Caio separados nas aprovações do cenário "Confirmação" (filtro "Quem", testado com Ana e Caio aprovando tarefas de Lia no Supabase local)

## Cuidados

- **"O que avisar" segue este documento, não o Figma.** O Figma mostra Ligado/Desligado por tipo e "Silenciar de/até". Aqui cada tipo tem as três escolhas (Na hora, Com som, Só no resumo), gravadas em `families.alert_settings` a cada mudança, com o aviso "Salvo.". O pedido de ajuda não tem "Só no resumo": ele sempre chega. "Silenciar" ficou fora.
- **O que cada escolha muda na web.** "Só no resumo" tira o tipo da lista e do contador do menu. "Com som" fica gravado, mas a web ainda não toca som ao chegar um alerta. "Tarefa atrasada" e "Resumo diário" também ficam gravados, para o app: nada gera alerta de tarefa atrasada ainda.
- **Resumo do dia.** Aparece com o horário escolhido pela família, no fuso dela. Antes desse horário, a tela mostra o resumo de ontem ("Resumo das 18h · ontem"). Os números são os do `dailySummary`, somados por família, e não por criança como no texto do Figma.
- **Alerta de pendência fecha sozinho.** A migração `20261222000000_alerta_fecha_com_a_pendencia.sql` cria um gatilho: quando a tarefa sai de Aguardando (aprovada, em lote ou não, ou "revisar juntos") ou a troca é decidida ou cancelada, o alerta dela fica visto. Ela também marca os que já tinham ficado para trás. Vale para a web e para o app. O adaptador em memória faz o mesmo.
- **Alerta visto fica no passado.** "Lia enviou "Regar as plantas" para confirmação", e a troca perde o "aguardando você", porque a pendência pode já ter acabado.
- **Ordem e tamanho da lista.** Pedido de ajuda não visto vai para o topo; o resto, do mais novo para o mais antigo, até 30. "Marcar tudo como lido" marca todos os não vistos, mesmo os que não cabem na tela. Não há "marcar como visto" em cada linha, como no Figma da web.
- **Quem fez o quê** fica em `/familia/historico`, com o link "Ver histórico completo" no cartão da Família. Filtros por criança, quem fez (responsável ou criança), tipo de ação e período (7 ou 30 dias, ou desde o início), guardados na URL. Páginas de 30, com "Carregar dias anteriores". A porta `HistoryRepository.list` ganhou esses filtros e o cursor `before` (o id do último registro), nos três lugares.
- **Edições com o antes e o depois.** A linha mostra até duas mudanças de título, horário, data, duração, peças ou custo ("20 min → 25 min"). As ações das crianças (concluir, escolher, pedir ajuda, pedir e cancelar troca, mudar a ordem) entram com o robô delas.
- **Rota protegida.** `/alertas` entrou na lista do proxy; `/familia/historico` já estava coberta por `/familia`.
- **Não testado:** o app com o gatilho novo (o comportamento vem do banco, sem mudança no código do app) e a lembrança de agenda, que depende do agendamento por hora do banco.
