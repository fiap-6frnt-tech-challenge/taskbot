import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { pillRadius, spacing } from "@taskbot/design-tokens";
import { Botao } from "./botao";
import { Cartao } from "./cartao";
import { TEXTO_DO_DIALOGO } from "./dialogo";
import { Icone, type NomeIcone } from "./icone";
import { usePreferencias, useTokens } from "./preferencias";
import { Texto } from "./texto";
import { useEstilos } from "./espacamento";

export type TipoEstado = "vazio" | "sem_itens" | "erro" | "sem_conexao";

const PADRAO: Record<TipoEstado, { icone: NomeIcone; titulo: string; texto?: string }> = {
  vazio: { icone: "check", titulo: "Tudo em dia" },
  sem_itens: { icone: "ferramentas", titulo: "Nada por aqui ainda" },
  erro: { icone: "duvida", titulo: "Não conseguimos carregar", texto: "Pode ser a conexão. Nada do que você fez se perdeu." },
  sem_conexao: { icone: "duvida", titulo: "Estamos sem internet", texto: "Pode continuar a tarefa. Quando a internet voltar, Faísca envia tudo." },
};

export interface EstadoDaTelaProps {
  tipo: TipoEstado;
  titulo?: string;
  /** Diz o que aconteceu e qual é o próximo passo, sem culpar ninguém. */
  texto?: ReactNode;
  /** Mascote nas telas da criança (`<Mascote expressao="comemora" />`). Sem ela, vale o ícone em círculo da área dos pais. */
  ilustracao?: ReactNode;
  /** No erro, mostra "Tentar de novo" (botão fantasma). */
  onTentarDeNovo?: () => void;
  /** Ação própria, em geral um `Botao` primário. */
  acao?: ReactNode;
}

/** Vazio, sem itens, erro ao carregar e sem conexão, num cartão centralizado de até 400 px. */
export function EstadoDaTela({ tipo, titulo, texto, ilustracao, onTentarDeNovo, acao }: EstadoDaTelaProps) {
  const styles = useEstilos(estilos);
  const cores = useTokens();
  const { modo } = usePreferencias();
  const padrao = PADRAO[tipo];
  const erro = tipo === "erro";
  const corpo = texto ?? padrao.texto;
  return (
    <Cartao
      accessibilityRole={erro ? "alert" : undefined}
      accessibilityLiveRegion={erro ? "polite" : undefined}
      style={styles.estado}
    >
      {ilustracao ?? (
        <View style={[styles.circulo, { backgroundColor: erro ? cores.erroSuave : cores.marcaSuave }]}>
          <Icone nome={padrao.icone} tamanho={44} />
        </View>
      )}
      <Texto
        accessibilityRole="header"
        papel={
          modo === "atelie"
            ? { family: "title", size: 28, weight: 800, lineHeight: 1.15 }
            : { family: "title", size: 20, weight: 700, lineHeight: 1.2 }
        }
        style={styles.centralizado}
      >
        {titulo ?? padrao.titulo}
      </Texto>
      {corpo !== undefined &&
        (typeof corpo === "string" ? (
          <Texto papel={TEXTO_DO_DIALOGO} cor="textoSuave" style={styles.centralizado}>
            {corpo}
          </Texto>
        ) : (
          corpo
        ))}
      {(erro && onTentarDeNovo) || acao ? (
        <View style={styles.acoes}>
          {erro && onTentarDeNovo && (
            <Botao estilo="fantasma" onPress={onTentarDeNovo}>
              Tentar de novo
            </Botao>
          )}
          {acao}
        </View>
      ) : null}
    </Cartao>
  );
}

const estilos = StyleSheet.create({
  estado: { width: "100%", maxWidth: 400, alignSelf: "center", alignItems: "center", gap: spacing[2] + 2 },
  circulo: { width: 72, height: 72, borderRadius: pillRadius, alignItems: "center", justifyContent: "center" },
  centralizado: { textAlign: "center" },
  acoes: { alignItems: "center", gap: spacing[2] + 2, marginTop: spacing[1] },
});
