import { DomainError, ageOn, resolveInterfaceMode, type ChildId, type FamilyId, type GuardianId, type InterfaceMode, type RobotColor } from '@taskbot/domain';
import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState, Platform } from 'react-native';

import { armazenamento } from './armazenamento';
import { container } from './container';

/** O que fica no aparelho para "Quem vai usar?": a sessão anônima não lê a lista de crianças (ADR-003). */
export interface Perfil {
  id: ChildId;
  nome: string;
  modo: InterfaceMode;
  /** Na última vez que o responsável usou o aparelho. */
  idade?: number;
  /** Ausente nas listas guardadas por versões anteriores do app. */
  robo?: { nome: string; cor: RobotColor };
}

export type Papel =
  | { tipo: 'carregando' }
  /** Ninguém entrou: telas de acesso. */
  | { tipo: 'nenhum' }
  | { tipo: 'responsavel'; guardianId: GuardianId; familyId: FamilyId }
  | { tipo: 'crianca'; childId: ChildId; expiraEm: Date };

export type FalhaDoAcesso = 'credenciais' | 'sem_familia' | 'muitas_tentativas' | 'indisponivel';
export type ResultadoDoPin = { ok: true } | { ok: false; motivo: 'pin_incorreto' | 'bloqueado' | 'indisponivel' };

interface Sessao {
  papel: Papel;
  perfis: Perfil[];
  entrar(email: string, senha: string): Promise<{ ok: true } | { ok: false; falha: FalhaDoAcesso }>;
  /** Tira o token do responsável do aparelho e abre a sessão anônima da criança. */
  entregarParaCrianca(): Promise<boolean>;
  entrarComoCrianca(childId: ChildId, pin: string): Promise<ResultadoDoPin>;
  /** Volta a "Quem vai usar?": desfaz o vínculo da criança, mas mantém a sessão anônima. */
  trocarDePerfil(): Promise<void>;
  /** Esquece os perfis e sai de qualquer sessão. */
  sairDoAparelho(): Promise<void>;
}

const CHAVE_PERFIS = 'taskbot.perfis';
const CHAVE_CRIANCA = 'taskbot.crianca';
/** Respostas do Auth para um token cuja conta não existe mais. */
const CONTA_APAGADA = new Set(['user_not_found', 'session_not_found']);

function ler<T>(chave: string): T | null {
  try {
    const valor = armazenamento?.getItem(chave);
    return valor ? (JSON.parse(valor) as T) : null;
  } catch {
    return null;
  }
}

function gravar(chave: string, valor: unknown) {
  if (valor === null) armazenamento?.removeItem(chave);
  else armazenamento?.setItem(chave, JSON.stringify(valor));
}

/** A criança guardada no aparelho, enquanto o vínculo vale (12 horas). */
function criancaGuardada(): Papel | null {
  const guardada = ler<{ childId: ChildId; expiraEm: string }>(CHAVE_CRIANCA);
  if (!guardada) return null;
  const expiraEm = new Date(guardada.expiraEm);
  return expiraEm > new Date() ? { tipo: 'crianca', childId: guardada.childId, expiraEm } : null;
}

async function responsavelDaConta(userId: string): Promise<Papel | null> {
  const guardian = await container.deps.guardians.findById(userId);
  return guardian ? { tipo: 'responsavel', guardianId: guardian.id, familyId: guardian.familyId } : null;
}

async function papelInicial(): Promise<Papel> {
  const { cliente } = container;
  if (!cliente) return criancaGuardada() ?? { tipo: 'nenhum' };
  const { data } = await cliente.auth.getSession();
  const user = data.session?.user;
  if (user && !user.is_anonymous) return (await responsavelDaConta(user.id).catch(() => null)) ?? { tipo: 'nenhum' };
  return (user && criancaGuardada()) || { tipo: 'nenhum' };
}

/** A sessão anônima da criança. Se houver outra (a do responsável), ela sai antes. */
async function garantirSessaoAnonima() {
  const { cliente } = container;
  if (!cliente) return;
  const { data } = await cliente.auth.getSession();
  if (data.session?.user.is_anonymous) return;
  if (data.session) await cliente.auth.signOut({ scope: 'local' });
  const { error } = await cliente.auth.signInAnonymously();
  if (error) throw error;
}

