import type { SkillColorKey } from "@taskbot/design-tokens";
import { cx } from "./cx";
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

type Tom = "marca" | "feito" | "aguardando" | "ajuda" | "neutro";

const SELOS: Record<StatusTarefa, { texto: string; simbolo: string; tom: Tom }> = {
  a_fazer: { texto: "A fazer", simbolo: "○", tom: "marca" },
  em_andamento: { texto: "Em andamento", simbolo: "▶", tom: "marca" },
  pausada: { texto: "Pausada", simbolo: "❚❚", tom: "aguardando" },
  pausada_ajuda: { texto: "Pausada · pediu ajuda", simbolo: "✋\uFE0E", tom: "ajuda" },
  aguardando: { texto: "Aguardando confirmação", simbolo: "⏳\uFE0E", tom: "aguardando" },
  em_revisao: { texto: "Em revisão", simbolo: "↻", tom: "marca" },
  feita: { texto: "Feito", simbolo: "✓", tom: "feito" },
  adiada: { texto: "Adiada", simbolo: "→", tom: "neutro" },
  cancelada: { texto: "Cancelada", simbolo: "✕", tom: "neutro" },
  nao_realizada: { texto: "Não realizada", simbolo: "–", tom: "neutro" },
};

/** Símbolo e texto, nunca só cor. `texto` troca o padrão (ex.: "Adiada para sex"). */
export function SeloStatus({ status, texto }: { status: StatusTarefa; texto?: string }) {
  const selo = SELOS[status];
  return (
    <span className={cx(s.selo, s[selo.tom])}>
      <span aria-hidden="true">{selo.simbolo}</span>
      {texto ?? selo.texto}
    </span>
  );
}

const HABILIDADES: Record<SkillColorKey, string> = {
  estudos: "Estudos",
  organizacao: "Organização",
  autocuidado: "Autocuidado",
  casa: "Casa",
};

/** A cor forte da habilidade fica no marcador; o texto usa a cor do texto. */
export function EtiquetaHabilidade({ habilidade }: { habilidade: SkillColorKey }) {
  return (
    <span className={cx(s.etiqueta, s[habilidade])}>
      <span aria-hidden="true" className={s.marcador} />
      {HABILIDADES[habilidade]}
    </span>
  );
}

export type TipoCarimbo = "enviado" | "concluido" | "aprovado";

const CARIMBOS: Record<TipoCarimbo, { texto: string; tom: Tom }> = {
  enviado: { texto: "Enviado", tom: "aguardando" },
  concluido: { texto: "Concluído", tom: "feito" },
  aprovado: { texto: "Aprovado", tom: "feito" },
};

/** Cai e assenta ao aparecer; parado no baixo estímulo. */
export function Carimbo({ tipo }: { tipo: TipoCarimbo }) {
  const carimbo = CARIMBOS[tipo];
  return <span className={cx(s.carimbo, s[carimbo.tom])}>{carimbo.texto}</span>;
}

/** "Passo 3 de 5" com a barra de etapas. `atual` começa em 1. */
export function BarraDeEtapas({ atual, total }: { atual: number; total: number }) {
  return (
    <div className={s.etapas}>
      <p className={s.etapasTexto}>
        Passo {atual} de {total}
      </p>
      <div aria-hidden="true" className={s.segmentos}>
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={cx(s.segmento, i < atual && s.cheio)} />
        ))}
      </div>
    </div>
  );
}
