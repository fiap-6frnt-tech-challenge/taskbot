import type { CSSProperties, ReactNode } from "react";
import type { SkillColorKey } from "@taskbot/design-tokens";
import { cx } from "./cx";
import { Icone, type NomeIcone } from "./icone";
import type { StatusTarefa } from "./rotina";
import s from "./selos.module.css";

/** `--habilidade` com a cor forte da habilidade, para a faixa, a barra e o nível. */
export const corDaHabilidade = (habilidade: SkillColorKey) => ({ "--habilidade": `var(--habilidade-${habilidade}-forte)` }) as CSSProperties;

export type TomDoSelo = "neutro" | "marca" | "feito" | "aguardando" | "ajuda" | "peca";

// Símbolos e cores do Figma (Selo de status). "A fazer" não tem símbolo.
const SELOS: Record<StatusTarefa, { texto: string; simbolo?: string; tom: TomDoSelo }> = {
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

/** O desenho do selo para outros estados curtos (ex.: "Convite enviado", "Prova"). */
export function Selo({ tom = "neutro", children }: { tom?: TomDoSelo; children: ReactNode }) {
  return <span className={cx(s.selo, s[tom])}>{children}</span>;
}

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

export function SeloDeAjuda() {
  return <span className={cx(s.selo, s.ajuda)}>Pediu ajuda</span>;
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

export type TipoCarimbo = "enviado" | "concluido" | "aprovado" | "desbloqueado";

const CARIMBOS: Record<TipoCarimbo, string> = { enviado: "Enviado", concluido: "Concluído", aprovado: "Aprovado", desbloqueado: "Desbloqueado" };

/** Cai e assenta ao aparecer; parado no baixo estímulo. */
export function Carimbo({ tipo }: { tipo: TipoCarimbo }) {
  return <span className={cx(s.carimbo, s[`carimbo_${tipo}`])}>{CARIMBOS[tipo]}</span>;
}

/**
 * Uma pílula por etapa: feitas cheias, a atual com contorno e as próximas no trilho.
 * O texto "Passo 3 de 5" fica na tela que usa a barra; aqui ele só vai para o leitor de tela.
 */
export function BarraDeEtapas({ feitas, total, habilidade = "estudos" }: { feitas: number; total: number; habilidade?: SkillColorKey }) {
  const atual = Math.min(feitas + 1, total);
  return (
    <div
      role="img"
      aria-label={feitas >= total ? `Todas as ${total} etapas feitas` : `Passo ${atual} de ${total}`}
      className={s.etapas}
      style={corDaHabilidade(habilidade)}
    >
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={cx(s.etapa, i < feitas && s.feita, i === feitas && s.atual)} />
      ))}
    </div>
  );
}
