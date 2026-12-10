import Link from "next/link";
import type { ReactNode } from "react";
import type { ChildWeek, RobotPanel, TodayBoard } from "@taskbot/domain";
import { CartaoDeEstatistica, EstadoDaTela, Mascote } from "@taskbot/ui";
import { AVISOS, SEM_PAINEL_V2, type AvisoDoPainel } from "./avisos";
import { HojeDaCrianca } from "./hoje";
import { CartaoDoRobo } from "./robo";
import { SemanaComAgenda } from "./semana";
import { periodoDaSemana } from "./textos";
import s from "./painel.module.css";

export interface PainelSemanaProps {
  semana: ChildWeek[];
  crianca: ChildWeek;
  /** null enquanto o adaptador não tem as portas v2. */
  hoje: TodayBoard | null;
  robo: RobotPanel | null;
  aviso?: AvisoDoPainel;
  tempoReal?: ReactNode;
}

export function PainelSemana({ semana, crianca, hoje, robo, aviso, tempoReal }: PainelSemanaProps) {
  const dia = crianca.days.find((d) => d.date === crianca.today);
  const inicio = crianca.days[0]?.date;
  const fim = crianca.days.at(-1)?.date;
  return (
    <main className={s.pagina}>
      {tempoReal}
      <header className={s.cabecalho}>
        <div>
          {inicio && fim && <p className={s.sobrelinha}>Painel da semana · {periodoDaSemana(inicio, fim)}</p>}
          <h1 className={s.titulo}>Como está a semana de {crianca.name}</h1>
        </div>
        {semana.length > 1 && (
          <nav aria-label="Escolher criança">
            <ul className={s.criancas}>
              {semana.map((c) => (
                <li key={c.childId}>
                  <Link
                    href={`/painel?crianca=${encodeURIComponent(c.childId)}`}
                    className={s.crianca}
                    aria-current={c.childId === crianca.childId ? "page" : undefined}
                  >
                    <span aria-hidden="true">
                      <Mascote expressao="feliz" tamanho={34} />
                    </span>
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </header>

      {aviso && (
        <p role="status" className={`${s.aviso} ${s[`aviso_${AVISOS[aviso].tipo}`]}`}>
          {AVISOS[aviso].texto}
        </p>
      )}

      <section aria-label="Resumo de hoje" className={s.resumo}>
        <CartaoDeEstatistica valor={String(dia?.feito ?? 0)} rotulo="Feitas hoje" tom="feito" />
        <CartaoDeEstatistica valor={String(dia?.aguardando ?? 0)} rotulo="Aguardando você" tom="aguardando" />
        <CartaoDeEstatistica valor={String(dia?.pendente ?? 0)} rotulo="Pendentes" />
        {hoje && <CartaoDeEstatistica valor={String(hoje.summary.pediuAjuda)} rotulo="Pediu ajuda" tom="ajuda" />}
      </section>

      <SemanaComAgenda nome={crianca.name} dias={crianca.days} hoje={crianca.today} eventos={crianca.schoolEvents} />

      {hoje && robo ? (
        <div className={s.duasColunas}>
          <HojeDaCrianca nome={crianca.name} crianca={crianca.childId} hoje={hoje} />
          <CartaoDoRobo nome={crianca.name} robo={robo} />
        </div>
      ) : (
        <EstadoDaTela tipo="sem_itens" titulo="Hoje e robô indisponíveis" texto={SEM_PAINEL_V2} />
      )}
    </main>
  );
}
