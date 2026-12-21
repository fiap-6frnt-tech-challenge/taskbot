-- Preferências da área dos pais, por responsável (S3-07): fonte, tema, contraste, fonte de
-- leitura e baixo estímulo. Vazio = as padrão. Só o próprio responsável edita (política
-- "responsavel: edita o proprio perfil"); a coluna entra na lista de escrita direta.
alter table public.guardians add column preferences jsonb not null default '{}'::jsonb;

grant update (preferences) on public.guardians to authenticated;
