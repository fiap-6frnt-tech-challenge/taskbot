import { Platform } from 'react-native';

/** Espaço no pé da tela para a barra de abas nativa não cobrir o fim da rolagem. */
export const ALTURA_DAS_ABAS = Platform.select({ ios: 50, android: 80 }) ?? 0;

/** Largura máxima do conteúdo em tablet e na web. */
export const LARGURA_MAXIMA = 800;
