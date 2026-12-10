import { createInMemoryDeps, familiaSouza, lia, theo, responsaveis, tarefasDemo, recompensasDemo, agendaDemo, lancamentosDemo, ocorrenciasDemo } from '@taskbot/domain/testing';
import { createSupabaseDeps, createTaskbotClient } from '@taskbot/supabase-adapter';

import { armazenamento } from './armazenamento';

/** PIN da Lia e do Theo no modo demonstração (o mesmo das histórias do Storybook). */
export const PIN_DA_DEMONSTRACAO = '1234';


/**
 * Composição (injeção de dependências): mesmos casos de uso da web, com um cliente Supabase só,
 * de sessão persistida no aparelho (ADR-003). Criança e família vêm da sessão (`infra/sessao`).
 * Sem variáveis do Supabase, o app roda em modo demonstração com dados em memória.
 */
function build() {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  if (url && key) {
    const cliente = createTaskbotClient(url, key, {
      auth: { storage: armazenamento, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
    });
    return { demo: false as const, cliente, deps: createSupabaseDeps(cliente) };
  }
  return {
    demo: true as const,
    cliente: null,
    responsavel: responsaveis[0]!,
    deps: createInMemoryDeps({
      families: [familiaSouza],
      children: [lia, theo],
      guardians: responsaveis,
      tasks: tarefasDemo,
      rewards: recompensasDemo,
      schoolEvents: agendaDemo,
      // Saldo e pontos de partida do roteiro (12 e 30 peças; 90 e 40 pontos)
      ledger: lancamentosDemo,
      occurrences: ocorrenciasDemo,
      pins: { [lia.id]: PIN_DA_DEMONSTRACAO, [theo.id]: PIN_DA_DEMONSTRACAO },
    }),
  };
}

export const container = build();
