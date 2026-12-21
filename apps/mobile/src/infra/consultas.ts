import { focusManager, QueryClient } from '@tanstack/react-query';
import { AppState, Platform } from 'react-native';

/** Cache das telas. Volta a buscar quando o app volta ao primeiro plano (no navegador, pelo foco da janela). */
export const clienteDeConsultas = new QueryClient();

if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (estado) => focusManager.setFocused(estado === 'active'));
}

export const chaveDaFamilia = (familyId: string) => ['familia', familyId] as const;

export const chaveDaLoja = (childId: string) => ['loja', childId] as const;

export const chaveDaOficina = (childId: string) => ['oficina', childId] as const;
