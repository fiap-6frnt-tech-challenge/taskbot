import { Platform, StyleSheet, type ViewStyle } from 'react-native';

/** Espaço no pé da tela para a barra de abas nativa não cobrir o fim da rolagem. No iOS, a área segura já inclui as abas. */
export const ALTURA_DAS_ABAS = Platform.OS === 'android' ? 80 : 0;

/**
 * Onde a `AreaDeAvisos` se apoia, acima das abas, como último item da tela. No iOS ela fica no fluxo,
 * porque uma View absoluta ignora a área segura e poria o aviso embaixo das abas.
 */
export const APOIO_DOS_AVISOS: ViewStyle = Platform.OS === 'ios' ? {} : { ...StyleSheet.absoluteFill, bottom: ALTURA_DAS_ABAS };

/** Largura máxima do conteúdo em tablet e na web. */
export const LARGURA_MAXIMA = 800;
