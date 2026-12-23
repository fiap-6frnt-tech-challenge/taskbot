-- S3-03 · Revisão de segurança: o que a revisão conferiu e os outros testes não cobriam.
-- Lê o catálogo do banco, então uma migração nova que quebre uma regra falha aqui.
begin;
create extension if not exists pgtap with schema extensions;
select plan(6);

select is_empty(
  $$ select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'v'
        and not coalesce(reloptions::text ~ 'security_invoker=(true|on)', false) $$,
  'toda view lê com a RLS de quem consulta');
select is_empty(
  $$ select p.oid::regprocedure::text from pg_proc p
      where p.pronamespace in ('public'::regnamespace, 'private'::regnamespace)
        and not coalesce(p.proconfig::text like '%search_path=%', false) $$,
  'toda função tem search_path fixo');
select is_empty(
  $$ select p.oid::regprocedure::text from pg_proc p
      where p.pronamespace = 'private'::regnamespace
        and (has_function_privilege('anon', p.oid, 'execute') or has_function_privilege('authenticated', p.oid, 'execute')) $$,
  'função interna não é chamada pela API');
select is_empty(
  $$ select table_name::text, privilege_type::text from information_schema.role_table_grants where grantee = 'anon' and table_schema = 'public' $$,
  'sem sessão, nenhuma tabela é lida nem gravada');
select is_empty(
  $$ select table_name::text, privilege_type::text from information_schema.role_table_grants
      where grantee = 'authenticated' and table_schema = 'public' and table_name in ('child_balances', 'child_skill_xp')
        and privilege_type <> 'SELECT' $$,
  'as views só servem para leitura');
select is_empty(
  $$ select tablename::text, policyname::text from pg_policies
      where schemaname = 'public'
        and (roles <> '{authenticated}' or coalesce(qual, with_check) = 'true') $$,
  'toda política exige sessão e tem condição');

select * from finish();
rollback;
