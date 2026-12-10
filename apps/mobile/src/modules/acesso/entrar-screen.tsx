import { spacing } from '@taskbot/design-tokens';
import { Botao, CampoTexto, Cartao, Logo, Texto, estiloDaFonte, useTokens } from '@taskbot/ui-native';
import { useCanGoBack, useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { container } from '@/infra/container';
import { useSessao, type FalhaDoAcesso } from '@/infra/sessao';
import { LARGURA_MAXIMA } from '@/shared/layout';

const FORMATO_DE_EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const URL_DA_WEB = process.env.EXPO_PUBLIC_WEB_URL;

/** Os mesmos textos da web (S1-07 e S1-09). */
const MENSAGENS: Record<FalhaDoAcesso, string> = {
  credenciais: 'E-mail ou senha não conferem.',
  sem_familia: 'Esta conta ainda não tem família. Termine o cadastro na web e entre de novo.',
  muitas_tentativas: 'Muitas tentativas seguidas. Espere alguns minutos e tente de novo.',
  indisponivel: 'Não conseguimos falar com o servidor agora. Tente de novo daqui a pouco.',
};

/** Figma: Acesso · Entrar (App). "Esqueci minha senha" fica escondido, como na web: a recuperação é P2. */
export function EntrarScreen() {
  const cores = useTokens();
  const router = useRouter();
  const podeVoltar = useCanGoBack();
  const { entrar } = useSessao();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erros, setErros] = useState<{ email?: string; senha?: string }>({});
  const [erro, setErro] = useState<string>();
  const [enviando, setEnviando] = useState(false);

  async function enviar() {
    const limpo = email.trim();
    const novos = {
      email: !limpo ? 'Informe o e-mail.' : FORMATO_DE_EMAIL.test(limpo) ? undefined : 'Confira o e-mail: falta o @ ou o domínio.',
      senha: senha ? undefined : 'Informe a senha.',
    };
    setErros(novos);
    setErro(undefined);
    if (novos.email || novos.senha) return;
    setEnviando(true);
    const r = await entrar(limpo, senha);
    // Deu certo: a guarda de rota leva à área dos pais
    if (!r.ok) {
      setErro(MENSAGENS[r.falha]);
      setEnviando(false);
    }
  }

  return (
    <SafeAreaView style={[styles.tela, { backgroundColor: cores.fundo }]}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.tela}>
        <ScrollView contentContainerStyle={styles.conteudo} keyboardShouldPersistTaps="handled">
          <View style={[styles.apresentacao, { backgroundColor: cores.marcaSuave }]}>
            <Logo altura={34} />
            {/* A chamada usa a fonte do logo (Baloo 2 ExtraBold), mesmo na área dos pais, como na web */}
            <Texto papel={{ family: 'title', size: 33, weight: 800, lineHeight: 1.1 }} style={estiloDaFonte('Baloo 2', 800)}>
              Cada tarefa feita com autonomia vira uma peça do seu robô.
            </Texto>
          </View>
          <Cartao style={styles.cartao}>
            <Texto papel={{ family: 'title', size: 26, weight: 700, lineHeight: 1.15 }} accessibilityRole="header">
              Entrar como responsável
            </Texto>
            {container.demo && (
              <Texto papel="legenda" cor="textoSuave">
                Modo demonstração: qualquer e-mail e senha entram como Ana, da Família Souza.
              </Texto>
            )}
            <CampoTexto
              rotulo="E-mail"
              value={email}
              onChangeText={setEmail}
              erro={erros.email}
              placeholder="ana@exemplo.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="next"
            />
            <CampoTexto
              rotulo="Senha"
              value={senha}
              onChangeText={setSenha}
              erro={erros.senha}
              dica="Mínimo de 8 caracteres."
              secureTextEntry
              autoComplete="current-password"
              textContentType="password"
              returnKeyType="go"
              onSubmitEditing={() => void enviar()}
            />
            {erro && (
              <Texto cor="erro" accessibilityRole="alert" accessibilityLiveRegion="polite">
                {erro}
              </Texto>
            )}
            <Botao tamanho="grande" carregando={enviando} onPress={() => void enviar()} style={styles.largo}>
              {enviando ? 'Entrando…' : 'Entrar'}
            </Botao>
            <Texto papel="legenda" cor="textoSuave">
              O cadastro e o primeiro acesso das crianças são feitos por um responsável. Depois, cada criança entra pelo próprio perfil neste aparelho.
            </Texto>
            {URL_DA_WEB && (
              <Botao estilo="fantasma" onPress={() => void WebBrowser.openBrowserAsync(`${URL_DA_WEB}/criar-conta`)} style={styles.largo}>
                Criar conta da família
              </Botao>
            )}
            {podeVoltar && (
              <Botao estilo="fantasma" onPress={() => router.back()} style={styles.largo}>
                Voltar
              </Botao>
            )}
          </Cartao>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1 },
  conteudo: { gap: spacing[4], paddingBottom: spacing[6], maxWidth: LARGURA_MAXIMA, width: '100%', alignSelf: 'center' },
  apresentacao: { gap: spacing[5], paddingTop: 28, paddingHorizontal: spacing[5], paddingBottom: spacing[2] },
  cartao: { gap: spacing[4], marginHorizontal: spacing[5], padding: 28 },
  largo: { alignSelf: 'stretch' },
});
