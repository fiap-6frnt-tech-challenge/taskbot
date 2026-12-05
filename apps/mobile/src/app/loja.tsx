import { View } from 'react-native';
import { Texto, useTokens } from '@taskbot/ui-native';

/** SPIKE C — só para a terceira aba existir. */
export default function Loja() {
  const cores = useTokens();
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: cores.fundo }}>
      <Texto papel="titulo1">Loja</Texto>
    </View>
  );
}
