import Link from "next/link";
import { Botao, classesDoBotao, Logo, Mascote } from "@taskbot/ui";
import type { PerfilDoAparelho } from "@/infra/crianca";
import { sairDoAparelho } from "./acoes-da-crianca";
import s from "./crianca.module.css";

const AREAS = { atelie: "Ateliê", laboratorio: "Laboratório" } as const;

/** Figma: Acesso · Quem vai usar. Cada perfil leva ao PIN; "Responsáveis" pede a senha. */
export function TelaQuemVaiUsar({ perfis }: { perfis: PerfilDoAparelho[] }) {
  return (
    <main className={s.tela} data-modo="atelie">
      <div className={s.centro}>
        <Logo altura={67} />
        <h1 className={s.titulo}>Quem vai usar o TaskBot agora?</h1>
        <ul className={s.perfis}>
          {perfis.map((p) => (
            <li key={p.id}>
              <Link href={`/pin?crianca=${encodeURIComponent(p.id)}`} className={s.perfil} data-modo={p.modo}>
                <Mascote expressao="feliz" tamanho={132} cor={p.cor} descricao="" />
                <span className={s.nome}>{p.nome}</span>
                <span className={s.detalhe}>
                  {AREAS[p.modo]} · {p.idade} anos
                </span>
              </Link>
            </li>
          ))}
          <li>
            <Link href="/entrar?voltar=/painel" className={s.perfil} data-modo="pais">
              <span className={s.responsaveis} aria-hidden="true">
                <svg viewBox="0 0 64 64" width="72" height="72">
                  <circle cx="32" cy="22" r="12" fill="currentColor" />
                  <path d="M10 58c0-13 10-22 22-22s22 9 22 22" fill="currentColor" />
                </svg>
              </span>
              <span className={s.nome}>Responsáveis</span>
              <span className={s.detalhe}>com senha</span>
            </Link>
          </li>
        </ul>
        <p className={s.texto}>Cada perfil abre do seu jeito: o Ateliê para os menores e o Laboratório para os maiores.</p>
        <form action={sairDoAparelho}>
          <Botao type="submit" estilo="neutro">
            Sair deste aparelho
          </Botao>
        </form>
      </div>
    </main>
  );
}

/** Sem perfis guardados neste navegador: um responsável precisa entregar o aparelho. */
export function SemPerfis() {
  return (
    <main className={s.tela} data-modo="atelie">
      <div className={s.centro}>
        <Logo altura={67} />
        <h1 className={s.titulo}>Peça para um responsável entrar</h1>
        <p className={s.texto}>Depois de entrar, ele escolhe “Entregar para a criança” e os perfis aparecem aqui.</p>
        <Link href="/entrar" className={classesDoBotao()}>
          Entrar como responsável
        </Link>
      </div>
    </main>
  );
}
