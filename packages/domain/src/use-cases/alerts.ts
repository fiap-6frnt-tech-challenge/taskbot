import { DEFAULT_ALERT_SETTINGS, type AlertMode, type AlertPreferenceKind, type AlertSettings, type FamilyId, type GuardianId } from "../entities";
import { DomainError } from "../errors";
import type { AlertRepository, Clock, FamilyRepository } from "../ports";

export interface AlertDeps { alerts: AlertRepository; families: FamilyRepository; clock: Clock }

const kinds: AlertPreferenceKind[] = ["ajuda", "aguardando", "troca", "agenda", "atrasada", "resumo"];
const modes: AlertMode[] = ["na_hora", "com_som", "so_resumo"];

export function normalizeAlertSettings(settings?: Partial<AlertSettings> | null): AlertSettings {
  const configured: Partial<Record<AlertPreferenceKind, AlertMode>> = settings?.modes ?? {};
  const result = { summaryTime: settings?.summaryTime ?? "18:00", modes: { ...DEFAULT_ALERT_SETTINGS.modes } };
  for (const kind of kinds) {
    const mode = configured[kind];
    if (mode && modes.includes(mode)) result.modes[kind] = mode;
  }
  // Pedidos de ajuda sempre chegam imediatamente.
  if (result.modes.ajuda === "so_resumo") result.modes.ajuda = "na_hora";
  return result;
}

export async function getAlertSettings(deps: AlertDeps, familyId: FamilyId): Promise<AlertSettings> {
  const settings = await deps.alerts.getSettings(familyId);
  if (settings === null) throw new DomainError("nao_encontrado", "Família não encontrada");
  return normalizeAlertSettings(settings);
}

export async function saveAlertSettings(deps: AlertDeps, familyId: FamilyId, settings: AlertSettings, guardianId?: GuardianId): Promise<void> {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(settings.summaryTime) || kinds.some(kind => !modes.includes(settings.modes[kind])) || settings.modes.ajuda === "so_resumo") {
    throw new DomainError("dados_invalidos", "Preferências de alerta inválidas");
  }
  await deps.alerts.saveSettings(familyId, settings, guardianId);
}

export async function listAlerts(deps: AlertDeps, familyId: FamilyId) {
  const [settings, alerts] = await Promise.all([getAlertSettings(deps, familyId), deps.alerts.list(familyId)]);
  return alerts.filter(alert => alert.kind === "ajuda" || settings.modes[alert.kind] !== "so_resumo");
}

export async function markAlertRead(deps: AlertDeps, familyId: FamilyId, alertId: string): Promise<void> {
  await deps.alerts.markRead(familyId, alertId, deps.clock.now());
}

export async function dailySummary(deps: AlertDeps, familyId: FamilyId, date: string) {
  const [family, settings] = await Promise.all([deps.families.findById(familyId), getAlertSettings(deps, familyId)]);
  if (!family) throw new DomainError("nao_encontrado", "Família não encontrada");
  const summary = await deps.alerts.summary(familyId, date, family.timezone);
  return { ...summary, settings };
}
