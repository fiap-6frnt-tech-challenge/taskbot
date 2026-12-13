import type { CSSProperties } from "react";
import type { RobotPanel } from "@taskbot/domain";
import { Mascote } from "@taskbot/ui";
import { HABILIDADES, PECAS } from "@/shared/textos";
import { INTERFACES, NIVEIS, ORDEM_DAS_HABILIDADES, textoDoDominio } from "./textos";
import s from "./painel.module.css";

export function CartaoDoRobo({ nome, robo }: { nome: string; robo: RobotPanel }) {
  const pecas = ORDEM_DAS_HABILIDADES.map((skill) => robo.pieces.find((p) => p.skill === skill)).filter((p) => p !== undefined);
  return (
    <div className={s.colunaDoRobo}>
      <section className={`cartao ${s.robo}`} aria-labelledby="robo-titulo">
        <span aria-hidden="true">
          <Mascote expressao="feliz" tamanho={72} />
        </span>
        <div>
          {/* TODO(S2-08): o nome do robô gravado na criança (children.robot_name) */}
          <h2 id="robo-titulo" className={s.tituloDoCartao}>
            Faísca, robô de {nome}
          </h2>
          <p className={s.explicacao}>
            Interface: {INTERFACES[robo.mode]} · {robo.fixed ? "fixada pelo responsável" : "automática pela idade"}
          </p>
        </div>
      </section>

      <section className={`cartao ${s.cartao}`} aria-labelledby="pecas-titulo">
        <h2 id="pecas-titulo" className={s.tituloDoCartao}>
          Peças por autonomia
        </h2>
        <ul className={s.pecas}>
          {pecas.map((p) => (
            <li key={p.skill} className={s.peca} style={{ "--habilidade": `var(--habilidade-${p.skill}-forte)` } as CSSProperties}>
              <span className={s.nomeDaHabilidade}>{HABILIDADES[p.skill]}</span>
              <span className={s.nivelDaPeca}>
                {PECAS[p.skill]} · {NIVEIS[robo.mode][p.level]}
              </span>
              <span className={s.trilho} aria-hidden="true">
                <span className={s.preenchimento} style={{ width: `${p.mastery ? (p.mastery.own / p.mastery.total) * 100 : 0}%` }} />
              </span>
              <span className={s.dominio}>{textoDoDominio(p.mastery)}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
