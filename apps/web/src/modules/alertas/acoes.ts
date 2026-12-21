"use server";

import { refresh } from "next/cache";
import { DEFAULT_ALERT_SETTINGS, listAlerts, markAlertRead, saveAlertSettings, type AlertSettings } from "@taskbot/domain";
import { exigirResponsavel } from "@/infra/container";

export type Resposta = { ok: true } | { ok: false; erro: string };

async function executar(acao: (deps: Awaited<ReturnType<typeof exigirResponsavel>>["deps"], familyId: string, guardianId: string) => Promise<unknown>, erro: string): Promise<Resposta> {
  const { deps, responsavel } = await exigirResponsavel("/alertas");
  try {
    await acao(deps, responsavel.familyId, responsavel.id);
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, erro };
  } finally {
    // O contador do menu também muda
    refresh();
  }
}

/** Todos os não vistos, não só os que cabem na tela. */
export async function marcarTudoComoLido(): Promise<Resposta> {
  return executar(async (deps, familyId) => {
    const naoVistos = (await listAlerts(deps, familyId)).filter((a) => !a.readAt);
    await Promise.all(naoVistos.map((a) => markAlertRead(deps, familyId, a.id)));
  }, "Não conseguimos marcar agora. Tente de novo daqui a pouco.");
}

/**
 * Grava a cada mudança. Vem do navegador e vai para um campo JSON: só as chaves conhecidas passam,
 * e o domínio recusa horário ou modo inválido e pedido de ajuda só no resumo.
 */
export async function salvarConfiguracao(configuracao: AlertSettings): Promise<Resposta> {
  const limpa: AlertSettings = {
    summaryTime: configuracao?.summaryTime,
    modes: Object.fromEntries(Object.keys(DEFAULT_ALERT_SETTINGS.modes).map((k) => [k, configuracao?.modes?.[k as keyof AlertSettings["modes"]]])) as AlertSettings["modes"],
  };
  return executar((deps, familyId, guardianId) => saveAlertSettings(deps, familyId, limpa, guardianId), "Não conseguimos salvar agora. Tente de novo daqui a pouco.");
}
