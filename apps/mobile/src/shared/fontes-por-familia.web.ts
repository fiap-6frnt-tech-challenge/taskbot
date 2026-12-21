import { PESOS_DAS_FONTES } from '@taskbot/ui-native';

/**
 * No Expo web, o expo-font registra cada arquivo só com o nome do peso ("Nunito_700Bold"), e o
 * `Texto` da web pede a família e o peso ("Nunito", 700), como no Storybook. Cada arquivo carregado
 * ganha também a família com o peso; sem isso, todo texto cai na fonte do sistema.
 */
export function registrarFontesPorFamilia() {
  const fontes = [...document.styleSheets]
    .flatMap((folha) => { try { return [...folha.cssRules]; } catch { return []; } })
    .filter((regra) => regra instanceof CSSFontFaceRule);
  const origem = new Map(fontes.map((regra) => [regra.style.getPropertyValue('font-family').replace(/["']/g, '').trim(), regra.style.getPropertyValue('src')]));
  for (const [familia, pesos] of Object.entries(PESOS_DAS_FONTES)) {
    for (const [peso, nome] of Object.entries(pesos)) {
      const src = origem.get(nome);
      if (src) document.fonts.add(new FontFace(familia, src, { weight: peso, display: 'swap' }));
    }
  }
}
