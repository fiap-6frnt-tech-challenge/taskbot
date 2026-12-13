import { addDays, toIsoDate, type Autonomy, type InterfaceMode, type PieceLevel, type SchoolEventKind, type Skill } from '@taskbot/domain';
import { ehNomeDeIcone, type NomeIcone } from '@taskbot/ui-native';

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

export const plural = (n: number, um: string, varios: string) => (n === 1 ? um : varios);

export const icone = (nome: string | undefined): NomeIcone => (nome && ehNomeDeIcone(nome) ? nome : 'estrela');

export function hora(data: Date, fuso: string) {
  return new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: fuso }).format(data);
}

export const horaComH = (data: Date, fuso: string) => hora(data, fuso).replace(':', 'h');

export function quandoFoi(data: Date, hoje: string, fuso: string) {
  const dia = toIsoDate(data, fuso);
  if (dia === hoje) return `às ${hora(data, fuso)}`;
  if (dia === addDays(hoje, -1)) return `ontem às ${hora(data, fuso)}`;
  return `em ${dia.slice(8, 10)}/${dia.slice(5, 7)}`;
}

export function periodoDaSemana(inicio: string, fim: string) {
  const [, mesA, diaA] = inicio.split('-').map(Number);
  const [, mesB, diaB] = fim.split('-').map(Number);
  if (mesA === mesB) return `${diaA} a ${diaB} de ${MESES[mesB! - 1]}`;
  return `${diaA} de ${MESES[mesA! - 1]} a ${diaB} de ${MESES[mesB! - 1]}`;
}

export const HABILIDADES: Record<Skill, string> = {
  estudos: 'Estudos',
  organizacao: 'Organização',
  autocuidado: 'Autocuidado',
  casa: 'Ajudar em casa',
};

export const ORDEM_DAS_HABILIDADES: readonly Skill[] = ['autocuidado', 'organizacao', 'estudos', 'casa'];

export const PECAS: Record<Skill, string> = {
  organizacao: 'Hélice',
  autocuidado: 'Braços',
  estudos: 'Antena',
  casa: 'Coração do peito',
};

export const NIVEIS: Record<InterfaceMode, Record<PieceLevel, string>> = {
  atelie: { 1: 'Rascunho', 2: 'Montado', 3: 'Funcionando', 4: 'Turbo' },
  laboratorio: { 1: 'Protótipo', 2: 'Beta', 3: 'Estável', 4: 'Avançado' },
};

export const INTERFACES: Record<InterfaceMode, string> = {
  atelie: 'Ateliê (6 a 10 anos)',
  laboratorio: 'Laboratório (11 a 18 anos)',
};

export const TIPOS_DE_COMPROMISSO: Record<SchoolEventKind, string> = { prova: 'Prova', entrega: 'Entrega', evento: 'Evento' };

const DIAS_DA_SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export const diaCurto = (dia: string, hoje: string) => (dia === hoje ? 'Hoje' : DIAS_DA_SEMANA[new Date(`${dia}T12:00:00Z`).getUTCDay()]!);

export const AUTONOMIA: Record<Autonomy, string> = {
  sozinho: 'Fez sozinho',
  com_lembrete: 'Com lembrete',
  com_ajuda: 'Com ajuda',
};
