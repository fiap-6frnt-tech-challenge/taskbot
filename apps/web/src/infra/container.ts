import { createInMemoryDeps, familiaSouza, lia, theo, responsaveis, tarefasDemo, recompensasDemo, agendaDemo } from "@taskbot/domain/testing";
import { createSupabaseDeps, createTaskbotClient } from "@taskbot/supabase-adapter";

/**
 * Composição (injeção de dependências): escolhe o adaptador.
 * Sem variáveis do Supabase, a web roda em modo demonstração com dados em memória.
 */
function build() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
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
export const DEMO_GUARDIAN_ID = responsaveis[0]!.id;
