# Alertas e resumo diário

As RPCs de ajuda, envio para confirmação e pedido de troca criam registros em `alerts` na mesma transação da ação. A migração de alertas publica essa tabela no Supabase Realtime. A leitura e a marcação como lido usam a sessão do responsável e a RLS da família.

O domínio expõe `listAlerts`, `markAlertRead`, `dailySummary`, `getAlertSettings` e `saveAlertSettings`. As preferências ficam em `families.alert_settings`: horário do resumo (padrão `18:00`) e modos `na_hora`, `com_som` e `so_resumo` por tipo. Alertas `so_resumo` não aparecem na lista imediata, mas entram no resumo; pedidos de ajuda sempre chegam imediatamente. `dailySummary` calcula tarefas feitas no dia no fuso da família, pendências atuais, pedidos de ajuda do dia, trocas aguardando e eventos escolares de amanhã. O resumo não é gravado nem enviado como notificação agendada.

Um job no banco verifica a agenda a cada hora, no fuso de cada família, e grava um alerta por evento e data. Repetir o job, inclusive após o alerta ter sido lido, não cria outro para o mesmo evento e data. Um evento cadastrado durante o dia pode levar até uma hora para gerar o alerta.

Web e app podem compartilhar `subscribeToFamilyAlerts(clienteAutenticado, familyId, invalidar, onError)`, exportado por `@taskbot/supabase-adapter`. A função chama `invalidar` após a assinatura e a cada mudança; ao reconectar, invalida novamente. Ela retorna uma função para encerrar a assinatura. `subscribeToFamilyChanges` faz o mesmo para as tabelas escolhidas: a fila e o painel assinam também `task_completions`, porque aprovar não grava alerta. A RLS, e não apenas o filtro da assinatura, protege os dados entre famílias.

O antigo `GuardianNotifier` do adaptador Supabase não envia mais broadcast: a criação do alerta é responsabilidade das RPCs. Os fluxos chamam essas RPCs desde o S1-03; as telas e suas consultas ficam nas S2-04 e S3-06. Em memória, o notificador continua criando alertas para o modo de demonstração.

Para conferir as regras SQL com o banco local atualizado, rode `pnpm dlx supabase test db`. O teste `supabase/tests/alertas-e-tempo-real.test.sql` é transacional. `supabase db reset` apaga os dados locais; faça-o somente quando for apropriado para o ambiente.
