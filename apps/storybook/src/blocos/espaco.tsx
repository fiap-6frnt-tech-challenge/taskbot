import {
  buttonHeights,
  colors,
  focusRing,
  minTouchTarget,
  protoboard,
  radius,
  shadowFor,
  shadows,
  spacing,
  touchTarget,
  type ShadowName,
  type UiMode,
} from "@taskbot/design-tokens";
import "./blocos.css";

const modeNames: Record<UiMode, string> = { atelie: "Ateliê", laboratorio: "Laboratório", pais: "Pais" };

export function SpacingScale() {
  return (
    <table className="sb-unstyled tabela">
      <tbody>
        {Object.entries(spacing).map(([step, px]) => (
          <tr key={step}>
            <th scope="row">
              <code>--espaco-{step}</code>
            </th>
            <td>{px}px</td>
            <td style={{ width: "70%" }}>
              <div className="barra" style={{ width: px * 4 }} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function RadiusTable() {
  return (
    <table className="sb-unstyled tabela">
      <thead>
        <tr>
          <th scope="col">Área</th>
          {Object.keys(radius.atelie).map((key) => (
            <th key={key} scope="col">
              {key}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {(Object.keys(radius) as UiMode[]).map((mode) => (
          <tr key={mode}>
            <th scope="row">{modeNames[mode]}</th>
            {Object.entries(radius[mode]).map(([key, value]) => (
              <td key={key}>
                <div className="caixa" style={{ borderRadius: value, width: "4.5rem", height: "3rem" }}>
                  {value === 999 ? "pílula" : `${value}px`}
                </div>
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function ShadowGallery() {
  return (
    <div className="sb-unstyled bloco-grade" style={{ background: colors.claro.fundo, padding: "1.5rem", borderRadius: 12 }}>
      {(Object.keys(shadows) as ShadowName[]).map((name) => (
        <div key={name} className="caixa" style={{ boxShadow: shadowFor(name, "claro"), borderRadius: 16, border: 0 }}>
          {name}
        </div>
      ))}
    </div>
  );
}

export function TouchTargets() {
  return (
    <table className="sb-unstyled tabela">
      <tbody>
        <tr>
          <th scope="row">Alvo mínimo (todas as áreas)</th>
          <td>{minTouchTarget}px</td>
        </tr>
        {Object.entries(buttonHeights).map(([size, px]) => (
          <tr key={size}>
            <th scope="row">Botão {size}</th>
            <td>{px}px</td>
          </tr>
        ))}
        {(Object.keys(touchTarget) as UiMode[]).map((mode) => (
          <tr key={mode}>
            <th scope="row">Botão principal · {modeNames[mode]}</th>
            <td>{touchTarget[mode]}px</td>
          </tr>
        ))}
        <tr>
          <th scope="row">Anel de foco</th>
          <td>
            {focusRing.width}px de traço e {focusRing.offset}px de afastamento
          </td>
        </tr>
        <tr>
          <th scope="row">Pontilhado de protoboard (pais)</th>
          <td>
            ponto de {protoboard.dot}px a cada {protoboard.gap}px
          </td>
        </tr>
      </tbody>
    </table>
  );
}
