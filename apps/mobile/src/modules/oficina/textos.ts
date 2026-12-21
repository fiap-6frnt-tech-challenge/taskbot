import { levelProgress, toIsoDate, type EarnedAchievement, type InterfaceMode, type PieceLevel, type RobotPiece, type Skill, type Workshop } from '@taskbot/domain';
import {
  ESTAGIOS, FAMILIA_EM_EQUIPE, HABILIDADES_DO_ROBO, NOMES_DOS_NIVEIS, numeroDaPatente, ORDEM_DAS_RARAS, PECAS_DO_ROBO, PECAS_RARAS,
  TITULOS_DAS_PATENTES, type PecaRaraDoRobo,
} from '@taskbot/ui-native';

import { plural } from '@/shared/textos';

// A vitrine do Figma começa pela Hélice; a árvore do Laboratório segue ORDEM_DAS_HABILIDADES, como no Figma
export const ORDEM_DAS_PECAS: readonly Skill[] = ['organizacao', 'autocuidado', 'estudos', 'casa'];

export const pecas = (n: number) => `${n} ${plural(n, 'peça', 'peças')}`;

export function pecasEmOrdem(pieces: readonly RobotPiece[]) {
  return ORDEM_DAS_PECAS.map((skill) => pieces.find((p) => p.skill === skill)).filter((p) => p !== undefined);
}

export const rarasGanhas = (oficina: Workshop): PecaRaraDoRobo[] =>
  ORDEM_DAS_RARAS.filter((rara) => oficina.achievements.some((a) => a.kind === 'rara' && a.piece === rara));

const emLista = (itens: string[]) => (itens.length > 1 ? `${itens.slice(0, -1).join(', ')} e ${itens.at(-1)}` : itens.join(''));

/** "Faísca, estágio Funcionando. Hélice Turbo, Braços Funcionando, Antena Montado, Coração do peito Funcionando. 46 peças". */
export function descricaoDoRobo(oficina: Workshop) {
  const { robot, stage, balance } = oficina;
  const nomes = ESTAGIOS[robot.mode];
  const pecasDoRobo = pecasEmOrdem(robot.pieces).map((p) => `${PECAS_DO_ROBO[p.skill]} ${nomes[p.level]}`).join(', ');
  const raras = rarasGanhas(oficina).map((rara) => PECAS_RARAS[rara].nome.toLowerCase());
  const comRaras = raras.length ? ` Com ${emLista(raras)}.` : '';
  return `${robot.name}, estágio ${nomes[stage]}. ${pecasDoRobo}.${comRaras} ${pecas(balance.available)}`;
}

/** "Patente de Lia · 12/11", na data da família. */
export function assinatura(nome: string, ganhaEm: Date, fuso: string) {
  const dia = toIsoDate(ganhaEm, fuso);
  return `Patente de ${nome} · ${dia.slice(8, 10)}/${dia.slice(5, 7)}`;
}

/** Linha da celebração: a mesma conquista vira patente no Ateliê e página do manual no Laboratório. */
export function nomeDaConquista(conquista: EarnedAchievement, modo: InterfaceMode) {
  if (conquista.kind === 'nivel') {
    const { skill, level, number } = conquista;
    return modo === 'atelie'
      ? `Patente ${numeroDaPatente(number)} · ${TITULOS_DAS_PATENTES[skill][level]}`
      : `Manual · ${HABILIDADES_DO_ROBO[skill]} · Nv ${level} · ${NOMES_DOS_NIVEIS[skill][level]}`;
  }
  if (conquista.kind === 'rara') return `Peça rara · ${PECAS_RARAS[conquista.piece].nome}`;
  return `Selo de família · ${tituloDoSelo(conquista)}`;
}

export function tituloDoSelo(selo: EarnedAchievement) {
  if (selo.key === 'selo:familia_em_equipe') return FAMILIA_EM_EQUIPE.titulo;
  return selo.kind === 'selo' && selo.reward ? selo.reward.title : 'Experiência em família';
}

export const textoDoProgresso = (atual: number, meta: number) => `${atual}/${meta} XP`;

/** Próximo nível de cada peça, ainda guardado: a patente secreta ou a página bloqueada. */
export function proximosNiveis(oficina: Workshop) {
  return ORDEM_DAS_PECAS.flatMap((skill) => {
    const ganho = Math.max(1, ...oficina.achievements.flatMap((a) => (a.kind === 'nivel' && a.skill === skill ? [a.level] : [])));
    return ganho < 4 ? [{ skill, level: (ganho + 1) as PieceLevel }] : [];
  });
}

/** Modo simples: a peça mais perto do próximo nível. Com as 4 no Nv 4, nenhuma. */
export function proximaPeca(pieces: readonly RobotPiece[]) {
  return pecasEmOrdem(pieces)
    .flatMap((peca) => {
      const progresso = levelProgress(peca.xp, peca.level);
      return progresso ? [{ peca, progresso }] : [];
    })
    .sort((a, b) => b.progresso.current - a.progresso.current)[0];
}

/** Percentual "por conta própria" das 4 habilidades nas últimas 4 semanas. */
export function porContaPropria(pieces: readonly RobotPiece[]) {
  const dominios = pieces.flatMap((p) => (p.mastery ? [p.mastery] : []));
  const total = dominios.reduce((soma, d) => soma + d.total, 0);
  return total ? `${Math.round((dominios.reduce((soma, d) => soma + d.own, 0) / total) * 100)}%` : '—';
}
