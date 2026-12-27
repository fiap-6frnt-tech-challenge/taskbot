import Link from "next/link";
import { classesDoBotao, Icone, Logo, Mascote } from "@taskbot/ui";
import s from "./tela-inicial.module.css";

const COMO_FUNCIONA = [
  { icone: "check", titulo: "Passo a passo", texto: "Cada tarefa vem em etapas curtas, com relógio suave." },
  { icone: "robo", titulo: "Robô que cresce", texto: "Tarefa feita com autonomia vira peça do robô." },
  { icone: "escola", titulo: "Agenda escolar", texto: "Provas e trabalhos viram tarefas da semana." },
] as const;

/** Figma: Acesso · Início (Desktop 1440, Tablet 834 e Mobile 390). */
export function TelaInicial({ demo }: { demo: boolean }) {
  return (
    <main className={s.tela}>
      <Logo altura={67} />
      <h1 className={s.chamada}>Cada tarefa feita com autonomia vira uma peça do robô.</h1>
      <p className={s.texto}>
        Rotina, autonomia e agenda escolar para a família. A criança monta o próprio robô a cada tarefa; os responsáveis acompanham e
        confirmam.
      </p>
      {demo && <p className={s.selo}>Modo demonstração · dados em memória</p>}
      <div className={s.areas}>
        <section className={s.area} aria-labelledby="area-da-crianca">
          <div className={s.ilustracao}>
            <Mascote expressao="feliz" cor="rosa" tamanho={150} descricao="" />
          </div>
          <p className={s.detalhe}>Ateliê (6 a 10) ou Laboratório (11 a 18)</p>
          <h2 id="area-da-crianca" className={s.tituloDaCrianca}>
            Área da criança
          </h2>
          <p className={s.descricao}>Meu dia, tarefa guiada, oficina e loja de trocas.</p>
          <div className={s.acao} data-modo="atelie">
            <Link href="/meu-dia" className={classesDoBotao("primario", "grande")}>
              Entrar com meu PIN
            </Link>
          </div>
        </section>
        <section className={s.area} aria-labelledby="area-dos-pais">
          <div className={s.ilustracao} data-modo="atelie">
            <Icone nome="familia" tamanho={150} />
          </div>
          <p className={s.detalhe}>Responsáveis · com e-mail e senha</p>
          <h2 id="area-dos-pais" className={s.tituloDosPais}>
            Área dos pais
          </h2>
          <p className={s.descricao}>Painel da semana, fila de confirmação, tarefas, agenda escolar e família.</p>
          <div className={s.acao}>
            <Link href="/entrar" className={classesDoBotao("primario", "grande")}>
              Entrar com e-mail
            </Link>
          </div>
        </section>
      </div>
      <ul className={s.comoFunciona} aria-label="Como funciona">
        {COMO_FUNCIONA.map(({ icone, titulo, texto }) => (
          <li key={icone}>
            <span className={s.icone} data-modo="atelie">
              <Icone nome={icone} tamanho={48} />
            </span>
            <div>
              <strong>{titulo}</strong>
              <p>{texto}</p>
            </div>
          </li>
        ))}
      </ul>
      <div className={s.primeiraVez}>
        <p>Primeira vez aqui?</p>
        <Link href="/criar-conta" className={classesDoBotao("fantasma")}>
          Criar conta da família
        </Link>
      </div>
    </main>
  );
}
