import { animations, sounds, type AnimationSpec } from "@taskbot/design-tokens";
import "./blocos.css";

function yesNo(value: boolean | "estatico") {
  if (value === "estatico") return "Estática";
  return value ? "Sim" : "Não";
}

function duration(spec: AnimationSpec) {
  if (spec.durationMs === undefined) return "contínua";
  const ms = typeof spec.durationMs === "number" ? `${spec.durationMs} ms` : `${spec.durationMs.atelie} ms (Lab ${spec.durationMs.laboratorio} ms)`;
  return spec.loop ? `${ms} em loop` : ms;
}

export function AnimationTable() {
  return (
    <table className="sb-unstyled tabela">
      <thead>
        <tr>
          <th scope="col">Animação</th>
          <th scope="col">Uso e regra</th>
          <th scope="col">Duração</th>
          <th scope="col">Ateliê</th>
          <th scope="col">Laboratório</th>
        </tr>
      </thead>
      <tbody>
        {Object.entries(animations).map(([name, spec]) => (
          <tr key={name}>
            <th scope="row">
              <code>{name}</code>
            </th>
            <td>{spec.usage}</td>
            <td>{duration(spec)}</td>
            <td>{yesNo(spec.atelie)}</td>
            <td>{yesNo(spec.laboratorio)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function SoundTable() {
  return (
    <table className="sb-unstyled tabela">
      <thead>
        <tr>
          <th scope="col">Som</th>
          <th scope="col">Quando toca</th>
          <th scope="col">Ateliê</th>
          <th scope="col">Laboratório</th>
        </tr>
      </thead>
      <tbody>
        {Object.entries(sounds).map(([name, spec]) => (
          <tr key={name}>
            <th scope="row">
              <code>{name}</code>
            </th>
            <td>{spec.usage}</td>
            <td>{yesNo(spec.atelie)}</td>
            <td>{yesNo(spec.laboratorio)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
