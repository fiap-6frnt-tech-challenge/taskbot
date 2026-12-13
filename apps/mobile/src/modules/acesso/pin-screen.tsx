import { spacing } from '@taskbot/design-tokens';
import { Botao, CampoDePin, Logo, Mascote, PREFERENCIAS_PADRAO, ProvedorDePreferencias, TecladoNumerico, Texto, estiloDaFonte, useTokens, type EstadoPin } from '@taskbot/ui-native';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { AccessibilityInfo, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSessao, type Perfil, type ResultadoDoPin } from '@/infra/sessao';
import { LARGURA_MAXIMA } from '@/shared/layout';

const DIGITOS = 4;

/** ADR-003: sem culpa e sem contagem regressiva. O PIN errado usa o texto do Campo de PIN. */
const MENSAGENS: Record<Exclude<ResultadoDoPin, { ok: true }>['motivo'], string | undefined> = {
  pin_incorreto: undefined,
  bloqueado: 'Vamos tentar de novo daqui a pouco.',
  indisponivel: 'Não conseguimos falar com o servidor agora. Tente de novo daqui a pouco.',
};

/** Figma: Acesso · PIN da criança (App), com o Campo de PIN e o teclado do S1-10, já na área da criança. */
export function PinScreen() {
  const { crianca } = useLocalSearchParams<{ crianca: string }>();
  const { perfis } = useSessao();
  const perfil = perfis.find((p) => p.id === crianca);
  if (!perfil) return <Redirect href="/quem-vai-usar" />;
  return (
    <ProvedorDePreferencias valor={{ ...PREFERENCIAS_PADRAO, modo: perfil.modo }}>
      <Pin perfil={perfil} />
    </ProvedorDePreferencias>
  );
}

function Pin({ perfil }: { perfil: Perfil }) {
  const cores = useTokens();
  const router = useRouter();
  const { entrarComoCrianca } = useSessao();
  const [valor, setValor] = useState('');
  const [estado, setEstado] = useState<EstadoPin>('digitando');
  const [mensagem, setMensagem] = useState<string>();
  const [conferindo, setConferindo] = useState(false);
  const nome = perfil.nome;
  const area = perfil.modo === 'atelie' ? 'o seu Ateliê' : 'o seu Laboratório';

  async function conferir(pin: string) {
    setConferindo(true);
    const r = await entrarComoCrianca(perfil.id, pin);
    if (r.ok) {
      // A guarda de rota abre a área da criança logo depois
      setEstado('confirmado');
      setMensagem(`Oi, ${nome}! Abrindo ${area}…`);
      return;
    }
    setEstado('erro');
    setMensagem(MENSAGENS[r.motivo]);
    setConferindo(false);
  }

  function digitar(digito: string) {
    // Depois de um erro, o próximo número começa um PIN novo (nada se apaga sozinho)
    const novo = estado === 'erro' ? digito : valor + digito;
    setValor(novo);
    setEstado('digitando');
    setMensagem(undefined);
    // O leitor de tela não lê o número (TalkBack e VoiceOver)
    AccessibilityInfo.announceForAccessibility('Dígito inserido');
    if (novo.length === DIGITOS) void conferir(novo);
  }

  function apagar() {
    setValor(estado === 'erro' ? '' : valor.slice(0, -1));
    setEstado('digitando');
    setMensagem(undefined);
    AccessibilityInfo.announceForAccessibility('Dígito apagado');
  }

  return (
    <SafeAreaView style={[styles.tela, { backgroundColor: cores.fundo }]}>
      <ScrollView contentContainerStyle={styles.conteudo}>
        <View style={styles.topo}>
          <Logo altura={34} />
          <Botao estilo="fantasma" onPress={() => (router.canGoBack() ? router.back() : router.replace('/quem-vai-usar'))}>
            ← Trocar perfil
          </Botao>
        </View>
        <View style={styles.centro}>
          <Mascote expressao={estado === 'confirmado' ? 'comemora' : 'feliz'} tamanho={170} nome={perfil.robo?.nome} cor={perfil.robo?.cor} />
          <Texto papel={{ family: 'title', size: 27, weight: 800, lineHeight: 1.1 }} style={[estiloDaFonte('Baloo 2', 800), styles.largo]} accessibilityRole="header">
            Oi, {nome}! Digite seu PIN
          </Texto>
          <CampoDePin valor={valor} estado={estado} mensagem={mensagem} digitos={DIGITOS} />
          <TecladoNumerico onDigito={digitar} onApagar={apagar} desabilitado={conferindo} />
        </View>
        <Texto papel="legenda" cor="textoSuave">
          Esqueceu? Chame um responsável: ele troca o PIN na área da família.
        </Texto>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1 },
  conteudo: { gap: 18, paddingTop: spacing[5], paddingHorizontal: spacing[4], paddingBottom: spacing[8], maxWidth: LARGURA_MAXIMA, width: '100%', alignSelf: 'center' },
  topo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing[2] },
  centro: { alignItems: 'center', gap: 18 },
  largo: { alignSelf: 'stretch' },
});
