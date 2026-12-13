import type { ApprovedItem, Autonomy, AwaitingItem } from '@taskbot/domain';
import { spacing } from '@taskbot/design-tokens';
import { AlternadorSegmentado, AUTONOMIAS, Botao, Carimbo, Icone, Texto, textoDePecas } from '@taskbot/ui-native';
import { StyleSheet, View } from 'react-native';

import { AUTONOMIA, HABILIDADES, hora, icone, PECAS, quandoFoi } from '@/shared/textos';

interface AprovacaoProps {
  item: AwaitingItem;
  hoje: string;
  fuso: string;
  autonomia: Autonomy;
  onAutonomia: (autonomia: Autonomy) => void;
  acao?: 'aprovando' | 'revisando';
  bloqueada: boolean;
  onAprovar: () => void;
  onRevisar: () => void;
}

// Figma: Pais · Fila de confirmação · App 390 ("Aprovação (mobile)")
export function Aprovacao({ item, hoje, fuso, autonomia, onAutonomia, acao, bloqueada, onAprovar, onRevisar }: AprovacaoProps) {
  const { occurrence: o } = item;
  const nome = `${item.title} · ${item.childName}`;
  const detalhe = [
    o.submittedAt ? `Enviada ${quandoFoi(o.submittedAt, hoje, fuso)}` : null,
    textoDePecas(o.pieces),
    `${HABILIDADES[o.skill]} (${PECAS[o.skill]})`,
    o.helpRequested ? 'Pediu ajuda' : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <View style={styles.aprovacao}>
      <View style={styles.cabeca}>
        <Icone nome={icone(item.icon)} tamanho={44} />
        <View style={styles.textos}>
          <Texto papel="corpoForte">{nome}</Texto>
          <Texto papel="legenda" cor="textoSuave">
            {detalhe}
          </Texto>
        </View>
      </View>
      <AlternadorSegmentado legenda={`Como foi: ${nome}`} ocultarLegenda compacto opcoes={AUTONOMIAS} valor={autonomia} onMudar={onAutonomia} />
      <View style={styles.botoes}>
        {item.canReview && (
          <Botao
            estilo="fantasma"
            carregando={acao === 'revisando'}
            disabled={bloqueada && acao !== 'revisando'}
            onPress={onRevisar}
            accessibilityLabel={`Revisar juntos: ${nome}`}
            style={styles.botao}>
            {acao === 'revisando' ? 'Devolvendo…' : 'Revisar juntos'}
          </Botao>
        )}
        <Botao
          icone={<Icone nome="check" />}
          carregando={acao === 'aprovando'}
          disabled={bloqueada && acao !== 'aprovando'}
          onPress={onAprovar}
          accessibilityLabel={`Aprovar como ${AUTONOMIA[autonomia]}: ${nome}`}
          style={styles.botao}>
          {acao === 'aprovando' ? 'Aprovando…' : 'Aprovar'}
        </Botao>
      </View>
    </View>
  );
}

interface AprovadaProps {
  item: ApprovedItem;
  fuso: string;
  recente: boolean;
  podeDesfazer: boolean;
  desfazendo: boolean;
  bloqueada: boolean;
  onDesfazer: () => void;
}

export function Aprovada({ item, fuso, recente, podeDesfazer, desfazendo, bloqueada, onDesfazer }: AprovadaProps) {
  const { occurrence: o } = item;
  const nome = `${item.title} · ${item.childName}`;
  const detalhe = [`Aprovada por ${item.approverName}${o.approvedAt ? ` às ${hora(o.approvedAt, fuso)}` : ''}`, o.autonomy ? AUTONOMIA[o.autonomy] : null]
    .filter(Boolean)
    .join(' · ');
  return (
    <View style={styles.aprovada}>
      <Icone nome={icone(item.icon)} tamanho={36} />
      <View style={styles.textos}>
        <Texto papel="corpoForte">{nome}</Texto>
        <Texto papel="legenda" cor="textoSuave">
          {detalhe}
        </Texto>
        {recente && (
          <View style={styles.carimbo}>
            <Carimbo tipo="aprovado" />
          </View>
        )}
      </View>
      {podeDesfazer && (
        <Botao
          estilo="fantasma"
          tamanho="mini"
          carregando={desfazendo}
          disabled={bloqueada && !desfazendo}
          onPress={onDesfazer}
          accessibilityLabel={`Desfazer aprovação: ${nome}`}>
          {desfazendo ? 'Desfazendo…' : 'Desfazer'}
        </Botao>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  aprovacao: { gap: spacing[3], paddingVertical: spacing[4] },
  cabeca: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  textos: { flex: 1, gap: 2 },
  botoes: { flexDirection: 'row', gap: spacing[3] },
  botao: { flex: 1 },
  aprovada: { flexDirection: 'row', alignItems: 'center', gap: spacing[3], paddingVertical: spacing[3] },
  carimbo: { alignSelf: 'flex-start', marginTop: spacing[1] },
});
