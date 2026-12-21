import { requestHelp, type ChildId } from '@taskbot/domain';
import { Botao, BotaoDeAjuda, Dialogo, Texto, useEstilos } from '@taskbot/ui-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { container } from '@/infra/container';
import { useSom } from '@/infra/sons';

/** Botão flutuante "Pedir ajuda", sem tarefa ligada ao pedido, com a confirmação e o aviso de enviado. */
export function PedidoDeAjuda({ childId }: { childId: ChildId }) {
  const styles = useEstilos(estilos);
  const [aberta, setAberta] = useState(false);
  const [enviada, setEnviada] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState(false);
  const tocar = useSom();

  async function pedir() {
    if (enviando) return;
    setEnviando(true);
    setErro(false);
    try {
      await requestHelp(container.deps, { childId });
      setAberta(false);
      setEnviada(true);
      tocar('sinalAjuda');
    } catch {
      setErro(true);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      <View pointerEvents="box-none" style={styles.botao}><BotaoDeAjuda onPedirAjuda={() => setAberta(true)} /></View>
      <Dialogo aberto={aberta} onFechar={() => setAberta(false)} titulo="Precisa de ajuda?"
        acoes={<><Botao onPress={() => void pedir()} disabled={enviando}>Pedir ajuda</Botao><Botao estilo="fantasma" onPress={() => setAberta(false)}>Voltar</Botao></>}>
        <Texto>Vamos avisar um responsável. Ninguém perde nada por pedir ajuda.</Texto>
        {erro && <Texto cor="erro">Não conseguimos enviar agora. Tente novamente quando a conexão voltar.</Texto>}
      </Dialogo>
      <Dialogo aberto={enviada} onFechar={() => setEnviada(false)} titulo="Pedido de ajuda enviado"
        acoes={<Botao onPress={() => setEnviada(false)}>Entendi</Botao>}>
        Pode respirar, ninguém perde nada por pedir ajuda.
      </Dialogo>
    </>
  );
}

const estilos = StyleSheet.create({
  botao: { position: 'absolute', right: 0, bottom: 0, width: 260, height: 90 },
});
