"use server";

import { refresh } from "next/cache";
import {
  DEFAULT_GUARDIAN_PREFERENCES,
  DEFAULT_PREFERENCES,
  updateChild,
  updateGuardianPreferences,
  updatePreferences,
  type AccessibilityPreferences,
  type GuardianPreferences,
} from "@taskbot/domain";
import { exigirResponsavel } from "@/infra/container";
import { lerInterface } from "@/shared/crianca/formulario";

/** "responsaveis" ou o id da criança. */
export type Perfil = string;
export type Resposta = { ok: true } | { ok: false; erro: string };

const INDISPONIVEL = "Não conseguimos salvar agora. Tente de novo daqui a pouco.";

async function executar(acao: (guardianId: string, deps: Awaited<ReturnType<typeof exigirResponsavel>>["deps"]) => Promise<unknown>): Promise<Resposta> {
  const { deps, responsavel } = await exigirResponsavel("/preferencias");
  try {
    await acao(responsavel.id, deps);
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, erro: INDISPONIVEL };
  } finally {
    // As do responsável valem no layout da área dos pais; as da criança, no histórico da família
    refresh();
  }
}

/** Grava a cada mudança: só os campos que mudaram. */
export async function salvarPreferencias(perfil: Perfil, mudancas: Partial<AccessibilityPreferences>): Promise<Resposta> {
  return executar((guardianId, deps) =>
    perfil === "responsaveis"
      ? updateGuardianPreferences(deps, { guardianId, changes: mudancas as Partial<GuardianPreferences> })
      : updatePreferences(deps, { guardianId, childId: perfil, changes: mudancas }),
  );
}

export async function salvarInterface(childId: string, valor: string): Promise<Resposta> {
  return executar((guardianId, deps) => updateChild(deps, { guardianId, childId, changes: { interfaceOverride: lerInterface(valor) } }));
}

/** Volta tudo ao padrão; na criança, a interface volta a seguir a idade. */
export async function restaurarPadrao(perfil: Perfil): Promise<Resposta> {
  return executar(async (guardianId, deps) => {
    if (perfil === "responsaveis") return updateGuardianPreferences(deps, { guardianId, changes: DEFAULT_GUARDIAN_PREFERENCES });
    await updatePreferences(deps, { guardianId, childId: perfil, changes: DEFAULT_PREFERENCES });
    await updateChild(deps, { guardianId, childId: perfil, changes: { interfaceOverride: undefined } });
  });
}
