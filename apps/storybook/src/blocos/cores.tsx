import {
  colorVarName,
  colors,
  contrastPairs,
  contrastRatio,
  figmaColorNames,
  highContrast,
  resolveColors,
  skillColors,
  type ColorScheme,
  type SemanticColors,
} from "@taskbot/design-tokens";
import "./blocos.css";

const schemes: ColorScheme[] = ["claro", "escuro"];
const ratio = (value: number) => value.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function ColorSwatches({ scheme, contrast = "padrao" }: { scheme: ColorScheme; contrast?: "padrao" | "alto" }) {
  const palette = resolveColors(scheme, contrast);
  const keys = Object.keys(contrast === "alto" ? highContrast[scheme] : colors[scheme]) as (keyof SemanticColors)[];
  return (
    <div className="sb-unstyled bloco-grade">
      {keys.map((key) => (
        <figure key={key} className="amostra">
          <div className="amostra-cor" style={{ background: palette[key] }} />
          <figcaption className="amostra-info">
            <strong>{figmaColorNames[key].variable}</strong>
            <code>{colorVarName(key)}</code>
            <span>
              {palette[key]} · {figmaColorNames[key].codeSyntax}
            </span>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

export function SkillSwatches({ scheme }: { scheme: ColorScheme }) {
  return (
    <div className="sb-unstyled bloco-grade">
      {Object.entries(skillColors[scheme]).map(([skill, { forte, suave }]) => (
        <figure key={skill} className="amostra">
          <div className="amostra-cor" style={{ background: suave, borderBottom: `8px solid ${forte}` }} />
          <figcaption className="amostra-info">
            <strong>{skill}</strong>
            <code>--habilidade-{skill}-suave</code>
            <code>--habilidade-{skill}-forte</code>
            <span>
              {suave} · {forte}
            </span>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

export function ContrastTable({ contrast = "padrao" }: { contrast?: "padrao" | "alto" }) {
  return (
    <table className="sb-unstyled tabela">
      <thead>
        <tr>
          <th scope="col">Par</th>
          <th scope="col">Tema claro</th>
          <th scope="col">Tema escuro</th>
          <th scope="col">Mínimo</th>
        </tr>
      </thead>
      <tbody>
        {contrastPairs.map((pair) => (
          <tr key={pair.label}>
            <th scope="row">{pair.label}</th>
            {schemes.map((scheme) => {
              const c = resolveColors(scheme, contrast);
              const value = contrastRatio(c[pair.foreground], c[pair.background]);
              return (
                <td key={scheme}>
                  <span className="contraste-amostra" style={{ color: c[pair.foreground], background: c[pair.background] }}>
                    Aa
                  </span>
                  {ratio(value)}:1 {value >= pair.minimum ? "✓ passa" : "✗ não passa"}
                </td>
              );
            })}
            <td>{ratio(pair.minimum)}:1</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
