import { Botao } from "@taskbot/ui";
import { getSessao } from "@/infra/container";
import { entregarParaCrianca, sair } from "@/modules/acesso";
import { AreaDosPais, contarPendencias } from "@/modules/navegacao";

export default async function PaisLayout({ children }: LayoutProps<"/">) {
  // Só perfil e contadores: quem decide o acesso é cada página (exigirResponsavel)
  const { deps, responsavel } = await getSessao();
  const [familia, contadores] = responsavel
    ? await Promise.all([deps.families.findById(responsavel.familyId).catch(() => null), contarPendencias(deps, responsavel.familyId)])
    : [null, {}];
  const perfil = responsavel && {
    nome: responsavel.nome,
    detalhe: familia?.name,
    acoes: (
      <>
        <form action={entregarParaCrianca}>
          <Botao type="submit" estilo="fantasma" tamanho="mini">
            Entregar para a criança
          </Botao>
        </form>
        <form action={sair}>
          <Botao type="submit" estilo="fantasma" tamanho="mini">
            Sair
          </Botao>
        </form>
      </>
    ),
  };
  return (
    <AreaDosPais perfil={perfil ?? undefined} contadores={contadores}>
      {children}
    </AreaDosPais>
  );
}
