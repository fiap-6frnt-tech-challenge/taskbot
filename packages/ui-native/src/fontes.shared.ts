import { accessibleFonts, fontFamilies, type ReadingFont, type TypeStyle, type UiMode } from "@taskbot/design-tokens";

export function familiaDoPapel(modo: UiMode, estilo: TypeStyle, fonte: "padrao" | ReadingFont): string {
  if (fonte !== "padrao") return accessibleFonts[fonte];
  return fontFamilies[modo][estilo.family];
}
