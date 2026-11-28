import { useEffect, useState } from 'react';

/** Executa um caso de uso e devolve o resultado (ou null enquanto carrega). */
export function useAsync<T>(run: () => Promise<T>, deps: unknown[] = []): T | null {
  const [value, setValue] = useState<T | null>(null);
  useEffect(() => {
    let alive = true;
    async function load() {
      const result = await run();
      if (alive) setValue(result);
    }
    void load();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return value;
}
