import Link from "next/link";
import type { FamilyOverview } from "@taskbot/domain";
import { classesDoBotao, Logo, Mascote } from "@taskbot/ui";
import { LinkDoConvite } from "@/shared/convite/link-do-convite";
import { Etapas } from "./apresentacao";
import s from "./acesso.module.css";

export function FamiliaPronta({ familia, parcial, exemplo }: { familia: FamilyOverview; parcial: boolean; exemplo: boolean }) {
  const { family, children, invites } = familia;
  return (
    <main className={s.coluna}>
      <Logo altura={67} />
      <Etapas atual={3} />
      <h1>{family.name}: tudo pronto</h1>
      <p className={s.texto}>
        {exemplo
          ? "A rotina das últimas duas semanas já está no painel, com tarefas e uma troca esperando a sua resposta."
          : "Agora é combinar a primeira tarefa e levar o TaskBot para o aparelho das crianças."}
      </p>
      {parcial && (
        <p role="alert" className={s.aviso}>
          A família foi criada, mas uma parte do cadastro não foi gravada. Confira as crianças, os PINs e o convite em{" "}
          <Link href="/familia" className={s.link}>
            Família
          </Link>
          .
        </p>
      )}
      {children.length > 0 && (
        <section className={s.secao} aria-labelledby="pronto-criancas">
          <h2 id="pronto-criancas">Como cada criança entra</h2>
          <ul className={s.perfis}>
            {children.map(({ child, mode }) => (
              <li key={child.id}>
                <span aria-hidden="true">
                  <Mascote expressao="comemora" tamanho={56} cor={child.robotColor} />
                </span>
                <span>
                  <strong>{child.name}</strong>
                  <span className={s.legenda}>
                    robô {child.robotName} · {mode === "atelie" ? "Ateliê" : "Laboratório"}
                  </span>
                </span>
              </li>
            ))}
          </ul>
          <ol className={s.passos}>
            <li>No aparelho da criança, abra o app do TaskBot e entre com o seu e-mail e senha.</li>
            <li>Toque em “Entregar para a criança”.</li>
            <li>Ela escolhe o próprio perfil e digita o PIN{exemplo && <>, que no exemplo é <strong>1234</strong></>}.</li>
          </ol>
        </section>
      )}
      {invites.map(({ invite }) => (
        <section key={invite.id} className={s.secao} aria-labelledby={`convite-${invite.id}`}>
          <h2 id={`convite-${invite.id}`}>Envie o convite</h2>
          <p className={s.legenda}>Este link é para {invite.email} e vale 48 horas. Ele também fica em Família.</p>
          <LinkDoConvite codigo={invite.code} email={invite.email} />
        </section>
      ))}
      <div className={s.acoes}>
        <Link href="/painel" className={classesDoBotao(exemplo ? undefined : "fantasma")}>
          Ir para o painel
        </Link>
        {!exemplo && (
          <Link href="/tarefas?nova=1" className={classesDoBotao()}>
            Criar a primeira tarefa
          </Link>
        )}
      </div>
    </main>
  );
}
