import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  entrarComoResponsavel,
  entregarParaCrianca,
  onSessaoMudou,
  perfisNoAparelho,
  sairDaCrianca,
  sessaoAtual,
  tarefasDaSessao,
  tentarAprovar,
  vincularPorPin,
} from '@/infra/supabase';

type Estado = Awaited<ReturnType<typeof sessaoAtual>>;

/** SPIKE A — fluxo do ADR-003 de ponta a ponta no app, sem estilo do Design System. */
export function SpikeAcesso() {
  const [estado, setEstado] = useState<Estado | null>(null);
  const [tarefas, setTarefas] = useState<{ title: string }[]>([]);
  const [log, setLog] = useState<string[]>([]);
  const [email, setEmail] = useState(process.env.EXPO_PUBLIC_SPIKE_EMAIL ?? '');
  const [senha, setSenha] = useState(process.env.EXPO_PUBLIC_SPIKE_SENHA ?? '');
  const [pin, setPin] = useState('');

  const registrar = (linha: string) => setLog((l) => [linha, ...l].slice(0, 8));

  const atualizar = useCallback(async () => {
    const s = await sessaoAtual();
    setEstado(s);
    setTarefas(s.papel === 'nenhum' ? [] : await tarefasDaSessao());
  }, []);

  // Assina o estado da sessão (INITIAL_SESSION chega logo ao assinar, já com a sessão salva no aparelho)
  useEffect(() => onSessaoMudou(() => atualizar().catch((e) => registrar(String(e)))), [atualizar]);

  const acao = (nome: string, fn: () => Promise<unknown>) => async () => {
    try {
      const r = await fn();
      registrar(`${nome}: ${typeof r === 'string' ? r : JSON.stringify(r ?? 'ok')}`);
    } catch (e) {
      registrar(`${nome}: erro ${e instanceof Error ? e.message : String(e)}`);
    }
    await atualizar().catch(() => {});
  };

  return (
    <SafeAreaView style={styles.tela}>
      <ScrollView contentContainerStyle={styles.conteudo}>
        <Text style={styles.titulo} testID="papel">
          Papel: {estado?.papel ?? '…'}
          {estado?.papel === 'crianca' ? ` (${estado.crianca?.name})` : ''}
        </Text>
        <Text testID="uid">uid: {estado && 'uid' in estado ? estado.uid : '—'}</Text>

        {estado?.papel === 'nenhum' && (
          <View style={styles.bloco}>
            <TextInput style={styles.campo} value={email} onChangeText={setEmail} placeholder="e-mail" autoCapitalize="none" />
            <TextInput style={styles.campo} value={senha} onChangeText={setSenha} placeholder="senha" secureTextEntry />
            <Botao rotulo="Entrar como responsável" onPress={acao('entrar', () => entrarComoResponsavel(email, senha))} />
          </View>
        )}

        {estado?.papel === 'responsavel' && (
          <Botao rotulo="Entregar para a criança" onPress={acao('entregar', entregarParaCrianca)} />
        )}

        {estado?.papel === 'anonima' && (
          <View style={styles.bloco}>
            <Text>Quem vai usar? (perfis guardados no aparelho)</Text>
            <TextInput style={styles.campo} value={pin} onChangeText={setPin} placeholder="PIN" keyboardType="number-pad" secureTextEntry maxLength={4} />
            {perfisNoAparelho().map((p) => (
              <Botao key={p.id} rotulo={`Sou ${p.name}`} onPress={acao(`PIN ${p.name}`, () => vincularPorPin(p.id, pin))} />
            ))}
          </View>
        )}

        {estado?.papel === 'crianca' && (
          <View style={styles.bloco}>
            <Botao rotulo="Tentar aprovar (deve falhar)" onPress={acao('aprovar', tentarAprovar)} />
            <Botao rotulo="Sair (volta à área dos pais com senha)" onPress={acao('sair', sairDaCrianca)} />
          </View>
        )}

        <Text style={styles.subtitulo}>Tarefas que esta sessão lê ({tarefas.length})</Text>
        {tarefas.map((t, i) => (
          <Text key={i} testID="tarefa">
            • {t.title}
          </Text>
        ))}

        <Text style={styles.subtitulo}>Log</Text>
        {log.map((l, i) => (
          <Text key={i} style={styles.log}>
            {l}
          </Text>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

function Botao({ rotulo, onPress }: { rotulo: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.botao}>
      <Text style={styles.botaoTexto}>{rotulo}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: '#F6F3FF' },
  conteudo: { padding: 16, gap: 12 },
  titulo: { fontSize: 22, fontWeight: '700' },
  subtitulo: { fontSize: 16, fontWeight: '700', marginTop: 12 },
  bloco: { gap: 8 },
  campo: { borderWidth: 1, borderColor: '#5E5A7A', borderRadius: 8, padding: 10, backgroundColor: '#fff' },
  botao: { backgroundColor: '#5B4BDB', borderRadius: 12, padding: 14, minHeight: 48 },
  botaoTexto: { color: '#fff', fontWeight: '700', textAlign: 'center' },
  log: { fontFamily: 'monospace', fontSize: 12 },
});
