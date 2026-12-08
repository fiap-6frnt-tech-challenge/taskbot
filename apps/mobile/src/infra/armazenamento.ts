import 'expo-sqlite/localStorage/install';

/** No app, `localStorage` é o do expo-sqlite: fica guardado no aparelho (ADR-003). */
export const armazenamento: Storage | undefined = localStorage;
