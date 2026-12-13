import { pillRadius, spacing } from '@taskbot/design-tokens';
import { Botao, Dialogo, Icone, Logo, Mascote, Texto, estiloDaFonte, fundoPressionado, sombra, useAnelDeFoco, useTokens } from '@taskbot/ui-native';
import { Redirect, useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSessao } from '@/infra/sessao';
import { LARGURA_MAXIMA } from '@/shared/layout';

const BALOO = estiloDaFonte('Baloo 2', 800);
const AREA = { atelie: 'Ateliê', laboratorio: 'Laboratório' } as const;

/** Figma: Acesso · Quem vai usar (App). A lista vem do aparelho, guardada no login do responsável. */
export function QuemVaiUsarScreen() {
  const cores = useTokens();
  const router = useRouter();
  const { perfis, sairDoAparelho } = useSessao();
  const [confirmarSaida, setConfirmarSaida] = useState(false);

  // Sem perfis no aparelho, um responsável precisa entrar primeiro
  if (perfis.length === 0) return <Redirect href="/entrar" />;

  return (
    <SafeAreaView style={[styles.tela, { backgroundColor: cores.fundo }]}>
      <ScrollView contentContainerStyle={styles.conteudo}>
        <View style={styles.logo}>
          <Logo altura={34} />
        </View>
        <Texto papel={{ family: 'title', size: 32, weight: 800, lineHeight: 1.1 }} style={BALOO} accessibilityRole="header">
          Quem vai usar o TaskBot agora?
        </Texto>

        {perfis.map((perfil) => (
          <CartaoDePerfil
            key={perfil.id}
            rotulo={`${perfil.nome}, ${AREA[perfil.modo]}`}
            onPress={() => router.push({ pathname: '/pin', params: { crianca: perfil.id } })}
            titulo={perfil.nome}
            legenda={perfil.idade === undefined ? AREA[perfil.modo] : `${AREA[perfil.modo]} · ${perfil.idade} anos`}>
            <Mascote expressao="feliz" tamanho={150} nome={perfil.robo?.nome} cor={perfil.robo?.cor} />
          </CartaoDePerfil>
        ))}

        <CartaoDePerfil rotulo="Responsáveis, com senha" onPress={() => router.push('/entrar')} titulo="Responsáveis" legenda="com senha" pais>
          <View style={[styles.iniciais, { backgroundColor: cores.marcaSuave }]}>
            <Icone nome="familia" tamanho={56} />
          </View>
        </CartaoDePerfil>

        <Botao estilo="fantasma" onPress={() => setConfirmarSaida(true)} style={styles.largo}>
          Sair deste aparelho
        </Botao>
      </ScrollView>

      <Dialogo
        aberto={confirmarSaida}
        onFechar={() => setConfirmarSaida(false)}
        titulo="Sair deste aparelho?"
        acoes={
          <>
            <Botao estilo="neutro" onPress={() => setConfirmarSaida(false)}>
              Cancelar
            </Botao>
            <Botao onPress={() => void sairDoAparelho()}>Sair</Botao>
          </>
        }>
        Os perfis das crianças saem da lista. Para voltar, um responsável entra com e-mail e senha.
      </Dialogo>
    </SafeAreaView>
  );
}

function CartaoDePerfil({ rotulo, titulo, legenda, onPress, pais, children }: { rotulo: string; titulo: string; legenda: string; onPress: () => void; pais?: boolean; children: ReactNode }) {
  const cores = useTokens();
  const foco = useAnelDeFoco(cores);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={rotulo}
      onPress={onPress}
      onFocus={foco.onFocus}
      onBlur={foco.onBlur}
      style={({ pressed }) => [
        styles.perfil,
        { backgroundColor: pressed ? fundoPressionado(cores.superficie, cores) : cores.superficie, boxShadow: sombra('cartao', cores) },
        foco.estilo,
      ]}>
      {children}
      {/* Figma: o nome da criança no título do Ateliê; "Responsáveis" no título dos pais */}
      {pais ? <Texto papel="titulo2">{titulo}</Texto> : <Texto papel={{ family: 'title', size: 28, weight: 800, lineHeight: 1.15 }} style={BALOO}>{titulo}</Texto>}
      <Texto papel="legenda" cor="textoSuave">
        {legenda}
      </Texto>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1 },
  conteudo: { gap: 18, paddingTop: spacing[5], paddingHorizontal: spacing[4], paddingBottom: spacing[8], maxWidth: LARGURA_MAXIMA, width: '100%', alignSelf: 'center' },
  logo: { alignItems: 'center' },
  perfil: { alignItems: 'center', gap: 10, padding: 28, borderRadius: 28 },
  iniciais: { width: 90, height: 90, alignItems: 'center', justifyContent: 'center', borderRadius: pillRadius },
  largo: { alignSelf: 'stretch' },
});
