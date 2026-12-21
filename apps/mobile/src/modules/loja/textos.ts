import { addDays, DomainError, toIsoDate, type Redemption, type Shop, type ShopOrder } from '@taskbot/domain';
import type { TomDoSelo } from '@taskbot/ui-native';

import { plural } from '@/shared/textos';

const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

const diaDaSemana = (dia: string) => DIAS[new Date(`${dia}T12:00:00Z`).getUTCDay()]!;

export const pecas = (n: number) => `${n} ${plural(n, 'peça', 'peças')}`;

export const faltam = (n: number) => `${plural(n, 'Falta', 'Faltam')} ${pecas(n)}`;

export const tituloDoPedido = ({ reward }: ShopOrder) => reward?.title ?? 'Experiência que saiu da loja';

/** "hoje", "amanhã" ou "sáb, 28", como no Figma. */
export function diaCombinado(dia: string, hoje: string) {
  if (dia === hoje) return 'hoje';
  if (dia === addDays(hoje, 1)) return 'amanhã';
  return `${diaDaSemana(dia)}, ${Number(dia.slice(8))}`;
}

/** "Ter, 25/11 · 35 peças": o dia do pedido e o custo copiado nele. */
export function detalheDoPedido(pedido: Redemption, fuso: string) {
  const dia = toIsoDate(pedido.requestedAt, fuso);
  const semana = diaDaSemana(dia);
  return `${semana[0]!.toUpperCase()}${semana.slice(1)}, ${dia.slice(8)}/${dia.slice(5, 7)} · ${pecas(pedido.cost)}`;
}

export interface EstadoDoPedido {
  selo?: { tom: TomDoSelo; simbolo: string; texto: string };
  mensagem?: string;
}

/** Textos do ADR-002 e da gamificação (seção 12): nada fala em perda. */
export function estadoDoPedido(pedido: Redemption, hoje: string): EstadoDoPedido {
  switch (pedido.status) {
    case 'aguardando':
      return {
        selo: { tom: 'aguardando', simbolo: '⏳︎', texto: 'Aguardando' },
        mensagem: 'Pedido enviado. As peças ficam guardadas até seu responsável responder.',
      };
    case 'combinada':
      return {
        selo: {
          tom: 'feito',
          simbolo: '✓',
          texto: pedido.scheduledFor ? `Combinado para ${diaCombinado(pedido.scheduledFor, hoje)}` : 'Aprovada · combinar dia',
        },
      };
    case 'realizada':
      return { selo: { tom: 'peca', simbolo: '★', texto: 'Realizada' } };
    case 'recusada':
      return { mensagem: 'Agora não. As peças estão livres de novo para outra troca.' };
    case 'cancelada':
      return { mensagem: 'Pedido cancelado. As peças estão livres de novo.' };
  }
}

/** "Você tem 12 peças para usar. 50 estão guardadas no pedido de Passeio no parque." Só com pedido aguardando. */
export function explicacaoDoSaldo({ balance, orders }: Shop) {
  const aguardando = orders.filter((o) => o.redemption.status === 'aguardando');
  const [unico] = aguardando;
  if (!unico) return undefined;
  const onde = aguardando.length > 1 ? `em ${aguardando.length} pedidos` : unico.reward ? `no pedido de ${unico.reward.title}` : 'no seu pedido';
  return `Você tem ${pecas(balance.available)} para usar. ${balance.reserved} ${plural(balance.reserved, 'está guardada', 'estão guardadas')} ${onde}.`;
}

/** Quanto falta, nos detalhes do erro: `faltam` no banco, `missing` no modo demonstração. */
export function faltaNoErro(erro: unknown) {
  if (!(erro instanceof DomainError) || erro.code !== 'saldo_insuficiente') return undefined;
  const falta = erro.details?.faltam ?? erro.details?.missing;
  return typeof falta === 'number' ? falta : 0;
}
