import "server-only";
import { cookies } from "next/headers";
import { toIsoDate, type Clock } from "@taskbot/domain";
import { configDoSupabase } from "./supabase";

const COOKIE_DO_RELOGIO = "taskbot-e2e-agora";

export async function relogioDoE2E(): Promise<Clock | null> {
  const config = configDoSupabase();
  if (process.env.TASKBOT_E2E !== "1" || !config || !["127.0.0.1", "localhost"].includes(new URL(config.url).hostname)) return null;
  const agora = new Date((await cookies()).get(COOKIE_DO_RELOGIO)?.value ?? "");
  if (Number.isNaN(agora.getTime())) return null;
  return { now: () => new Date(agora), today: (fuso) => toIsoDate(agora, fuso) };
}
