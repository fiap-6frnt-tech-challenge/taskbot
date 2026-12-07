import type { ItemDeNavegacao } from "@taskbot/ui";

/** Destinos da área dos pais, na ordem do Mapa de navegação do Figma. As rotas seguem os nomes dos módulos. */
export const ITENS_DOS_PAIS = [
  { href: "/painel", rotulo: "Painel da semana", rotuloCurto: "Painel", icone: "grafico" },
  { href: "/fila", rotulo: "Fila de confirmação", rotuloCurto: "Fila", icone: "check" },
  { href: "/trocas", rotulo: "Trocas e extrato", rotuloCurto: "Trocas", icone: "presente" },
  { href: "/tarefas", rotulo: "Tarefas", icone: "ferramentas" },
  { href: "/recompensas", rotulo: "Recompensas", rotuloCurto: "Prêmios", icone: "ingresso" },
  { href: "/agenda", rotulo: "Agenda escolar", rotuloCurto: "Agenda", icone: "escola" },
  { href: "/familia", rotulo: "Família", icone: "familia" },
  { href: "/alertas", rotulo: "Alertas", icone: "sino" },
  { href: "/preferencias", rotulo: "Preferências", rotuloCurto: "Ajustes", icone: "acessibilidade" },
] as const satisfies readonly ItemDeNavegacao[];

export type DestinoDosPais = (typeof ITENS_DOS_PAIS)[number]["href"];

/** Abas do celular; os demais destinos ficam em "Mais". */
export const ABAS_DOS_PAIS: readonly DestinoDosPais[] = ["/painel", "/fila", "/tarefas", "/familia"];
