import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export * from "./repositories";
export * from "./mappers";
export * from "./errors";
export * from "./alerts";

/** Cria o cliente Supabase. Web e mobile passam URL e chave pública das variáveis de ambiente. */
export function createTaskbotClient(url: string, anonKey: string, options?: Parameters<typeof createClient>[2]): SupabaseClient {
  return createClient(url, anonKey, options);
}
