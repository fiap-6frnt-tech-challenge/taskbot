import {
  accessibleFonts,
  fontFamilies,
  fontScaleSteps,
  readingSpacing,
  readingTypeScale,
  typeScale,
  type ReadingFont,
  type TypeRole,
  type TypeStyle,
  type UiMode,
} from "@taskbot/design-tokens";
import type { CSSProperties } from "react";
import "./blocos.css";

const samples: Record<UiMode, string> = {
  atelie: "Arrumar a mochila",
  laboratorio: "Revisar matemática para a prova",
  pais: "Aprovar tarefas da semana",
};

function sampleStyle(family: string, style: TypeStyle): CSSProperties {
  return {
    fontFamily: `"${family}", system-ui, sans-serif`,
    fontSize: `${style.size / 16}rem`,
    fontWeight: style.weight,
    lineHeight: style.lineHeight,
    letterSpacing: style.letterSpacing ? `${style.letterSpacing}em` : undefined,
  };
}

function StyleTable({ rows, sample }: { rows: { role: string; family: string; style: TypeStyle }[]; sample: string }) {
  return (
    <table className="sb-unstyled tabela">
      <thead>
        <tr>
          <th scope="col">Estilo</th>
          <th scope="col">Fonte e peso</th>
          <th scope="col">Tamanho / entrelinha</th>
          <th scope="col">Exemplo</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(({ role, family, style }) => (
          <tr key={role}>
            <th scope="row">
              <code>{role}</code>
            </th>
            <td>
              {family} · {style.weight}
            </td>
            <td>
              {style.size}px / {Math.round(style.lineHeight * 100)}%
            </td>
            <td style={sampleStyle(family, style)}>{sample}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function TypeScale({ mode }: { mode: UiMode }) {
  const rows = (Object.entries(typeScale[mode]) as [TypeRole, TypeStyle][]).map(([role, style]) => ({
    role,
    family: style.family === "title" ? fontFamilies[mode].title : fontFamilies[mode].body,
    style,
  }));
  return <StyleTable rows={rows} sample={samples[mode]} />;
}

export function ReadingFonts() {
  const rows = (Object.keys(readingTypeScale) as ReadingFont[]).flatMap((kind) =>
    (Object.entries(readingTypeScale[kind]) as [TypeRole, TypeStyle][]).map(([role, style]) => ({
      role: `${kind} · ${role}`,
      family: accessibleFonts[kind],
      style,
    })),
  );
  return (
    <>
      <StyleTable rows={rows} sample="Cada passo, um de cada vez" />
      <p className="sb-unstyled">
        Espaçamento: leitura facilitada ×{readingSpacing.leitura_facilitada} e dislexia ×{readingSpacing.dislexia} (entrelinha e
        escala de espaço).
      </p>
    </>
  );
}

const levelNames: Record<string, string> = { 1: "A", 2: "A+", 3: "A++", 4: "A+++" };

export function FontLevels() {
  return (
    <table className="sb-unstyled tabela">
      <thead>
        <tr>
          <th scope="col">Nível</th>
          <th scope="col">Escala</th>
          <th scope="col">Corpo de 16 px</th>
        </tr>
      </thead>
      <tbody>
        {Object.entries(fontScaleSteps).map(([level, scale]) => (
          <tr key={level}>
            <th scope="row">{levelNames[level]}</th>
            <td>{Math.round(scale * 1000) / 10}%</td>
            <td style={{ fontSize: `${scale}rem` }}>Hoje, Lia</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
