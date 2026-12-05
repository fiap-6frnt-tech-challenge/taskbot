import type { SkillColorKey } from "@taskbot/design-tokens";
import { cx } from "./cx";
import { Icone, type NomeIcone } from "./icone";
import s from "./selos.module.css";

/** Estados gravados e situações calculadas da ocorrência (docs/regras-de-tarefas.md, seção 2). */
export type StatusTarefa =
  | "a_fazer"
  | "em_andamento"
  | "pausada"
  | "pausada_ajuda"
  | "aguardando"
  | "em_revisao"
  | "feita"
  | "adiada"
  | "cancelada"
  | "nao_realizada";

type Tom = "neutro" | "marca" | "feito" | "aguardando" | "ajuda" | "peca";

// Símbolos e cores do Figma (Selo de status). "A fazer" não tem símbolo.
const SELOS: Record<StatusTarefa, { texto: string; simbolo?: string; tom: Tom }> = {
  feita: { texto: "Feito", simbolo: "✓", tom: "feito" },
  aguardando: { texto: "Aguardando confirmação", simbolo: "⏳︎", tom: "aguardando" },
  a_fazer: { texto: "A fazer", tom: "neutro" },
  em_andamento: { texto: "Em andamento", simbolo: "▶︎", tom: "marca" },
  pausada: { texto: "Pausada", simbolo: "⏸︎", tom: "neutro" },
  pausada_ajuda: { texto: "Pausada · pediu ajuda", simbolo: "⏸︎", tom: "ajuda" },
  em_revisao: { texto: "Em revisão", simbolo: "↺", tom: "ajuda" },
  adiada: { texto: "Adiada", simbolo: "→", tom: "neutro" },
  cancelada: { texto: "Cancelada", simbolo: "×", tom: "neutro" },
  nao_realizada: { texto: "Não realizada", simbolo: "○", tom: "neutro" },
};

/** `texto` troca o padrão (ex.: "Adiada para sex"). */
export function SeloStatus({ status, texto }: { status: StatusTarefa; texto?: string }) {
  const selo = SELOS[status];
  return (
    <span className={cx(s.selo, s[selo.tom])}>
      {selo.simbolo && <span aria-hidden="true">{selo.simbolo}</span>}
      {texto ?? selo.texto}
    </span>
  );
}

/** Peças ganhas ("+1 peça"). */
export function SeloPeca({ quantidade }: { quantidade: number }) {
  return (
    <span className={cx(s.selo, s.peca)}>
      +{quantidade} {quantidade === 1 ? "peça" : "peças"}
    </span>
  );
}

const HABILIDADES: Record<SkillColorKey, { nome: string; icone: NomeIcone }> = {
  estudos: { nome: "Estudos", icone: "livro" },
  organizacao: { nome: "Organização", icone: "calendario" },
  autocuidado: { nome: "Autocuidado", icone: "escovaDeDentes" },
  casa: { nome: "Ajudar em casa", icone: "louca" },
};

export function EtiquetaHabilidade({ habilidade }: { habilidade: SkillColorKey }) {
  const h = HABILIDADES[habilidade];
  return (
    <span className={cx(s.etiqueta, s[habilidade])}>
      <Icone nome={h.icone} tamanho={28} />
      {h.nome}
    </span>
  );
}

export type TipoCarimbo = "enviado" | "concluido" | "aprovado";

const CARIMBOS: Record<TipoCarimbo, string> = { enviado: "Enviado", concluido: "Concluído", aprovado: "Aprovado" };

/** Cai e assenta ao aparecer; parado no baixo estímulo. */
export function Carimbo({ tipo }: { tipo: TipoCarimbo }) {
  return <span className={cx(s.carimbo, s[`carimbo_${tipo}`])}>{CARIMBOS[tipo]}</span>;
}

/**
 * Uma pílula por etapa: feitas cheias, a atual com contorno e as próximas no trilho.
 * O texto "Passo 3 de 5" fica na tela que usa a barra; aqui ele só vai para o leitor de tela.
 */
export function BarraDeEtapas({ feitas, total }: { feitas: number; total: number }) {
  const atual = Math.min(feitas + 1, total);
  return (
    <div role="img" aria-label={feitas >= total ? `Todas as ${total} etapas feitas` : `Passo ${atual} de ${total}`} className={s.etapas}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={cx(s.etapa, i < feitas && s.feita, i === feitas && s.atual)} />
      ))}
    </div>
  );
}