async function buscarPerfis(familyId: FamilyId): Promise<Perfil[] | null> {
  const criancas = await container.deps.children.listByFamily(familyId).catch(() => null);
  const hoje = new Date();
  return (
    criancas?.map((c) => ({
      id: c.id,
      nome: c.name,
      modo: resolveInterfaceMode(c, hoje),
      idade: ageOn(c.birthDate, hoje),
      robo: { nome: c.robotName, cor: c.robotColor },
    })) ?? null
  );
}

const Contexto = createContext<Sessao | null>(null);

/**
 * Quem está usando o aparelho (ADR-003): responsável com e-mail e senha, ou a criança numa sessão
 * anônima vinculada ao perfil por PIN. O papel decide as rotas; o banco confere de novo (RLS).
 */
export function ProvedorDeSessao({ children }: { children: ReactNode }) {
  const [papel, setPapel] = useState<Papel>({ tipo: 'carregando' });
  const [perfis, setPerfis] = useState<Perfil[]>(() => ler<Perfil[]>(CHAVE_PERFIS) ?? []);

  const atualizarPerfis = useCallback(async (familyId: FamilyId) => {
    const lista = await buscarPerfis(familyId);
    if (!lista) return;
    gravar(CHAVE_PERFIS, lista);
    setPerfis(lista);
  }, []);

  useEffect(() => {
    papelInicial()
      .catch((): Papel => ({ tipo: 'nenhum' }))
      .then(setPapel);
  }, []);

  // Renova o token só com o app aberto (padrão do Supabase para React Native)
  useEffect(() => {
    const { cliente } = container;
    if (!cliente || Platform.OS === 'web') return;
    const assinatura = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') void cliente.auth.startAutoRefresh();
      else void cliente.auth.stopAutoRefresh();
    });
    return () => assinatura.remove();
  }, []);

  // Vínculo vencido volta a "Quem vai usar?". O timer cobre o app aberto; a volta do segundo plano, o AppState.
  const expiraEm = papel.tipo === 'crianca' ? papel.expiraEm.getTime() : null;
  useEffect(() => {
    if (expiraEm === null) return;
    const conferir = () => {
      if (Date.now() >= expiraEm) {
        gravar(CHAVE_CRIANCA, null);
        setPapel({ tipo: 'nenhum' });
      }
    };
    const timer = setTimeout(conferir, Math.min(expiraEm - Date.now(), 2 ** 31 - 1));
    const assinatura = AppState.addEventListener('change', (estado) => estado === 'active' && conferir());
    return () => {
      clearTimeout(timer);
      assinatura.remove();
    };
  }, [expiraEm]);

  const entrar = useCallback<Sessao['entrar']>(async (email, senha) => {
    let novo: Papel | null;
    if (container.demo) {
      const r = container.responsavel;
      novo = { tipo: 'responsavel', guardianId: r.id, familyId: r.familyId };
    } else {
      const { cliente } = container;
      const { data, error } = await cliente.auth.signInWithPassword({ email, password: senha });
      if (error) {
        if (error.code === 'over_request_rate_limit') return { ok: false, falha: 'muitas_tentativas' };
        return { ok: false, falha: !error.status || error.status >= 500 ? 'indisponivel' : 'credenciais' };
      }
      novo = await responsavelDaConta(data.user.id).catch(() => null);
      // A conta existe, mas a família é criada na web (o cadastro no app é P2)
      if (!novo) {
        await cliente.auth.signOut({ scope: 'local' });
        return { ok: false, falha: 'sem_familia' };
      }
    }
    if (novo.tipo !== 'responsavel') return { ok: false, falha: 'indisponivel' };
    await atualizarPerfis(novo.familyId);
    gravar(CHAVE_CRIANCA, null);
    setPapel(novo);
    return { ok: true };
  }, [atualizarPerfis]);

  const familiaDoResponsavel = papel.tipo === 'responsavel' ? papel.familyId : null;
  const entregarParaCrianca = useCallback(async () => {
    // Crianças cadastradas ou editadas na web depois do login; a sessão anônima não lê a lista
    if (familiaDoResponsavel) await atualizarPerfis(familiaDoResponsavel);
    try {
      await garantirSessaoAnonima();
    } catch {
      return false;
    }
    setPapel({ tipo: 'nenhum' });
    return true;
  }, [atualizarPerfis, familiaDoResponsavel]);

  const entrarComoCrianca = useCallback<Sessao['entrarComoCrianca']>(async (childId, pin) => {
    try {
      await garantirSessaoAnonima();
      const r = await container.deps.childSession.signIn(childId, pin);
      if (!r.ok) return { ok: false, motivo: 'pin_incorreto' };
      gravar(CHAVE_CRIANCA, { childId: r.childId, expiraEm: r.expiresAt.toISOString() });
      setPapel({ tipo: 'crianca', childId: r.childId, expiraEm: r.expiresAt });
      return { ok: true };
    } catch (erro) {
      if (erro instanceof DomainError && erro.code === 'pin_bloqueado') return { ok: false, motivo: 'bloqueado' };
      return { ok: false, motivo: 'indisponivel' };
    }
  }, []);

  const trocarDePerfil = useCallback(async () => {
    gravar(CHAVE_CRIANCA, null);
    setPapel({ tipo: 'nenhum' });
    // Sem internet, o vínculo vence sozinho em 12 horas
    await container.deps.childSession.signOut().catch(() => undefined);
  }, []);

  const sairDoAparelho = useCallback(async () => {
    gravar(CHAVE_PERFIS, null);
    gravar(CHAVE_CRIANCA, null);
    setPerfis([]);
    setPapel({ tipo: 'nenhum' });
    await container.deps.childSession.signOut().catch(() => undefined);
    await container.cliente?.auth.signOut({ scope: 'local' });
  }, []);

  // Excluir ou restaurar o perfil apaga a conta desta sessão. Os perfis guardados podem não existir mais:
  // o aparelho volta ao login. Sem internet, o erro é outro e nada muda.
  const criancaDaSessao = papel.tipo === 'crianca' ? papel.childId : null;
  useEffect(() => {
    const { cliente } = container;
    if (!cliente || criancaDaSessao === null) return;
    const conferir = async () => {
      const { error } = await cliente.auth.getUser();
      if (error && CONTA_APAGADA.has(error.code ?? '')) await sairDoAparelho();
    };
    void conferir();
    const intervalo = setInterval(() => void conferir(), 60_000);
    const assinatura = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') void conferir();
    });
    return () => {
      clearInterval(intervalo);
      assinatura.remove();
    };
  }, [criancaDaSessao, sairDoAparelho]);

  const valor = useMemo<Sessao>(
    () => ({ papel, perfis, entrar, entregarParaCrianca, entrarComoCrianca, trocarDePerfil, sairDoAparelho }),
    [papel, perfis, entrar, entregarParaCrianca, entrarComoCrianca, trocarDePerfil, sairDoAparelho],
  );
  return <Contexto value={valor}>{children}</Contexto>;
}

export function useSessao(): Sessao {
  const sessao = use(Contexto);
  if (!sessao) throw new Error('useSessao fora do ProvedorDeSessao');
  return sessao;
}

/** A criança da sessão. Só nas telas do grupo (crianca): o layout dele não renderiza nada sem ela. */
export function useCriancaDaSessao(): ChildId {
  const { papel } = useSessao();
  if (papel.tipo !== 'crianca') throw new Error('Sem sessão de criança');
  return papel.childId;
}

/** O responsável e a família. Só nas telas do grupo (pais), com o mesmo cuidado no layout. */
export function useResponsavelDaSessao(): { guardianId: GuardianId; familyId: FamilyId } {
  const { papel } = useSessao();
  if (papel.tipo !== 'responsavel') throw new Error('Sem sessão de responsável');
  return { guardianId: papel.guardianId, familyId: papel.familyId };
}
