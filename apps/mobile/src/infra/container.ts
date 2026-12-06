import { createInMemoryDeps, familiaSouza, lia, theo, responsaveis, tarefasDemo, recompensasDemo, agendaDemo } from '@taskbot/domain/testing';
import { createSupabaseDeps, createTaskbotClient } from '@taskbot/supabase-adapter';

/**
 * Composição (injeção de dependências): mesmos casos de uso da web.
 * Sem variáveis do Supabase, o app roda em modo demonstração com dados em memória.
 */
function build() {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  if (url && key) return { demo: false, deps: createSupabaseDeps(createTaskbotClient(url, key)) };
  return {
    demo: true,
    deps: createInMemoryDeps({
      families: [familiaSouza],
      children: [lia, theo],
      guardians: responsaveis,
      tasks: tarefasDemo,
      rewards: recompensasDemo,
      schoolEvents: agendaDemo,
    }),
  };
}

export const container = build();
export const DEMO_FAMILY_ID = lia.familyId;
export const DEMO_CHILD_ID = lia.id;
