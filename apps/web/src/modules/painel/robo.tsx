import type { CSSProperties } from "react";
import type { AchievementKey, RobotPanel } from "@taskbot/domain";
import { Mascote } from "@taskbot/ui";
import { HABILIDADES, INTERFACES, PECAS } from "@/shared/textos";
import { NIVEIS, nomeDaConquista, ORDEM_DAS_HABILIDADES, textoDoDominio } from "./textos";
import s from "./painel.module.css";

export interface ConquistasDoRobo {
  chaves: AchievementKey[];
  /** Título de cada experiência, para os selos de família. */
  experiencias: Readonly<Record<string, string>>;
}

export function CartaoDoRobo({ nome, robo, conquistas }: { nome: string; robo: RobotPanel; conquistas: ConquistasDoRobo }) {
  const pecas = ORDEM_DAS_HABILIDADES.map((skill) => robo.pieces.find((p) => p.skill === skill)).filter((p) => p !== undefined);
  return (
    <div className={s.colunaDoRobo}>
      <section className={`cartao ${s.robo}`} aria-labelledby="robo-titulo">
        <span aria-hidden="true">
          <Mascote expressao="feliz" tamanho={72} cor={robo.color} />
        </span>
        <div>
          <h2 id="robo-titulo" className={s.tituloDoCartao}>
            {robo.name}, robô de {nome}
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

      <section className={`cartao ${s.cartao}`} aria-labelledby="conquistas-titulo">
        <h2 id="conquistas-titulo" className={s.tituloDoCartao}>
          Conquistas de {nome}
        </h2>
        {conquistas.chaves.length === 0 ? (
          <p className={s.explicacao}>Ainda nenhuma. A primeira chega quando uma peça subir de nível ou numa troca que vira selo de família.</p>
        ) : (
          <ul className={s.conquistas}>
            {conquistas.chaves.map((chave) => (
              <li key={chave}>{nomeDaConquista(chave, robo.mode, conquistas.experiencias)}</li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
