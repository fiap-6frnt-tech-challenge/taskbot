import { cx } from "./cx";
import { Icone } from "./icone";
import { textoDePecas, type CartaoDeEstatisticaProps } from "./rotina";
import s from "./indicadores.module.css";

/** Figma: Cartão de estatística. Laboratório: vidro com o número em cima. Pais: rótulo em cima e número grande. */
export function CartaoDeEstatistica({ valor, rotulo, tom }: CartaoDeEstatisticaProps) {
  return (
    <div className={s.estatistica}>
      <span className={cx(s.valor, tom && s[tom])}>{valor}</span>
      <span className={s.rotulo}>{rotulo}</span>
    </div>
  );
}

/** Figma: Contador de peças. Peças nunca são tiradas como castigo. */
export function ContadorDePecas({ quantidade }: { quantidade: number }) {
  const [numero, palavra] = textoDePecas(quantidade).split(" ");
  return (
    <span className={s.contador}>
      <Icone nome="peca" tamanho={32} />
      <span className={s.numero}>{numero}</span>
      <span className={s.palavra}>{palavra}</span>
    </span>
  );
}

/**
 * Figma: Botão de ajuda. Fixo no canto inferior direito e sempre visível para a criança; quem usa
 * abre as opções ("Não entendi", "Está difícil"...). Pedir ajuda nunca tira peças.
 */
export function BotaoDeAjuda({ onPedirAjuda }: { onPedirAjuda: () => void }) {
  return (
    <button type="button" className={s.botaoDeAjuda} onClick={onPedirAjuda}>
      <Icone nome="ajuda" tamanho={38} />
      Pedir ajuda
    </button>
  );
}
