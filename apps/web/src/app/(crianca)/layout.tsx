import { fontScaleSteps } from "@taskbot/design-tokens";
import { ageOn, resolveInterfaceMode } from "@taskbot/domain";
import { Botao } from "@taskbot/ui";
import { exigirCrianca } from "@/infra/crianca";
import { trocarDePerfil } from "@/modules/acesso";
import { AreaDaCrianca } from "@/modules/navegacao";

/** Área da criança: só com o vínculo do PIN. As preferências do perfil viram os atributos dos tokens. */
export default async function CriancaLayout({ children }: LayoutProps<"/">) {
  const { deps, childId } = await exigirCrianca();
  const crianca = await deps.children.findById(childId);
  if (!crianca) return children;
  const hoje = new Date();
  const modo = resolveInterfaceMode(crianca, hoje);
  const p = crianca.preferences;
  const perfil = {
    nome: `${crianca.name}, ${ageOn(crianca.birthDate, hoje)} anos`,
    acoes: (
      <form action={trocarDePerfil}>
        <Botao type="submit" estilo="fantasma" tamanho="mini">
          Trocar perfil
        </Botao>
      </form>
    ),
  };
  return (
    <div
      data-modo={modo}
      data-tema={p.theme === "sistema" ? undefined : p.theme}
      data-contraste={p.contrast === "alto" ? "alto" : undefined}
      data-fonte={p.fontFamily === "padrao" ? undefined : p.fontFamily}
      data-baixo-estimulo={p.lowStimulus ? "true" : undefined}
    >
      {/* O nível da fonte vale na raiz (rem): sai junto quando a criança deixa a área */}
      {p.fontScale !== 1 && <style>{`:root { --escala-fonte: ${fontScaleSteps[p.fontScale]}; }`}</style>}
      <AreaDaCrianca modo={modo} perfil={perfil}>
        {children}
      </AreaDaCrianca>
    </div>
  );
}
