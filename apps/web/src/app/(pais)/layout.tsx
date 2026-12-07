import Link from "next/link";
import { Botao } from "@taskbot/ui";
import { getSessao } from "@/infra/container";
import { sair } from "@/modules/acesso";

export default async function PaisLayout({ children }: LayoutProps<"/">) {
  // Só o nome no menu: quem decide o acesso é cada página (exigirResponsavel)
  const { responsavel } = await getSessao();
  return (
    <div data-modo="pais">
      <nav aria-label="Área dos pais" className="pagina" style={{ display: "flex", gap: 16, alignItems: "center" }}>
        <Link href="/painel">Painel</Link>
        <Link href="/fila">Fila</Link>
        <Link href="/tarefas">Tarefas</Link>
        {responsavel && <span style={{ marginInlineStart: "auto" }}>Olá, {responsavel.nome}</span>}
        <form action={sair}>
          <Botao type="submit" estilo="fantasma" tamanho="mini">
            Sair
          </Botao>
        </form>
      </nav>
      {children}
    </div>
  );
}
