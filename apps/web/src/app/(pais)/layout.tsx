import { fontScaleSteps } from "@taskbot/design-tokens";
import { Botao } from "@taskbot/ui";
import { getSessao } from "@/infra/container";
import { entregarParaCrianca, sair } from "@/modules/acesso";
import { AreaDosPais, contarPendencias } from "@/modules/navegacao";

export default async function PaisLayout({ children }: LayoutProps<"/">) {
  // Só perfil e contadores: quem decide o acesso é cada página (exigirResponsavel)
  const { deps, responsavel } = await getSessao();
  const [familia, contadores, eu] = responsavel
    ? await Promise.all([
        deps.families.findById(responsavel.familyId).catch(() => null),
        contarPendencias(deps, responsavel.familyId),
        deps.guardians.findById(responsavel.id).catch(() => null),
      ])
    : [null, {}, null];
  // Preferências do próprio responsável (S3-07), com os mesmos atributos dos tokens da área da criança
  const p = eu?.preferences;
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
    <div
      data-tema={p && p.theme !== "sistema" ? p.theme : undefined}
      data-contraste={p?.contrast === "alto" ? "alto" : undefined}
      data-fonte={p && p.fontFamily !== "padrao" ? p.fontFamily : undefined}
      data-baixo-estimulo={p?.lowStimulus ? "true" : undefined}
    >
      {/* O nível da fonte vale na raiz (rem): sai junto quando o responsável deixa a área */}
      {p && p.fontScale !== 1 && <style>{`:root { --escala-fonte: ${fontScaleSteps[p.fontScale]}; }`}</style>}
      <AreaDosPais perfil={perfil ?? undefined} contadores={contadores}>
        {children}
      </AreaDosPais>
    </div>
  );
}
