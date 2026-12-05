-- TaskBot · migração v2, parte 1: valores dos enums (S1-01)
--
-- Os valores ficam num arquivo próprio porque o Postgres não deixa usar, na mesma
-- transação, um valor criado por `add value`, e o Supabase CLI aplica cada arquivo numa
-- transação. A parte 2 usa os valores novos (o padrão `a_fazer`, por exemplo).
--
-- Os renomes mantêm o valor gravado: uma linha `aprovada` passa a ser lida como `feita`.
-- Mudou um enum aqui? Mude o tipo do domínio junto (CompletionStatus no S1-04,
-- RedemptionStatus no S1-06).

-- Ocorrência (ADR-001): a_fazer, em_andamento, pausada, aguardando, em_revisao e feita.
-- `aprovada` vira `feita`, porque a confirmação automática não tem aprovação.
-- Adiada, cancelada e não realizada são calculadas na leitura e não entram no enum.
alter type completion_status rename value 'aprovada' to 'feita';
alter type completion_status add value 'a_fazer' before 'aguardando';
alter type completion_status add value 'em_andamento' before 'aguardando';
alter type completion_status add value 'pausada' before 'aguardando';
alter type completion_status add value 'em_revisao' before 'feita';

-- Troca (ADR-002): aguardando, combinada, realizada, recusada e cancelada.
alter type redemption_status rename value 'pendente' to 'aguardando';
alter type redemption_status rename value 'aprovado' to 'combinada';
alter type redemption_status rename value 'recusado' to 'recusada';
alter type redemption_status add value 'realizada' after 'combinada';
alter type redemption_status add value 'cancelada' after 'recusada';
