/** "Ouvir exemplo": o bipe de 2 tons da aprovação, no volume escolhido, com menos de 1 s (soundRules). */
export function tocarExemplo(volume: number): void {
  const Contexto = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Contexto || volume <= 0) return;
  const ctx = new Contexto();
  const ganho = ctx.createGain();
  ganho.connect(ctx.destination);
  const inicio = ctx.currentTime;
  for (const [i, frequencia] of [660, 880].entries()) {
    const nota = ctx.createOscillator();
    nota.type = "sine";
    nota.frequency.value = frequencia;
    nota.connect(ganho);
    nota.start(inicio + i * 0.16);
    nota.stop(inicio + i * 0.16 + 0.14);
  }
  // Sobe e desce rápido: sem estalo no começo e no fim de cada nota
  ganho.gain.setValueAtTime(0, inicio);
  ganho.gain.linearRampToValueAtTime(volume * 0.3, inicio + 0.02);
  ganho.gain.setValueAtTime(volume * 0.3, inicio + 0.28);
  ganho.gain.linearRampToValueAtTime(0, inicio + 0.32);
  setTimeout(() => void ctx.close(), 600);
}
