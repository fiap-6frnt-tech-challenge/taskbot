import type { Metadata } from "next";
import { addDays, getFamilyOverview, toIsoDate } from "@taskbot/domain";
import { criancasDeExemplo } from "@/infra/conta";
import { exigirResponsavel } from "@/infra/container";
import { Familia } from "@/modules/familia";
import { linhasDoHistorico } from "@/modules/historico";
import { diaDaSemana, DIAS_DA_SEMANA, horaCurta } from "@/shared/textos";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Família · TaskBot" };

export default async function FamiliaPage() {
  const { deps, responsavel } = await exigirResponsavel("/familia");
  const [{ family, children, guardians, invites, activity }, exemplo] = await Promise.all([
    getFamilyOverview(deps, { guardianId: responsavel.id }),
    criancasDeExemplo(),
  ]);
  const fuso = family.timezone;
  const hoje = deps.clock.today(fuso);

  const validade = (vence: Date) => {
    const dia = toIsoDate(vence, fuso);
    const rotulo = dia === hoje ? "hoje" : dia === addDays(hoje, 1) ? "amanhã" : DIAS_DA_SEMANA[diaDaSemana(dia)]!.toLowerCase();
    return `${rotulo} às ${horaCurta(vence, fuso)}`;
  };

  return (
    <Familia
      nome={family.name}
      hoje={hoje}
      criancas={children}
      exemplo={exemplo && children.filter((c) => exemplo.includes(c.child.id)).map((c) => c.child.name)}
      responsaveis={guardians.map((g) => ({ id: g.id, nome: g.name, email: g.email, voce: g.id === responsavel.id }))}
      convites={invites.map(({ invite, status }) => ({
        convite: invite,
        vencido: status === "vencido",
        validade: status === "vencido" ? "O link passou das 48 horas" : `O link vale até ${validade(invite.expiresAt)}`,
      }))}
      historico={await linhasDoHistorico(deps, activity, {
        responsaveis: new Map(guardians.map((g) => [g.id, g.name])),
        criancas: new Map(children.map((c) => [c.child.id, c.child.name])),
        hoje,
        fuso,
      })}
    />
  );
}
