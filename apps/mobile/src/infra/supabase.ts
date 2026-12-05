// SPIKE A — cliente Supabase do app com a sessão guardada no aparelho.
// expo-sqlite/localStorage é o armazenamento que o Supabase indica para o Expo (sem AsyncStorage).
import 'expo-sqlite/localStorage/install';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

export const supabase: SupabaseClient | null =
  url && key
    ? createClient(url, key, {
        auth: { storage: localStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
      })
    : null;

// Renova o token só com o app em primeiro plano (recomendação do Supabase para React Native)
if (supabase) {
  AppState.addEventListener('change', (estado) => {
    if (estado === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}

export interface Perfil {
  id: string;
  name: string;
}

const CHAVE_PERFIS = 'taskbot.perfis';

function exigir() {
  if (!supabase) throw new Error('Sem EXPO_PUBLIC_SUPABASE_*: o spike precisa do Supabase local');
  return supabase;
}

/** Avisa quando a sessão muda; devolve a função que cancela a assinatura. */
export function onSessaoMudou(aviso: () => void) {
  const { data } = exigir().auth.onAuthStateChange(() => setTimeout(aviso, 0));
  return () => data.subscription.unsubscribe();
}

export async function sessaoAtual() {
  const db = exigir();
  const { data } = await db.auth.getSession();
  const sessao = data.session;
  if (!sessao) return { papel: 'nenhum' as const };
  const { data: crianca } = await db.from('children').select('id, name').maybeSingle();
  const anonima = !!sessao.user.is_anonymous;
  return {
    papel: anonima ? (crianca ? ('crianca' as const) : ('anonima' as const)) : ('responsavel' as const),
    uid: sessao.user.id,
    crianca: anonima ? crianca : null,
  };
}

/** Responsável entra e guarda no aparelho os perfis (nome) para a tela "Quem vai usar?". */
export async function entrarComoResponsavel(email: string, senha: string) {
  const db = exigir();
  const { error } = await db.auth.signInWithPassword({ email, password: senha });
  if (error) throw error;
  const { data } = await db.from('children').select('id, name').order('name');
  localStorage.setItem(CHAVE_PERFIS, JSON.stringify(data ?? []));
}

export function perfisNoAparelho(): Perfil[] {
  return JSON.parse(localStorage.getItem(CHAVE_PERFIS) ?? '[]');
}

/** "Entregar para a criança": encerra a sessão do responsável e abre uma anônima. */
export async function entregarParaCrianca() {
  const db = exigir();
  await db.auth.signOut();
  const { error } = await db.auth.signInAnonymously();
  if (error) throw error;
}

export async function vincularPorPin(childId: string, pin: string) {
  const db = exigir();
  const { data, error } = await db.rpc('sign_in_child', { child: childId, pin });
  if (error) throw error;
  return data as { ok: boolean; motivo?: string; tentativas_restantes?: number; bloqueado_ate?: string };
}

export async function tarefasDaSessao() {
  const db = exigir();
  const { data, error } = await db.from('tasks').select('id, title, child_id').order('title');
  if (error) throw error;
  return data;
}

/** Prova de permissão: a sessão da criança tenta aprovar a própria conclusão. */
export async function tentarAprovar() {
  const db = exigir();
  const { data: tarefa } = await db.from('tasks').select('id').limit(1).single();
  const { data: conclusao, error: e1 } = await db.rpc('submit_task', { task: tarefa?.id });
  if (e1) return `submit_task: ${e1.message}`;
  const { error } = await db.rpc('approve_completion', { completion: conclusao.id, level: 'sozinho' });
  return error ? `approve_completion recusado: ${error.message}` : 'APROVOU (falha de segurança!)';
}

export async function sairDaCrianca() {
  const db = exigir();
  await db.rpc('sign_out_child');
  await db.auth.signOut();
}
